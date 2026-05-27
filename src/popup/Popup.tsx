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
const currentUrl = signal('');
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
    try { currentUrl.value = new URL(tab.url).hostname; } catch { currentUrl.value = tab.url; }

    const [scriptsRes, commandsRes] = await Promise.all([
      sendMessage<RuntimeScript[]>({ type: 'get:tab-scripts', tabId: tab.id, url: tab.url }),
      sendMessage<MenuCommand[]>({ type: 'get:menu-commands', tabId: tab.id }),
    ]);

    if (scriptsRes.success && scriptsRes.data) scripts.value = scriptsRes.data;
    if (commandsRes.success && commandsRes.data) menuCommands.value = commandsRes.data;
    if (!scriptsRes.success && !commandsRes.success) error.value = scriptsRes.error || 'Failed';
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

effect(() => { loadTabData(); });

export function Popup() {
  const activeCount = () => scripts.value.filter(s => s.enabled).length;

  return (
    <div style={{ width: 340, display: 'flex', flexDirection: 'column' }}>
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '11px 15px',
        borderBottom: '1px solid var(--color-border-subtle)',
        background: 'var(--color-surface-2)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <rect width="24" height="24" rx="5" fill="url(#pg)" />
            <path d="M7 8l5 4-5 4V8z" fill="#fff" />
            <path d="M12 8l5 4-5 4V8z" fill="#fff" opacity=".6" />
            <defs><linearGradient id="pg" x1="0" y1="0" x2="24" y2="24"><stop stop-color="#6366f1"/><stop offset="1" stop-color="#a855f7"/></linearGradient></defs>
          </svg>
          <span style={{ fontWeight: 700, fontSize: 13 }}>ScriptFox</span>
        </div>
        <button class="btn btn-ghost" style={{ padding: '4px 6px' }}
          onClick={() => chrome.runtime.openOptionsPage()}
          title="Dashboard">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
          </svg>
        </button>
      </header>

      <div style={{ padding: '11px 15px' }}>
        {loading.value ? (
          <div style={{ textAlign: 'center', padding: 16, color: 'var(--color-text-muted)', fontSize: 12 }}>Loading...</div>
        ) : error.value ? (
          <div style={{ padding: 8, background: 'var(--color-danger-bg)', borderRadius: 'var(--radius-sm)', fontSize: 11, color: 'var(--color-danger)' }}>{error}</div>
        ) : scripts.value.length === 0 && menuCommands.value.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '18px 0' }}>
            <span style={{ fontSize: 12, color: 'var(--color-text-muted)', fontWeight: 500, display: 'block', marginBottom: 2 }}>
              {currentUrl.value || 'Current site'}
            </span>
            <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>No scripts active here</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>
                {currentUrl.value || 'Current site'}
              </span>
              <span style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>
                {activeCount()} active
              </span>
            </div>

            {scripts.value.map((script) => (
              <div key={script.id} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '8px 10px',
                background: 'var(--color-surface-2)',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--color-border-subtle)',
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {script.name}
                  </div>
                  {script.meta.version && <span style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>v{script.meta.version}</span>}
                </div>
                <div
                  class={`toggle ${script.enabled ? 'active' : ''}`}
                  style={{ transform: 'scale(0.85)', flexShrink: 0 }}
                  onClick={() => toggleScript(script.id, !script.enabled)}
                />
              </div>
            ))}

            {menuCommands.value.length > 0 && (
              <div style={{ marginTop: 4 }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4, paddingLeft: 2 }}>
                  Commands
                </div>
                {menuCommands.value.map((cmd, i) => (
                  <button key={`${cmd.scriptId}-${i}`} class="btn btn-secondary"
                    style={{ width: '100%', justifyContent: 'flex-start', marginBottom: 3, fontSize: 11, padding: '5px 10px' }}
                    onClick={() => triggerCommand(cmd.commandName)}>
                    {cmd.commandName}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
