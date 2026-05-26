import { render } from 'preact';
import '../styles/theme.css';
import { signal } from '@preact/signals';
import { sendMessage } from '../shared/messaging';
import type { StoredScript, ScriptMeta } from '../shared/types';
import { useEffect } from 'preact/hooks';
import { getTestScriptList, getTestScript } from '../runtime/test-scripts';
import { parseMetadataDetailed, type ParseWarning } from '../runtime/metadata';

const scripts = signal<StoredScript[]>([]);
const error = signal('');
const loading = signal(true);
const activeTab = signal<'scripts' | 'install' | 'settings'>('scripts');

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

      {activeTab.value === 'scripts' && (
        <div>
          <h2 style={{ fontSize: 18, marginBottom: 16 }}>Installed Scripts</h2>
          {loading.value ? (
            <p class="text-muted">Loading...</p>
          ) : error.value ? (
            <p style={{ color: 'var(--color-danger)' }}>{error}</p>
          ) : scripts.value.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: 48,
                color: 'var(--color-text-secondary)',
              }}
            >
              <p>No scripts installed yet.</p>
              <p style={{ marginTop: 8 }}>
                Go to the <strong>Install</strong> tab to add one.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {scripts.value.map((s) => (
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
                  <div>
                    <div style={{ fontWeight: 600 }}>{s.name}</div>
                    <div class="text-muted">
                      {s.meta.description || 'No description'}
                    </div>
                    <div class="text-muted">
                      v{s.meta.version || '0.0'} |{' '}
                      {s.enabled ? (
                        <span style={{ color: 'var(--color-success)' }}>Active</span>
                      ) : (
                        <span>Disabled</span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      class={`btn ${s.enabled ? 'btn-secondary' : 'btn-primary'}`}
                      onClick={async () => {
                        await sendMessage({
                          type: 'toggle:script',
                          scriptId: s.id,
                          enabled: !s.enabled,
                        });
                        loadScripts();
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
                        loadScripts();
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab.value === 'install' && <InstallPage onInstalled={loadScripts} />}

      {activeTab.value === 'settings' && (
        <div>
          <h2 style={{ fontSize: 18, marginBottom: 16 }}>Settings</h2>
          <p class="text-muted">
            Settings will be available in a future update.
          </p>
        </div>
      )}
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
          Quick-install built-in test scripts to verify the extension works correctly.
          Open the browser console to see test output.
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
        Paste a userscript source code below (.user.js format), then preview the parsed metadata before installing.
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
              No metadata block found. The script may not work correctly.
            </div>
          )}

          <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td style={{ padding: '4px 8px 4px 0', color: 'var(--color-text-secondary)', whiteSpace: 'nowrap', verticalAlign: 'top' }}>
                  Name
                </td>
                <td style={{ padding: 4 }}>
                  <strong>{previewData.value.meta.name || '(unnamed)'}</strong>
                </td>
              </tr>
              {previewData.value.meta.version && (
                <tr>
                  <td style={{ padding: '4px 8px 4px 0', color: 'var(--color-text-secondary)' }}>
                    Version
                  </td>
                  <td style={{ padding: 4 }}>{previewData.value.meta.version}</td>
                </tr>
              )}
              {previewData.value.meta.description && (
                <tr>
                  <td style={{ padding: '4px 8px 4px 0', color: 'var(--color-text-secondary)' }}>
                    Description
                  </td>
                  <td style={{ padding: 4 }}>{previewData.value.meta.description}</td>
                </tr>
              )}
              {previewData.value.meta.match.length > 0 && (
                <tr>
                  <td style={{ padding: '4px 8px 4px 0', color: 'var(--color-text-secondary)', verticalAlign: 'top' }}>
                    Matches
                  </td>
                  <td style={{ padding: 4 }}>
                    {previewData.value.meta.match.map((m, i) => (
                      <div key={i} style={{ fontFamily: 'var(--font-mono)', fontSize: 12, wordBreak: 'break-all' }}>
                        {m}
                      </div>
                    ))}
                  </td>
                </tr>
              )}
              {previewData.value.meta.include.length > 0 && (
                <tr>
                  <td style={{ padding: '4px 8px 4px 0', color: 'var(--color-text-secondary)', verticalAlign: 'top' }}>
                    Includes
                  </td>
                  <td style={{ padding: 4 }}>
                    {previewData.value.meta.include.map((m, i) => (
                      <div key={i} style={{ fontFamily: 'var(--font-mono)', fontSize: 12, wordBreak: 'break-all' }}>
                        {m}
                      </div>
                    ))}
                  </td>
                </tr>
              )}
              {previewData.value.meta.grant.length > 0 && (
                <tr>
                  <td style={{ padding: '4px 8px 4px 0', color: 'var(--color-text-secondary)', verticalAlign: 'top' }}>
                    Grants
                  </td>
                  <td style={{ padding: 4 }}>
                    {previewData.value.meta.grant.map((g, i) => (
                      <code key={i} style={{ fontSize: 12, background: 'var(--color-bg)', padding: '1px 4px', borderRadius: 3, marginRight: 4 }}>
                        {g}
                      </code>
                    ))}
                  </td>
                </tr>
              )}
              {previewData.value.meta.connect.length > 0 && (
                <tr>
                  <td style={{ padding: '4px 8px 4px 0', color: 'var(--color-text-secondary)', verticalAlign: 'top' }}>
                    Connects
                  </td>
                  <td style={{ padding: 4 }}>
                    {previewData.value.meta.connect.map((c, i) => (
                      <div key={i} style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                        {c}
                      </div>
                    ))}
                  </td>
                </tr>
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
              A script with the same name and namespace is already installed ({previewData.value.existingScript.name}
              {previewData.value.existingScript.version ? ` v${previewData.value.existingScript.version}` : ''}).
              Installing will update the existing script.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

render(<Dashboard />, document.getElementById('app')!);
