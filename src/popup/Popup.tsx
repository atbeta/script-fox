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
    <div style={{ width: 360, display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 18px',
          borderBottom: '1px solid var(--color-border)',
          background: 'var(--color-bg-elevated)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <rect width="24" height="24" rx="6" fill="url(#g)" />
            <path d="M7 8l5 4-5 4V8z" fill="#fff" />
            <path d="M12 8l5 4-5 4V8z" fill="#fff" opacity=".6" />
            <defs>
              <linearGradient id="g" x1="0" y1="0" x2="24" y2="24">
                <stop stop-color="#6366f1" /><stop offset="1" stop-color="#a855f7" />
              </linearGradient>
            </defs>
          </svg>
          <div>
            <h1 style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.2 }}>ScriptFox</h1>
          </div>
        </div>
        <button class="btn btn-ghost" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => chrome.runtime.openOptionsPage()}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
        </button>
      </header>

      <div style={{ padding: '14px 18px', minHeight: 60 }}>
        {loading.value ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 20 }}>
            <div class="animate-fade-in text-muted">Loading...</div>
          </div>
        ) : error.value ? (
          <div style={{ padding: 12, background: 'var(--color-danger-bg)', borderRadius: 'var(--radius-sm)', fontSize: 12, color: 'var(--color-danger)' }}>
            {error}
          </div>
        ) : scripts.value.length === 0 && menuCommands.value.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 0' }}>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" stroke-width="1.5" style={{ marginBottom: 10, opacity: 0.5 }}>
              <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/>
            </svg>
            <p style={{ fontSize: 13, fontWeight: 500, marginBottom: 4 }}>No scripts on this page</p>
            <p class="text-muted">Install one to get started</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {scripts.value.map((script) => (
              <div
                key={script.id}
                class="animate-slide-in"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 14px',
                  background: 'var(--color-bg-elevated)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--color-border)',
                  transition: 'border-color var(--duration-fast)',
                }}
              >
                <div
                  class={`toggle ${script.enabled ? 'active' : ''}`}
                  onClick={() => toggleScript(script.id, !script.enabled)}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {script.name}
                  </div>
                  {script.meta.version && (
                    <span class="badge badge-neutral" style={{ marginTop: 2 }}>v{script.meta.version}</span>
                  )}
                </div>
                {script.enabled && (
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--color-success)', flexShrink: 0 }} />
                )}
              </div>
            ))}

            {menuCommands.value.length > 0 && (
              <div style={{ marginTop: 4 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6, paddingLeft: 2 }}>
                  Commands
                </div>
                {menuCommands.value.map((cmd, i) => (
                  <button
                    key={`${cmd.scriptId}-${i}`}
                    class="btn btn-secondary"
                    style={{ width: '100%', justifyContent: 'flex-start', marginBottom: 4, fontSize: 12 }}
                    onClick={() => triggerCommand(cmd.commandName)}
                  >
                    {cmd.commandName}
                    <span class="text-muted" style={{ marginLeft: 'auto' }}>{cmd.scriptName}</span>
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
