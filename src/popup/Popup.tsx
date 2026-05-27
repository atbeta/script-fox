import { signal, effect } from '@preact/signals';
import { sendMessage } from '../shared/messaging';
import type { RuntimeScript } from '../shared/types';

interface MenuCommand {
  scriptId: string;
  scriptName: string;
  commandName: string;
}

const scripts = signal<RuntimeScript[]>([]);
const menuCommands = signal<MenuCommand[]>([]);
const error = signal('');
const loading = signal(true);
let currentTabId: number | undefined;

async function loadTabData() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab?.url) {
      error.value = 'Cannot determine current tab';
      loading.value = false;
      return;
    }

    currentTabId = tab.id;

    const [scriptsRes, commandsRes] = await Promise.all([
      sendMessage<RuntimeScript[]>({ type: 'get:tab-scripts', tabId: tab.id, url: tab.url }),
      sendMessage<MenuCommand[]>({ type: 'get:menu-commands', tabId: tab.id }),
    ]);

    if (scriptsRes.success && scriptsRes.data) {
      scripts.value = scriptsRes.data;
    }
    if (commandsRes.success && commandsRes.data) {
      menuCommands.value = commandsRes.data;
    }
    if (!scriptsRes.success && !commandsRes.success) {
      error.value = scriptsRes.error || 'Failed to load';
    }
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
}

async function toggleScript(scriptId: string, enabled: boolean) {
  await sendMessage({ type: 'toggle:script', scriptId, enabled });
  loadTabData();
}

async function triggerCommand(commandName: string) {
  if (!currentTabId) return;
  await sendMessage({ type: 'trigger:menu-command', tabId: currentTabId, commandName });
  window.close();
}

effect(() => {
  loadTabData();
});

export function Popup() {
  return (
    <div style={{ width: 360, padding: '12px 16px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
        }}
      >
        <h1 style={{ fontSize: 16, fontWeight: 700 }}>ScriptFox</h1>
        <button
          class="btn btn-secondary"
          onClick={() => chrome.runtime.openOptionsPage()}
        >
          Dashboard
        </button>
      </div>

      {loading.value ? (
        <p class="text-muted">Loading...</p>
      ) : error.value ? (
        <p style={{ color: 'var(--color-danger)' }}>{error}</p>
      ) : scripts.value.length === 0 && menuCommands.value.length === 0 ? (
        <p class="text-muted">No scripts active on this page</p>
      ) : (
        <>
          {scripts.value.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: menuCommands.value.length > 0 ? 8 : 0 }}>
              {scripts.value.map((s) => (
                <div
                  key={s.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    background: 'var(--color-bg-secondary)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{s.name}</div>
                    {s.meta.version && (
                      <span class="text-muted">v{s.meta.version}</span>
                    )}
                  </div>
                  <label style={{ cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={s.enabled}
                      onChange={(e) =>
                        toggleScript(s.id, (e.target as HTMLInputElement).checked)
                      }
                    />
                  </label>
                </div>
              ))}
            </div>
          )}

          {menuCommands.value.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 2 }}>
                Menu Commands
              </div>
              {menuCommands.value.map((cmd, i) => (
                <button
                  key={`${cmd.scriptId}-${i}`}
                  class="btn btn-secondary"
                  style={{ justifyContent: 'flex-start', fontSize: 13, padding: '6px 10px' }}
                  onClick={() => triggerCommand(cmd.commandName)}
                >
                  {cmd.commandName}
                  <span class="text-muted" style={{ marginLeft: 'auto', fontSize: 11 }}>
                    {cmd.scriptName}
                  </span>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      <hr
        style={{
          margin: '12px 0',
          border: 'none',
          borderTop: '1px solid var(--color-border)',
        }}
      />
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <button
          class="btn btn-secondary"
          onClick={() =>
            chrome.tabs.create({
              url: chrome.runtime.getURL('options/index.html'),
            })
          }
        >
          Manage Scripts
        </button>
      </div>
    </div>
  );
}
