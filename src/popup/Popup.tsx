import { signal, effect } from '@preact/signals';
import { sendMessage } from '../shared/messaging';
import { BrandMark } from '../shared/BrandMark';
import { t, locale, initLocale } from '../shared/i18n';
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
let localeReady = false;

async function loadTabData() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab?.url) {
      error.value = t('popup.tabError');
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
    if (!scriptsRes.success && !commandsRes.success) error.value = scriptsRes.error || t('popup.failed');
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
}

async function toggleScript(scriptId: string, enabled: boolean) {
  const prev = scripts.value.find(s => s.id === scriptId);
  if (prev) prev.enabled = enabled;
  scripts.value = [...scripts.value];
  await sendMessage({ type: 'toggle:script', scriptId, enabled });
}

async function triggerCommand(commandName: string) {
  if (!currentTabId) return;
  await sendMessage({ type: 'trigger:menu-command', tabId: currentTabId, commandName });
  window.close();
}

effect(() => {
  void (async () => {
    if (!localeReady) {
      await initLocale();
      localeReady = true;
    }
    loadTabData();
  })();
});

export function Popup() {
  void locale.value;
  const activeCount = () => scripts.value.filter(s => s.enabled).length;

  return (
    <div class="popup">
      <header class="popup-header">
        <div class="popup-header__brand">
          <BrandMark size={24} gradId="sf-popup-brand" />
          <span>{t('app.name')}</span>
        </div>
        <button type="button" class="btn btn-ghost" style={{ padding: '4px 6px' }}
          onClick={() => chrome.runtime.openOptionsPage()}
          title={t('popup.dashboard')}
          aria-label={t('popup.dashboard')}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
          </svg>
        </button>
      </header>

      <div class="popup-body">
        {loading.value ? (
          <div class="loading-placeholder" style={{ textAlign: 'center', padding: '20px 0', fontSize: 12 }}>{t('popup.loading')}</div>
        ) : error.value ? (
          <div class="alert alert--danger">{error.value}</div>
        ) : scripts.value.length === 0 && menuCommands.value.length === 0 ? (
          <div class="empty-state" style={{ padding: '28px 12px' }}>
            <span class="text-secondary" style={{ fontWeight: 600, display: 'block', marginBottom: 4, fontSize: 13 }}>
              {currentUrl.value || t('popup.currentSite')}
            </span>
            <span class="text-muted">{t('popup.noScripts')}</span>
          </div>
        ) : (
          <>
            <div class="popup-site-bar">
              <span class="popup-site-bar__host">{currentUrl.value || t('popup.currentSite')}</span>
              <span class="popup-site-bar__count">{t('popup.activeCount', { count: activeCount() })}</span>
            </div>

            {scripts.value.map((script) => (
              <div key={script.id} class={`popup-card ${script.enabled ? 'is-enabled' : ''}`}>
                <div class="popup-card__info">
                  <div class="popup-card__name">{script.name}</div>
                  {script.meta.version && <div class="popup-card__ver">v{script.meta.version}</div>}
                </div>
                <div
                  class={`toggle ${script.enabled ? 'active' : ''}`}
                  role="switch"
                  aria-checked={script.enabled}
                  aria-label={t('script.toggle', { name: script.name })}
                  onClick={() => toggleScript(script.id, !script.enabled)}
                />
              </div>
            ))}

            {menuCommands.value.length > 0 && (
              <div style={{ marginTop: 4 }}>
                <div class="popup-section-label">{t('script.commands')}</div>
                {menuCommands.value.map((cmd, i) => (
                  <button key={`${cmd.scriptId}-${i}`} type="button" class="btn btn-secondary"
                    style={{ width: '100%', justifyContent: 'flex-start', marginBottom: 4, fontSize: 11, padding: '6px 10px' }}
                    onClick={() => triggerCommand(cmd.commandName)}>
                    <span class="truncate" style={{ flex: 1, textAlign: 'left' }}>{cmd.commandName}</span>
                    {cmd.scriptName && (
                      <span class="text-muted" style={{ fontSize: 10, marginLeft: 6, flexShrink: 0 }}>{cmd.scriptName}</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
