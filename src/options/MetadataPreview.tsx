import type { ScriptMeta } from '../shared/types';
import type { ParseWarning } from '../runtime/metadata';
import { getScriptRisk } from './script-risk';
import { checkCompatibility } from '../runtime/compatibility';
import { useSignal } from '@preact/signals';
import { sendMessage } from '../shared/messaging';
import { t, locale } from '../shared/i18n';

interface MetadataPreviewProps {
  meta: ScriptMeta;
  warnings: ParseWarning[];
  hasBlock: boolean;
  existingScript: { id: string; name: string; version?: string } | null;
  scriptCode?: string;
}

export function MetadataPreview({ meta, warnings, hasBlock, existingScript, scriptCode }: MetadataPreviewProps) {
  void locale.value;
  const risk = getScriptRisk(meta);
  const compatIssues = checkCompatibility(meta);
  const aiResult = useSignal('');
  const aiLoading = useSignal(false);
  const aiError = useSignal('');

  return (
    <div class="panel-card" style={{ marginTop: 16 }}>
      <h4 class="panel-card__title">{t('preview.title')}</h4>

      {!hasBlock && (
        <div class="alert alert--danger" style={{ marginBottom: 12, background: 'var(--color-warning-bg)', color: 'var(--color-warning)', border: 'none' }}>
          {t('preview.noBlock')}
        </div>
      )}

      <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse' }}>
        <tbody>
          <MetadataRow label={t('meta.name')} value={meta.name || t('preview.unnamed')} />
          {meta.version && <MetadataRow label={t('meta.version')} value={meta.version} />}
          {meta.description && <MetadataRow label={t('meta.description')} value={meta.description} />}
          {meta.match.length > 0 && <MetadataRow label={t('preview.matches')} value={meta.match.join(', ')} mono />}
          {meta.include.length > 0 && <MetadataRow label={t('preview.includes')} value={meta.include.join(', ')} mono />}
          {meta.grant.length > 0 && <MetadataRow label={t('preview.grants')} value={meta.grant.join(', ')} />}
          {meta.connect.length > 0 && <MetadataRow label={t('preview.connects')} value={meta.connect.join(', ')} mono />}
          <tr>
            <td style={{ padding: '4px 8px 4px 0', color: 'var(--color-text-secondary)' }}>{t('preview.risk')}</td>
            <td style={{ padding: 4 }}>
              <span style={{ color: risk.color, fontWeight: 600 }}>{risk.level}</span>
            </td>
          </tr>
        </tbody>
      </table>

      {compatIssues.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>{t('preview.compat')}</div>
          {compatIssues.map((issue, index) => (
            <div key={index} style={{
              fontSize: 12, padding: '6px 8px', borderRadius: 'var(--radius-sm)', marginBottom: 4,
              background: issue.type === 'error' ? 'var(--color-danger-bg)' : issue.type === 'warning' ? 'var(--color-warning-bg)' : 'var(--color-info-bg)',
              color: issue.type === 'error' ? 'var(--color-danger)' : issue.type === 'warning' ? '#92400e' : 'var(--color-info)',
            }}>
              {issue.message}
            </div>
          ))}
        </div>
      )}

      {warnings.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 13, color: 'var(--color-warning)', fontWeight: 600, marginBottom: 4 }}>{t('preview.warnings')}</div>
          {warnings.map((warning, index) => (
            <div key={index} class="alert" style={{ fontSize: 12, padding: '4px 8px', background: 'var(--color-warning-bg)', color: 'var(--color-warning)', borderRadius: 'var(--radius-sm)', marginBottom: 4, border: 'none' }}>
              {warning.message}
            </div>
          ))}
        </div>
      )}

      {existingScript && (
        <div class="alert alert--success" style={{ marginTop: 12, fontSize: 13 }}>
          {t('preview.existingUpdate', {
            name: existingScript.name,
            version: existingScript.version ? ` v${existingScript.version}` : '',
          })}
        </div>
      )}

      {scriptCode && (
        <div style={{ marginTop: 14, padding: 12, background: 'var(--color-surface-3)', borderRadius: 'var(--radius-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>{t('preview.aiSafety')}</span>
            <button
              type="button"
              class="btn btn-primary"
              style={{ fontSize: 11, padding: '4px 12px' }}
              disabled={aiLoading.value}
              onClick={async () => {
                aiLoading.value = true; aiResult.value = ''; aiError.value = '';
                try {
                  const res = await sendMessage<string>({ type: 'ai:analyze', action: 'safety', code: scriptCode });
                  if (res.success && res.data) aiResult.value = res.data;
                  else aiError.value = res.error || t('editor.aiFailed');
                } catch (e) { aiError.value = (e as Error).message; }
                aiLoading.value = false;
              }}>
              {aiLoading.value ? t('preview.analyzing') : t('preview.analyze')}
            </button>
          </div>
          {aiResult.value && (
            <div style={{ fontSize: 12, lineHeight: 1.7, whiteSpace: 'pre-wrap', color: 'var(--color-text-secondary)' }}>
              {aiResult.value}
            </div>
          )}
          {aiError.value && (
            <div style={{ fontSize: 12, color: 'var(--color-danger)', marginTop: 4 }}>{aiError.value}</div>
          )}
        </div>
      )}
    </div>
  );
}

function MetadataRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <tr>
      <td style={{ padding: '4px 8px 4px 0', color: 'var(--color-text-secondary)', whiteSpace: 'nowrap', verticalAlign: 'top' }}>{label}</td>
      <td style={{ padding: 4, fontFamily: mono ? 'var(--font-mono)' : undefined, fontSize: mono ? 12 : 13, wordBreak: 'break-all' }}>{value}</td>
    </tr>
  );
}



