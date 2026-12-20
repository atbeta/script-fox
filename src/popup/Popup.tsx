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

let currentFullUrl = '';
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
    currentFullUrl = tab.url;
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

function sitePattern(): string {
  try {
    const host = new URL(currentFullUrl).hostname;
    // strip leading www. so the pause covers bare domain + subdomains
    const bare = host.replace(/^www\./, '');
    return bare === host ? `*://${host}/*` : `*://*.${bare}/*`;
  } catch {
    return '*://*/*';
  }
}

async function setSiteExcluded(scriptId: string, excluded: boolean) {
  const pattern = sitePattern();
  const prev = scripts.value.find(s => s.id === scriptId);
  if (prev) prev.siteExcluded = excluded;
  scripts.value = [...scripts.value];
  await sendMessage({ type: 'site:set-excluded', scriptId, pattern, excluded });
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
          <div class="popup-empty">
            <div class="popup-empty__icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
            </div>
            <span class="popup-empty__host">{currentUrl.value || t('popup.currentSite')}</span>
            <span class="popup-empty__hint">{t('popup.noScripts')}</span>
            <button type="button" class="btn btn-secondary btn-sm popup-empty__cta"
              onClick={() => chrome.tabs.create({ url: chrome.runtime.getURL('options/index.html') + '#install' })}>
              {t('popup.findScripts')}
            </button>
          </div>
        ) : (
          <>
            <div class="popup-site-bar">
              <span class="popup-site-bar__host">{currentUrl.value || t('popup.currentSite')}</span>
              <span class="popup-site-bar__count">{t('popup.activeCount', { count: activeCount() })}</span>
            </div>

            <div class="popup-group">
              {scripts.value.filter(sc => !sc.siteExcluded).map((script) => (
                <div key={script.id} class={`popup-row ${script.enabled ? '' : 'popup-row--disabled'}`}>
                  <div class="popup-row__info popup-row__info--link"
                    role="link" tabIndex={0}
                    title={t('editor.edit')}
                    onClick={() => chrome.tabs.create({ url: chrome.runtime.getURL('options/index.html') + '#edit-' + script.id })}
                    onKeyDown={(e) => { if (e.key === 'Enter') chrome.tabs.create({ url: chrome.runtime.getURL('options/index.html') + '#edit-' + script.id }); }}>
                    <span class="popup-row__name">{script.name}</span>
                    {script.meta.version && <span class="popup-row__ver">v{script.meta.version}</span>}
                  </div>
                  <button type="button" class="popup-row__site-btn"
                    aria-label={t('popup.pauseHere')} title={t('popup.pauseHere')}
                    onClick={() => setSiteExcluded(script.id, true)}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
                  </button>
                  <div
                    class={`toggle ${script.enabled ? 'active' : ''}`}
                    role="switch"
                    aria-checked={script.enabled}
                    aria-label={t('script.toggle', { name: script.name })}
                    onClick={() => toggleScript(script.id, !script.enabled)}
                  />
                </div>
              ))}
            </div>

            {scripts.value.some(sc => sc.siteExcluded) && (
              <>
                <div class="popup-section-label">{t('popup.pausedHere')}</div>
                <div class="popup-group">
                  {scripts.value.filter(sc => sc.siteExcluded).map((script) => (
                    <div key={script.id} class="popup-row popup-row--disabled">
                      <div class="popup-row__info">
                        <span class="popup-row__name">{script.name}</span>
                        {script.meta.version && <span class="popup-row__ver">v{script.meta.version}</span>}
                      </div>
                      <button type="button" class="popup-row__resume-btn"
                        onClick={() => setSiteExcluded(script.id, false)}>
                        {t('popup.resumeHere')}
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}

            {menuCommands.value.length > 0 && (
              <>
                <div class="popup-section-label">{t('script.commands')}</div>
                <div class="popup-group">
                  {menuCommands.value.map((cmd, i) => (
                    <div key={`${cmd.scriptId}-${i}`} class="popup-row popup-row--clickable"
                      role="button" tabIndex={0}
                      onClick={() => triggerCommand(cmd.commandName)}
                      onKeyDown={(e) => { if (e.key === 'Enter') triggerCommand(cmd.commandName); }}>
                      <span class="popup-row__cmd">{cmd.commandName}</span>
                      {cmd.scriptName && <span class="popup-row__src">{cmd.scriptName}</span>}
                      <svg class="popup-row__chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
