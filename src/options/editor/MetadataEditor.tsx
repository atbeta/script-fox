import { useSignal } from '@preact/signals';
import type { ScriptMeta } from '../../shared/types';
import { parseMetadata, parseMetadataDetailed } from '../../runtime/metadata';

interface MetadataEditorProps {
  code: string;
  onCodeChange: (code: string) => void;
}

export function MetadataEditor({ code, onCodeChange }: MetadataEditorProps) {
  const meta = parseMetadata(code);
  const result = parseMetadataDetailed(code);

  function updateField(field: keyof ScriptMeta, value: string | string[]) {
    const lines = code.split('\n');
    const blockStart = lines.findIndex(l => l.includes('// ==UserScript=='));
    const blockEnd = lines.findIndex((l, i) => i > blockStart && l.includes('// ==/UserScript=='));

    if (blockStart < 0 || blockEnd < 0) return;

    const key = field === 'runAt' ? 'run-at' : field;
    const fieldStr = `@${key}`;
    const existingLine = lines.findIndex((l, i) =>
      i > blockStart && i < blockEnd && l.trim().startsWith(`// ${fieldStr}`)
    );

    if (Array.isArray(value)) {
      // Remove all existing lines for this multi-value field
      for (let i = blockEnd - 1; i > blockStart; i--) {
        if (lines[i].trim().startsWith(`// ${fieldStr}`)) lines.splice(i, 1);
      }
      // Insert new values
      const insertIdx = existingLine >= 0 ? existingLine : blockEnd;
      const toInsert = value.map(v => `// ${fieldStr}       ${v}`);
      lines.splice(insertIdx, 0, ...toInsert);
    } else if (value) {
      if (existingLine >= 0) {
        lines[existingLine] = `// ${fieldStr}       ${value}`;
      } else {
        lines.splice(blockEnd, 0, `// ${fieldStr}       ${value}`);
      }
    } else if (existingLine >= 0) {
      lines.splice(existingLine, 1);
    }

    onCodeChange(lines.join('\n'));
  }

  function toggleGrant(api: string) {
    const current = meta.grant.includes(api);
    if (current) {
      updateField('grant', meta.grant.filter(g => g !== api));
    } else {
      updateField('grant', [...meta.grant, api]);
    }
  }

  function addMatch() { updateField('match', [...meta.match, '*://*.example.com/*']); }
  function removeMatch(idx: number) { updateField('match', meta.match.filter((_, i) => i !== idx)); }
  function addInclude() { updateField('include', [...meta.include, '*://*.example.com/*']); }
  function addExclude() { updateField('exclude', [...meta.exclude, '*://*.example.com/*']); }
  function addConnect() { updateField('connect', [...meta.connect, 'api.example.com']); }

  const inputStyle = {
    width: '100%', padding: '6px 8px', fontSize: 12,
    borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border-subtle)',
    background: 'var(--color-surface-2)', color: 'var(--color-text)',
    fontFamily: 'var(--font-sans)',
  };

  return (
    <div style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Name */}
      <Field label="Name">
        <input type="text" value={meta.name} onChange={(e) => updateField('name', (e.target as HTMLInputElement).value)} style={inputStyle} placeholder="My Script" />
      </Field>

      {/* Version */}
      <Field label="Version">
        <input type="text" value={meta.version || ''} onChange={(e) => updateField('version', (e.target as HTMLInputElement).value)} style={inputStyle} placeholder="1.0.0" />
      </Field>

      {/* Description */}
      <Field label="Description">
        <input type="text" value={meta.description || ''} onChange={(e) => updateField('description', (e.target as HTMLInputElement).value)} style={inputStyle} placeholder="Brief description" />
      </Field>

      {/* Namespace */}
      <Field label="Namespace">
        <input type="text" value={meta.namespace || ''} onChange={(e) => updateField('namespace', (e.target as HTMLInputElement).value)} style={inputStyle} placeholder="https://example.com/" />
      </Field>

      {/* Run-at */}
      <Field label="Run At">
        <select value={meta.runAt} onChange={(e) => updateField('runAt', (e.target as HTMLSelectElement).value)}
          style={inputStyle}>
          <option value="document-start">document-start</option>
          <option value="document-end">document-end</option>
          <option value="document-idle">document-idle</option>
        </select>
      </Field>

      {/* Match rules */}
      <Field label="Match Rules">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {meta.match.map((m, i) => (
            <div key={i} style={{ display: 'flex', gap: 4 }}>
              <input type="text" value={m}
                onChange={(e) => { const arr = [...meta.match]; arr[i] = (e.target as HTMLInputElement).value; updateField('match', arr); }}
                style={{ ...inputStyle, fontFamily: 'var(--font-mono)', fontSize: 11 }} />
              <button class="btn btn-ghost" style={{ padding: '2px 6px', fontSize: 10, color: 'var(--color-danger)' }}
                onClick={() => removeMatch(i)}>✕</button>
            </div>
          ))}
          <button class="btn btn-ghost" style={{ fontSize: 11, padding: '4px 8px', alignSelf: 'flex-start' }} onClick={addMatch}>+ Add match</button>
        </div>
      </Field>

      {/* Include rules */}
      <Field label="Include Rules">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {meta.include.map((m, i) => (
            <input key={i} type="text" value={m} readOnly style={{ ...inputStyle, fontFamily: 'var(--font-mono)', fontSize: 11, opacity: 0.6 }} />
          ))}
          <button class="btn btn-ghost" style={{ fontSize: 11, padding: '4px 8px', alignSelf: 'flex-start' }} onClick={addInclude}>+ Add include</button>
        </div>
      </Field>

      {/* Exclude rules */}
      <Field label="Exclude Rules">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {meta.exclude.map((m, i) => (
            <input key={i} type="text" value={m} readOnly style={{ ...inputStyle, fontFamily: 'var(--font-mono)', fontSize: 11, opacity: 0.6 }} />
          ))}
          <button class="btn btn-ghost" style={{ fontSize: 11, padding: '4px 8px', alignSelf: 'flex-start' }} onClick={addExclude}>+ Add exclude</button>
        </div>
      </Field>

      {/* Grants */}
      <Field label="API Grants">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {['GM_getValue', 'GM_setValue', 'GM_deleteValue', 'GM_listValues', 'GM_addStyle', 'GM_xmlhttpRequest', 'GM_notification', 'GM_openInTab', 'GM_setClipboard', 'GM_download'].map(api => (
            <button key={api}
              class={meta.grant.includes(api) ? 'btn-primary' : 'btn-secondary'}
              style={{ fontSize: 10, padding: '3px 8px' }}
              onClick={() => toggleGrant(api)}>
              {api}
            </button>
          ))}
        </div>
      </Field>

      {/* Connect domains */}
      <Field label="Connect Domains">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {meta.connect.map((c, i) => (
            <input key={i} type="text" value={c} readOnly style={{ ...inputStyle, fontFamily: 'var(--font-mono)', fontSize: 11, opacity: 0.6 }} />
          ))}
          <button class="btn btn-ghost" style={{ fontSize: 11, padding: '4px 8px', alignSelf: 'flex-start' }} onClick={addConnect}>+ Add connect</button>
        </div>
      </Field>

      {/* Permissions diagnostics */}
      {result.warnings.length > 0 && (
        <div style={{ padding: 10, background: 'var(--color-warning-bg)', borderRadius: 'var(--radius-sm)' }}>
          <div style={{ fontWeight: 600, fontSize: 11, color: '#92400e', marginBottom: 4 }}>Warnings</div>
          {result.warnings.map((w, i) => (
            <div key={i} style={{ fontSize: 11, color: '#92400e' }}>{w.message}</div>
          ))}
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: any }) {
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.03em' }}>{label}</div>
      {children}
    </div>
  );
}
