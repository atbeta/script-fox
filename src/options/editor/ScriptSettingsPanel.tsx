import { useSignal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { sendMessage } from '../../shared/messaging';
import type { GMESettingsSchema, GMESettingField, GMESettingOption } from '../../shared/types';
import { t, locale } from '../../shared/i18n';

interface Props {
  scriptId: string;
}

function normOptions(field: GMESettingField): GMESettingOption[] {
  return (field.options || []).map((o) =>
    typeof o === 'string' ? { value: o, label: o } : { value: o.value, label: o.label || o.value }
  );
}

export function ScriptSettingsPanel({ scriptId }: Props) {
  void locale.value;
  const schema = useSignal<GMESettingsSchema | null>(null);
  const values = useSignal<Record<string, unknown>>({});
  const loading = useSignal(true);
  const savedFlash = useSignal('');
  const debounceTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  async function load() {
    loading.value = true;
    const res = await sendMessage<GMESettingsSchema | null>({ type: 'gme:get-settings-schema', scriptId });
    const sc = res.success && res.data ? res.data : null;
    schema.value = sc;
    if (sc) {
      const vals: Record<string, unknown> = {};
      await Promise.all(
        Object.entries(sc).map(async ([key, field]) => {
          const r = await sendMessage<{ value: unknown }>({ type: 'gm:get', scriptId, key });
          vals[key] = r.success && r.value !== undefined ? r.value : field.default;
        })
      );
      values.value = vals;
    }
    loading.value = false;
  }

  useEffect(() => { void load(); }, [scriptId]);

  function write(key: string, value: unknown, immediate: boolean) {
    values.value = { ...values.value, [key]: value };
    const commit = () => {
      void sendMessage({ type: 'gm:set', scriptId, key, value }).then(() => {
        savedFlash.value = key;
        setTimeout(() => { if (savedFlash.value === key) savedFlash.value = ''; }, 1200);
      });
    };
    if (immediate) {
      commit();
    } else {
      clearTimeout(debounceTimers.current[key]);
      debounceTimers.current[key] = setTimeout(commit, 400);
    }
  }

  if (loading.value) {
    return <div class="cfg-panel"><span class="text-muted">{t('common.loading')}</span></div>;
  }

  const sc = schema.value;
  if (!sc || Object.keys(sc).length === 0) {
    return (
      <div class="cfg-panel">
        <div class="cfg-panel__empty">
          <span class="text-muted">{t('cfg.empty')}</span>
          <code class="cfg-panel__hint">GME_settings.define({'{'}{'\u2026'}{'}'})</code>
        </div>
      </div>
    );
  }

  return (
    <div class="cfg-panel">
      <span class="cfg-panel__title">{t('cfg.title')}</span>
      {Object.entries(sc).map(([key, field]) => {
        const val = values.value[key];
        const label = field.label || key;
        return (
          <div class="cfg-field" key={key}>
            <div class="cfg-field__head">
              <label class="cfg-field__label" title={key}>{label}</label>
              {savedFlash.value === key && <span class="cfg-field__saved">{t('cfg.saved')}</span>}
            </div>
            {field.description && <div class="cfg-field__desc">{field.description}</div>}

            {field.type === 'boolean' && (
              <button type="button" role="switch" aria-checked={!!val}
                class={`toggle ${val ? 'active' : ''}`}
                aria-label={label}
                onClick={() => write(key, !val, true)} />
            )}

            {field.type === 'number' && (
              <input type="number" class="cfg-input" value={val === undefined || val === null ? '' : String(val)}
                min={field.min} max={field.max} step={field.step}
                aria-label={label}
                onInput={(e) => {
                  const raw = (e.target as HTMLInputElement).value;
                  const num = raw === '' ? undefined : Number(raw);
                  write(key, num, false);
                }} />
            )}

            {field.type === 'text' && (
              <input type="text" class="cfg-input" value={val === undefined || val === null ? '' : String(val)}
                placeholder={field.placeholder}
                aria-label={label}
                onInput={(e) => write(key, (e.target as HTMLInputElement).value, false)} />
            )}

            {field.type === 'select' && (
              <select class="cfg-input" value={String(val ?? '')} aria-label={label}
                onChange={(e) => write(key, (e.target as HTMLSelectElement).value, true)}>
                {normOptions(field).map((o) => (
                  <option value={o.value} key={o.value}>{o.label}</option>
                ))}
              </select>
            )}

            {field.type === 'color' && (
              <input type="color" class="cfg-color" value={typeof val === 'string' ? val : '#6366f1'}
                aria-label={label}
                onInput={(e) => write(key, (e.target as HTMLInputElement).value, false)} />
            )}
          </div>
        );
      })}
    </div>
  );
}
