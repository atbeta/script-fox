import type { ScriptMeta } from '../shared/types';
import type { ParseWarning } from '../runtime/metadata';
import { getScriptRisk } from './script-risk';
import { checkCompatibility } from '../runtime/compatibility';
import { useSignal } from '@preact/signals';
import { sendMessage } from '../shared/messaging';

interface MetadataPreviewProps {
  meta: ScriptMeta;
  warnings: ParseWarning[];
  hasBlock: boolean;
  existingScript: { id: string; name: string; version?: string } | null;
  scriptCode?: string;
}

export function MetadataPreview({ meta, warnings, hasBlock, existingScript, scriptCode }: MetadataPreviewProps) {
  const risk = getScriptRisk(meta);
  const compatIssues = checkCompatibility(meta);
  const aiResult = useSignal('');
  const aiLoading = useSignal(false);
  const aiError = useSignal('');

  return (
    <div style={{
      marginTop: 16, padding: 16,
      background: 'var(--color-surface-2)',
      borderRadius: 'var(--radius-md)',
      border: '1px solid var(--color-border-subtle)',
    }}>
      <h4 style={{ fontSize: 14, marginBottom: 12 }}>Script Preview</h4>

      {!hasBlock && (
        <div style={{ padding: '8px 12px', background: '#fef3c7', color: '#92400e', borderRadius: 'var(--radius-sm)', marginBottom: 12, fontSize: 13 }}>
          No metadata block found.
        </div>
      )}

      <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse' }}>
        <tbody>
          <MetadataRow label="Name" value={meta.name || '(unnamed)'} />
          {meta.version && <MetadataRow label="Version" value={meta.version} />}
          {meta.description && <MetadataRow label="Description" value={meta.description} />}
          {meta.match.length > 0 && <MetadataRow label="Matches" value={meta.match.join(', ')} mono />}
          {meta.include.length > 0 && <MetadataRow label="Includes" value={meta.include.join(', ')} mono />}
          {meta.grant.length > 0 && <MetadataRow label="Grants" value={meta.grant.join(', ')} />}
          {meta.connect.length > 0 && <MetadataRow label="Connects" value={meta.connect.join(', ')} mono />}
          <tr>
            <td style={{ padding: '4px 8px 4px 0', color: 'var(--color-text-secondary)' }}>Risk</td>
            <td style={{ padding: 4 }}>
              <span style={{ color: risk.color, fontWeight: 600 }}>{risk.level}</span>
            </td>
          </tr>
        </tbody>
      </table>

      {compatIssues.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Compatibility</div>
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
          <div style={{ fontSize: 13, color: 'var(--color-warning)', fontWeight: 600, marginBottom: 4 }}>Warnings</div>
          {warnings.map((warning, index) => (
            <div key={index} style={{ fontSize: 12, padding: '4px 8px', background: '#fef3c7', color: '#92400e', borderRadius: 'var(--radius-sm)', marginBottom: 4 }}>
              {warning.message}
            </div>
          ))}
        </div>
      )}

      {existingScript && (
        <div style={{ marginTop: 12, padding: '8px 12px', background: '#dbeafe', color: '#1e40af', borderRadius: 'var(--radius-sm)', fontSize: 13 }}>
          A script with the same name and namespace is already installed ({existingScript.name}
          {existingScript.version ? ` v${existingScript.version}` : ''}). Installing will update it.
        </div>
      )}

      {scriptCode && (
        <div style={{ marginTop: 14, padding: 12, background: 'var(--color-surface-3)', borderRadius: 'var(--radius-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>AI Safety Check</span>
            <button
              class="btn btn-primary"
              style={{ fontSize: 11, padding: '4px 12px' }}
              disabled={aiLoading.value}
              onClick={async () => {
                aiLoading.value = true; aiResult.value = ''; aiError.value = '';
                try {
                  const res = await sendMessage<string>({ type: 'ai:analyze', action: 'safety', code: scriptCode });
                  if (res.success && res.data) aiResult.value = res.data;
                  else aiError.value = res.error || 'Analysis failed';
                } catch (e) { aiError.value = (e as Error).message; }
                aiLoading.value = false;
              }}>
              {aiLoading.value ? 'Analyzing...' : 'Analyze'}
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



