import { render } from 'preact';
import '../styles/theme.css';
import { signal, computed } from '@preact/signals';
import { sendMessage } from '../shared/messaging';
import type { StoredScript, ScriptMeta } from '../shared/types';
import { useEffect } from 'preact/hooks';
import { getTestScriptList, getTestScript } from '../runtime/test-scripts';
import { parseMetadataDetailed, type ParseWarning } from '../runtime/metadata';
import { CodeEditor } from './CodeEditor';

const scripts = signal<StoredScript[]>([]);
const error = signal('');
const loading = signal(true);
const activeTab = signal<'scripts' | 'install' | 'settings'>('scripts');
const editingScriptId = signal<string | null>(null);
const searchQuery = signal('');

const filteredScripts = computed(() => {
  const q = searchQuery.value.toLowerCase();
  if (!q) return scripts.value;
  return scripts.value.filter(
    (s) =>
      s.name.toLowerCase().includes(q) ||
      (s.meta.description || '').toLowerCase().includes(q) ||
      s.meta.namespace?.toLowerCase().includes(q)
  );
});

async function loadScripts() {
  try {
    const res = await sendMessage<StoredScript[]>({ type: 'get:scripts' });
    if (res.success && res.data) {
      scripts.value = res.data;
    } else {
      error.value = res.error || 'Failed to load scripts';
    }
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
}

function Dashboard() {
  useEffect(() => {
    loadScripts();
  }, []);

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: 24 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 24,
        }}
      >
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>ScriptFox</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          {(['scripts', 'install', 'settings'] as const).map((tab) => (
            <button
              key={tab}
              class={`btn ${activeTab.value === tab ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => (activeTab.value = tab)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {activeTab.value === 'scripts' &&
        (editingScriptId.value ? (
          <EditorPage
            scriptId={editingScriptId.value}
            scripts={scripts.value}
            onClose={() => {
              editingScriptId.value = null;
              loadScripts();
            }}
          />
        ) : (
          <ScriptsList
            scripts={filteredScripts.value}
            loading={loading.value}
            error={error.value}
            searchQuery={searchQuery.value}
            onSearch={(q) => (searchQuery.value = q)}
            onEdit={(id) => (editingScriptId.value = id)}
            onRefresh={loadScripts}
            onGoToInstall={() => (activeTab.value = 'install')}
          />
        ))}

      {activeTab.value === 'install' && <InstallPage onInstalled={loadScripts} />}

      {activeTab.value === 'settings' && <SettingsTab />}
    </div>
  );
}

function ScriptsList({
  scripts: list,
  loading: ld,
  error: err,
  searchQuery: sq,
  onSearch,
  onEdit,
  onRefresh,
  onGoToInstall,
}: {
  scripts: StoredScript[];
  loading: boolean;
  error: string;
  searchQuery: string;
  onSearch: (q: string) => void;
  onEdit: (id: string) => void;
  onRefresh: () => void;
  onGoToInstall: () => void;
}) {
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, flex: 1 }}>Installed Scripts</h2>
        <span class="text-muted">
          {list.length} script{list.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div style={{ marginBottom: 16 }}>
        <input
          type="text"
          value={sq}
          onInput={(e) => onSearch((e.target as HTMLInputElement).value)}
          placeholder="Search scripts..."
          style={{
            width: '100%',
            padding: '8px 12px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--color-border)',
            background: 'var(--color-bg-secondary)',
            color: 'var(--color-text)',
            fontSize: 14,
          }}
        />
      </div>

      {ld ? (
        <p class="text-muted">Loading...</p>
      ) : err ? (
        <p style={{ color: 'var(--color-danger)' }}>{err}</p>
      ) : list.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: 48,
            color: 'var(--color-text-secondary)',
          }}
        >
          {sq ? (
            <p>No scripts match your search.</p>
          ) : (
            <div>
              <h2 style={{ fontSize: 20, color: 'var(--color-text)', marginBottom: 16 }}>Welcome to ScriptFox</h2>
              <p style={{ marginBottom: 8 }}>Your modern userscript manager for Chrome & Edge.</p>

              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                maxWidth: 480,
                margin: '24px auto',
                textAlign: 'left',
              }}>
                <div style={{ padding: 16, background: 'var(--color-bg)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
                  <h4 style={{ fontSize: 14, marginBottom: 4 }}>1. Install a script</h4>
                  <p class="text-muted">Go to the <strong>Install</strong> tab, paste a userscript from Greasy Fork or other sources, preview the permissions, and install it.</p>
                </div>
                <div style={{ padding: 16, background: 'var(--color-bg)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
                  <h4 style={{ fontSize: 14, marginBottom: 4 }}>2. Visit a matching website</h4>
                  <p class="text-muted">Open any website that matches the script's <code>@match</code> rules. The script will run automatically.</p>
                </div>
                <div style={{ padding: 16, background: 'var(--color-bg)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
                  <h4 style={{ fontSize: 14, marginBottom: 4 }}>3. Manage from the popup</h4>
                  <p class="text-muted">Click the ScriptFox icon in the toolbar to see which scripts are active on the current page and toggle them on or off.</p>
                </div>
              </div>

              <button
                class="btn btn-primary"
                onClick={onGoToInstall}
                style={{ marginTop: 8 }}
              >
                Install Your First Script
              </button>
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {list.map((s) => (
            <div
              key={s.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                background: 'var(--color-bg-secondary)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--color-border)',
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>
                  {s.name}
                  {s.meta.version && (
                    <span class="text-muted" style={{ marginLeft: 8 }}>
                      v{s.meta.version}
                    </span>
                  )}
                </div>
                <div class="text-muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {s.meta.description || 'No description'}
                </div>
                <div class="text-muted">
                  {s.meta.match.length > 0
                    ? `${s.meta.match.length} match${s.meta.match.length !== 1 ? 'es' : ''}`
                    : 'No match rules'}{' '}
                  |{' '}
                  {s.enabled ? (
                    <span style={{ color: 'var(--color-success)' }}>Active</span>
                  ) : (
                    <span>Disabled</span>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexShrink: 0, marginLeft: 12 }}>
                <button class="btn btn-secondary" onClick={() => onEdit(s.id)}>
                  Edit
                </button>
                <button
                  class={`btn ${s.enabled ? 'btn-secondary' : 'btn-primary'}`}
                  onClick={async () => {
                    await sendMessage({
                      type: 'toggle:script',
                      scriptId: s.id,
                      enabled: !s.enabled,
                    });
                    onRefresh();
                  }}
                >
                  {s.enabled ? 'Disable' : 'Enable'}
                </button>
                <button
                  class="btn btn-danger"
                  onClick={async () => {
                    if (!confirm(`Delete "${s.name}"? This cannot be undone.`)) return;
                    await sendMessage({
                      type: 'delete:script',
                      scriptId: s.id,
                    });
                    onRefresh();
                  }}
                >
                  Del
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EditorPage({
  scriptId,
  scripts: allScripts,
  onClose,
}: {
  scriptId: string;
  scripts: StoredScript[];
  onClose: () => void;
}) {
  const script = allScripts.find((s) => s.id === scriptId);
  if (!script) {
    onClose();
    return null;
  }

  const code = signal(script.code);
  const saveError = signal('');
  const saveSuccess = signal('');
  const saving = signal(false);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <h2 style={{ fontSize: 18, flex: 1 }}>Editing: {script.name}</h2>
        <button class="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button
          class="btn btn-primary"
          disabled={saving.value}
          onClick={async () => {
            saving.value = true;
            saveError.value = '';
            saveSuccess.value = '';
            const res = await sendMessage({
              type: 'update:script',
              scriptId,
              code: code.value,
            });
            if (res.success) {
              saveSuccess.value = 'Saved!';
              setTimeout(onClose, 800);
            } else {
              saveError.value = res.error || 'Save failed';
            }
            saving.value = false;
          }}
        >
          {saving.value ? 'Saving...' : 'Save'}
        </button>
      </div>

      {saveError.value && (
        <p style={{ color: 'var(--color-danger)', marginBottom: 8 }}>{saveError}</p>
      )}
      {saveSuccess.value && (
        <p style={{ color: 'var(--color-success)', marginBottom: 8 }}>{saveSuccess}</p>
      )}

      <div style={{ marginBottom: 8 }}>
        <span class="text-muted">
          Matches:{' '}
          {script.meta.match.length > 0 ? script.meta.match.join(', ') : 'None'}
        </span>
      </div>

      <CodeEditor
        value={code.value}
        onChange={(v) => (code.value = v)}
        style={{ height: 500, overflow: 'auto' }}
      />
    </div>
  );
}

function SettingsTab() {
  const importStatus = signal('');
  const importError = signal('');

  return (
    <div>
      <h2 style={{ fontSize: 18, marginBottom: 24 }}>Settings</h2>

      <div
        style={{
          padding: 16,
          background: 'var(--color-bg-secondary)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--color-border)',
          marginBottom: 24,
        }}
      >
        <h3 style={{ fontSize: 15, marginBottom: 12 }}>Export Scripts</h3>
        <p class="text-muted" style={{ marginBottom: 12 }}>
          Download all scripts as a JSON file for backup or transfer.
        </p>
        <button
          class="btn btn-primary"
          onClick={async () => {
            const res = await sendMessage<string>({ type: 'export:scripts', format: 'json' });
            if (res.success && res.data) {
              const blob = new Blob([res.data], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `scriptfox-export-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }
          }}
        >
          Export All Scripts
        </button>
      </div>

      <div
        style={{
          padding: 16,
          background: 'var(--color-bg-secondary)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--color-border)',
        }}
      >
        <h3 style={{ fontSize: 15, marginBottom: 12 }}>Import Scripts</h3>
        <p class="text-muted" style={{ marginBottom: 12 }}>
          Import scripts from a previously exported JSON file.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = (e.target as HTMLInputElement).files?.[0];
                if (!file) return;
                importStatus.value = '';
                importError.value = '';
                try {
                  const text = await file.text();
                  JSON.parse(text);
                  const res = await sendMessage<{ imported: number; skipped: number }>({
                    type: 'import:scripts',
                    data: text,
                    strategy: 'merge',
                  });
                  if (res.success && res.data) {
                    importStatus.value = `Imported ${res.data.imported} scripts (${res.data.skipped} skipped).`;
                  } else {
                    importError.value = res.error || 'Import failed';
                  }
                } catch {
                  importError.value = 'Invalid JSON file';
                }
              }}
              style={{
                padding: '8px 12px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--color-border)',
                background: 'var(--color-bg)',
                color: 'var(--color-text)',
                fontSize: 13,
              }}
            />
          </div>

          {importStatus.value && (
            <p style={{ color: 'var(--color-success)', fontSize: 13 }}>{importStatus}</p>
          )}
          {importError.value && (
            <p style={{ color: 'var(--color-danger)', fontSize: 13 }}>{importError}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function InstallPage({ onInstalled }: { onInstalled: () => void }) {
  const code = signal('');
  const installError = signal('');
  const installSuccess = signal('');
  const testStatus = signal<Record<string, string>>({});
  const previewData = signal<{
    meta: ScriptMeta;
    warnings: ParseWarning[];
    hasBlock: boolean;
    existingScript: { id: string; name: string; version?: string } | null;
  } | null>(null);

  function doPreview() {
    const src = code.value.trim();
    if (!src) return;
    const local = parseMetadataDetailed(src);
    previewData.value = {
      meta: local.meta,
      warnings: local.warnings,
      hasBlock: local.hasBlock,
      existingScript: null,
    };
    sendMessage<typeof previewData.value>({ type: 'preview:script', code: src })
      .then((res) => {
        if (res.success && res.data) {
          previewData.value = res.data;
        }
      })
      .catch(() => {
        previewData.value = { ...previewData.value!, existingScript: null };
      });
  }

  async function doInstall() {
    if (!code.value.trim()) {
      installError.value = 'Please paste a script source';
      return;
    }
    installError.value = '';
    installSuccess.value = '';
    const res = await sendMessage({ type: 'install:script', code: code.value });
    if (res.success) {
      installSuccess.value = 'Script installed successfully!';
      previewData.value = null;
      code.value = '';
      onInstalled();
    } else {
      installError.value = res.error || 'Install failed';
    }
  }

  function riskLevel(meta: ScriptMeta): { level: string; color: string } {
    const allUrls = meta.match.some(
      (m) => m === '<all_urls>' || m === '*://*/*' || m === 'http*://*/*'
    ) || meta.include.some(
      (m) => m === '<all_urls>' || m === '*://*/*' || m === 'http*://*/*' || m === '*'
    );
    const hasConnect = meta.connect.length > 0;
    const grantCount = meta.grant.filter((g) => g !== 'none').length;

    if (allUrls && (hasConnect || grantCount > 3)) {
      return { level: 'High - Wide access with network and API permissions', color: 'var(--color-danger)' };
    }
    if (allUrls || hasConnect) {
      return { level: 'Medium - Access to multiple sites or network', color: 'var(--color-warning)' };
    }
    return { level: 'Low - Limited access', color: 'var(--color-success)' };
  }

  return (
    <div>
      <h2 style={{ fontSize: 18, marginBottom: 16 }}>Install Script</h2>

      <div
        style={{
          marginBottom: 24,
          padding: 16,
          background: 'var(--color-bg-secondary)',
          borderRadius: 'var(--radius-md)',
          border: '2px solid var(--color-primary)',
        }}
      >
        <h3 style={{ fontSize: 15, marginBottom: 8 }}>Test Scripts</h3>
        <p class="text-muted" style={{ marginBottom: 12 }}>
          Quick-install built-in test scripts.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {getTestScriptList().map((ts) => (
            <div
              key={ts.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                background: 'var(--color-bg)',
                borderRadius: 'var(--radius-sm)',
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{ts.name}</div>
                <div class="text-muted">{ts.description}</div>
              </div>
              <button
                class="btn btn-primary"
                disabled={testStatus.value[ts.key] === 'installing'}
                onClick={async () => {
                  const script = getTestScript(ts.key);
                  if (!script) return;
                  testStatus.value = { ...testStatus.value, [ts.key]: 'installing' };
                  testStatus.value = { ...testStatus.value };
                  const res = await sendMessage({ type: 'install:script', code: script.code });
                  if (res.success) {
                    testStatus.value = { ...testStatus.value, [ts.key]: 'installed' };
                    onInstalled();
                  } else {
                    testStatus.value = { ...testStatus.value, [ts.key]: 'error' };
                  }
                  testStatus.value = { ...testStatus.value };
                }}
              >
                {testStatus.value[ts.key] === 'installing'
                  ? 'Installing...'
                  : testStatus.value[ts.key] === 'installed'
                    ? 'Installed'
                    : testStatus.value[ts.key] === 'error'
                      ? 'Failed'
                      : 'Install'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <h3 style={{ fontSize: 15, marginBottom: 12 }}>Manual Install</h3>
      <p class="text-muted" style={{ marginBottom: 12 }}>
        Paste a userscript source code below, then preview before installing.
      </p>

      <textarea
        value={code.value}
        onInput={(e) => {
          code.value = (e.target as HTMLTextAreaElement).value;
          installError.value = '';
          installSuccess.value = '';
          previewData.value = null;
        }}
        rows={12}
        style={{
          width: '100%',
          padding: 12,
          fontFamily: 'var(--font-mono)',
          fontSize: 13,
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--color-border)',
          background: 'var(--color-bg-secondary)',
          color: 'var(--color-text)',
          resize: 'vertical',
        }}
        placeholder={"// ==UserScript==\n// @name        My Script\n// @match       https://example.com/*\n// ==/UserScript==\n\n(function() {\n  console.log('Hello from ScriptFox!');\n})();"}
      />

      {installError.value && (
        <p style={{ color: 'var(--color-danger)', marginTop: 8 }}>{installError}</p>
      )}
      {installSuccess.value && (
        <p style={{ color: 'var(--color-success)', marginTop: 8 }}>{installSuccess}</p>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button class="btn btn-secondary" onClick={doPreview} disabled={!code.value.trim()}>
          Preview
        </button>
        <button class="btn btn-primary" onClick={doInstall} disabled={!code.value.trim()}>
          Install
        </button>
      </div>

      {previewData.value && (
        <div
          style={{
            marginTop: 16,
            padding: 16,
            background: 'var(--color-bg-secondary)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--color-border)',
          }}
        >
          <h4 style={{ fontSize: 14, marginBottom: 12 }}>Script Preview</h4>

          {!previewData.value.hasBlock && (
            <div
              style={{
                padding: '8px 12px',
                background: '#fef3c7',
                color: '#92400e',
                borderRadius: 'var(--radius-sm)',
                marginBottom: 12,
                fontSize: 13,
              }}
            >
              No metadata block found.
            </div>
          )}

          <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse' }}>
            <tbody>
              <MetadataRow label="Name" value={previewData.value.meta.name || '(unnamed)'} />
              {previewData.value.meta.version && <MetadataRow label="Version" value={previewData.value.meta.version} />}
              {previewData.value.meta.description && <MetadataRow label="Description" value={previewData.value.meta.description} />}
              {previewData.value.meta.match.length > 0 && (
                <MetadataRow label="Matches" value={previewData.value.meta.match.join(', ')} mono />
              )}
              {previewData.value.meta.include.length > 0 && (
                <MetadataRow label="Includes" value={previewData.value.meta.include.join(', ')} mono />
              )}
              {previewData.value.meta.grant.length > 0 && (
                <MetadataRow label="Grants" value={previewData.value.meta.grant.join(', ')} />
              )}
              {previewData.value.meta.connect.length > 0 && (
                <MetadataRow label="Connects" value={previewData.value.meta.connect.join(', ')} mono />
              )}
              <tr>
                <td style={{ padding: '4px 8px 4px 0', color: 'var(--color-text-secondary)' }}>
                  Risk
                </td>
                <td style={{ padding: 4 }}>
                  <span style={{ color: riskLevel(previewData.value.meta).color, fontWeight: 600 }}>
                    {riskLevel(previewData.value.meta).level}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>

          {previewData.value.warnings.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 13, color: 'var(--color-warning)', fontWeight: 600, marginBottom: 4 }}>
                Warnings
              </div>
              {previewData.value.warnings.map((w, i) => (
                <div
                  key={i}
                  style={{
                    fontSize: 12,
                    padding: '4px 8px',
                    background: '#fef3c7',
                    color: '#92400e',
                    borderRadius: 'var(--radius-sm)',
                    marginBottom: 4,
                  }}
                >
                  {w.message}
                </div>
              ))}
            </div>
          )}

          {previewData.value.existingScript && (
            <div
              style={{
                marginTop: 12,
                padding: '8px 12px',
                background: '#dbeafe',
                color: '#1e40af',
                borderRadius: 'var(--radius-sm)',
                fontSize: 13,
              }}
            >
              A script with the same name and namespace is already installed
              ({previewData.value.existingScript.name}
              {previewData.value.existingScript.version ? ` v${previewData.value.existingScript.version}` : ''}).
              Installing will update it.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MetadataRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <tr>
      <td style={{ padding: '4px 8px 4px 0', color: 'var(--color-text-secondary)', whiteSpace: 'nowrap', verticalAlign: 'top' }}>
        {label}
      </td>
      <td style={{ padding: 4, fontFamily: mono ? 'var(--font-mono)' : undefined, fontSize: mono ? 12 : 13, wordBreak: 'break-all' }}>
        {value}
      </td>
    </tr>
  );
}

render(<Dashboard />, document.getElementById('app')!);
