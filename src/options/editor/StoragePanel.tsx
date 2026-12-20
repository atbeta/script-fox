import { useSignal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { sendMessage } from '../../shared/messaging';
import { t, locale } from '../../shared/i18n';

interface Props {
  scriptId: string;
}

function typeOf(v: unknown): string {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
}

function preview(v: unknown, max = 72): string {
  let s: string;
  if (typeof v === 'string') s = JSON.stringify(v);
  else {
    try { s = JSON.stringify(v); } catch { s = String(v); }
    if (s === undefined) s = String(v);
  }
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

function toEditorText(v: unknown): string {
  if (typeof v === 'string') return JSON.stringify(v);
  try { return JSON.stringify(v, null, 2) ?? ''; } catch { return String(v); }
}

function parseEditorInput(text: string): { ok: true; value: unknown } | { ok: false } {
  const trimmed = text.trim();
  if (trimmed === '') return { ok: true, value: '' };
  try {
    return { ok: true, value: JSON.parse(trimmed) };
  } catch {
    return { ok: false };
  }
}

export function StoragePanel({ scriptId }: Props) {
  void locale.value;
  const entries = useSignal<Array<{ key: string; value: unknown }>>([]);
  const loading = useSignal(true);
  const editingKey = useSignal<string | null>(null);
  const editText = useSignal('');
  const editError = useSignal(false);
  const adding = useSignal(false);
  const addKey = useSignal('');
  const addText = useSignal('');
  const stale = useSignal(false);

  async function load() {
    const res = await sendMessage<{ keys: string[] }>({ type: 'gm:list', scriptId });
    const keys = res.success && res.keys ? res.keys : [];
    const rows = await Promise.all(
      keys.map(async (key) => {
        const r = await sendMessage<{ value: unknown }>({ type: 'gm:get', scriptId, key });
        return { key, value: r.success ? r.value : undefined };
      })
    );
    rows.sort((a, b) => a.key.localeCompare(b.key));
    entries.value = rows;
    loading.value = false;
    stale.value = false;
  }

  useEffect(() => {
    void load();
    const listener = (changes: Record<string, unknown>, area: string) => {
      if (area !== 'local') return;
      if (!((`gm:${scriptId}`) in changes)) return;
      // live storage events: refresh unless the user is mid-edit
      if (editingKey.value !== null || adding.value) stale.value = true;
      else void load();
    };
    chrome.storage?.onChanged?.addListener(listener);
    return () => chrome.storage?.onChanged?.removeListener(listener);
  }, [scriptId]);

  function startEdit(key: string, value: unknown) {
    editingKey.value = key;
    editText.value = toEditorText(value);
    editError.value = false;
  }

  async function saveEdit() {
    const key = editingKey.value;
    if (key === null) return;
    const parsed = parseEditorInput(editText.value);
    if (!parsed.ok) {
      editError.value = true;
      return;
    }
    await sendMessage({ type: 'gm:set', scriptId, key, value: parsed.value });
    editingKey.value = null;
    editError.value = false;
    void load();
  }

  async function removeKey(key: string) {
    if (editingKey.value === key) editingKey.value = null;
    await sendMessage({ type: 'gm:delete', scriptId, key });
    void load();
  }

  async function saveAdd() {
    const key = addKey.value.trim();
    if (!key) return;
    const parsed = parseEditorInput(addText.value);
    if (!parsed.ok) {
      editError.value = true;
      return;
    }
    await sendMessage({ type: 'gm:set', scriptId, key, value: parsed.value });
    adding.value = false;
    addKey.value = '';
    addText.value = '';
    editError.value = false;
    void load();
  }

  return (
    <div class="kv-panel">
      <div class="kv-panel__head">
        <span class="cfg-panel__title">{t('kv.title')}</span>
        <div class="kv-panel__actions">
          {stale.value && (
            <button type="button" class="kv-btn kv-btn--accent" onClick={() => void load()}>
              {t('kv.refresh')}
            </button>
          )}
          <button type="button" class="kv-btn" onClick={() => { adding.value = !adding.value; addKey.value = ''; addText.value = ''; editError.value = false; }}>
            {t('kv.add')}
          </button>
        </div>
      </div>

      {adding.value && (
        <div class="kv-editor">
          <input type="text" class="cfg-input" placeholder={t('kv.keyPlaceholder')}
            aria-label={t('kv.keyPlaceholder')}
            value={addKey.value} onInput={(e) => (addKey.value = (e.target as HTMLInputElement).value)} />
          <textarea class="kv-editor__textarea" rows={3}
            placeholder={t('kv.valuePlaceholder')}
            aria-label={t('kv.valuePlaceholder')}
            value={addText.value}
            onInput={(e) => { addText.value = (e.target as HTMLTextAreaElement).value; editError.value = false; }} />
          {editError.value && <div class="kv-editor__error">{t('kv.invalidJson')}</div>}
          <div class="kv-editor__actions">
            <button type="button" class="kv-btn" onClick={() => { adding.value = false; editError.value = false; }}>{t('dialog.cancel')}</button>
            <button type="button" class="kv-btn kv-btn--accent" disabled={!addKey.value.trim()} onClick={() => void saveAdd()}>{t('kv.save')}</button>
          </div>
        </div>
      )}

      {loading.value ? (
        <span class="text-muted">{t('common.loading')}</span>
      ) : entries.value.length === 0 && !adding.value ? (
        <div class="kv-panel__empty text-muted">{t('kv.empty')}</div>
      ) : (
        entries.value.map(({ key, value }) => (
          <div class="kv-row" key={key}>
            {editingKey.value === key ? (
              <div class="kv-editor">
                <div class="kv-editor__key" title={key}>{key}</div>
                <textarea class="kv-editor__textarea" rows={Math.min(8, editText.value.split('\n').length + 1)}
                  value={editText.value}
                  aria-label={key}
                  onInput={(e) => { editText.value = (e.target as HTMLTextAreaElement).value; editError.value = false; }} />
                {editError.value && <div class="kv-editor__error">{t('kv.invalidJson')}</div>}
                <div class="kv-editor__actions">
                  <button type="button" class="kv-btn" onClick={() => { editingKey.value = null; editError.value = false; }}>{t('dialog.cancel')}</button>
                  <button type="button" class="kv-btn kv-btn--accent" onClick={() => void saveEdit()}>{t('kv.save')}</button>
                </div>
              </div>
            ) : (
              <>
                <div class="kv-row__main" role="button" tabIndex={0}
                  title={t('kv.edit')}
                  onClick={() => startEdit(key, value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') startEdit(key, value); }}>
                  <div class="kv-row__keyline">
                    <span class="kv-row__key" title={key}>{key}</span>
                    <span class={`kv-type kv-type--${typeOf(value)}`}>{typeOf(value)}</span>
                  </div>
                  <div class="kv-row__value" title={typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}>{preview(value)}</div>
                </div>
                <div class="kv-row__actions">
                  <button type="button" class="kv-icon-btn" aria-label={t('kv.edit')} title={t('kv.edit')}
                    onClick={() => startEdit(key, value)}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button type="button" class="kv-icon-btn kv-icon-btn--danger" aria-label={t('dialog.delete')} title={t('dialog.delete')}
                    onClick={() => void removeKey(key)}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                  </button>
                </div>
              </>
            )}
          </div>
        ))
      )}
    </div>
  );
}
