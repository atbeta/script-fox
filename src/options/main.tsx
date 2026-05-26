import { render } from 'preact';
import '../styles/theme.css';
import { signal } from '@preact/signals';
import { sendMessage } from '../shared/messaging';
import type { StoredScript } from '../shared/types';
import { useEffect } from 'preact/hooks';
import { getTestScriptList, getTestScript } from '../runtime/test-scripts';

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
  const installError = signal('');
  const installSuccess = signal('');
  const testStatus = signal<Record<string, string>>({});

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
        Paste a userscript source code below (.user.js format).
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.target as HTMLFormElement;
          const code = (form.elements.namedItem('code') as HTMLTextAreaElement)
            .value;
          if (!code.trim()) {
            installError.value = 'Please paste a script source';
            return;
          }
          installError.value = '';
          installSuccess.value = '';
          const res = await sendMessage({ type: 'install:script', code });
          if (res.success) {
            installSuccess.value = 'Script installed successfully!';
            onInstalled();
          } else {
            installError.value = res.error || 'Install failed';
          }
        }}
      >
        <textarea
          name="code"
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
          <p style={{ color: 'var(--color-danger)', marginTop: 8 }}>
            {installError}
          </p>
        )}
        {installSuccess.value && (
          <p style={{ color: 'var(--color-success)', marginTop: 8 }}>
            {installSuccess}
          </p>
        )}
        <button
          type="submit"
          class="btn btn-primary"
          style={{ marginTop: 12 }}
        >
          Install
        </button>
      </form>
    </div>
  );
}

render(<Dashboard />, document.getElementById('app')!);
