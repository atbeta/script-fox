export function setupContextMenu(): void {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'install-userscript',
      title: 'Install user script with ScriptFox',
      contexts: ['link'],
      targetUrlPatterns: ['*://*/*.user.js', '*://*/*.user.js?*'],
    });
    chrome.contextMenus.create({
      id: 'install-userscript-page',
      title: 'Install user scripts on this page with ScriptFox',
      contexts: ['page'],
      documentUrlPatterns: [
        '*://greasyfork.org/*/scripts/*',
        '*://openuserjs.org/*/scripts/*',
      ],
    });
  });

  chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId === 'install-userscript' && info.linkUrl) {
      await installScriptFromUrl(info.linkUrl, tab?.id);
    }
    if (info.menuItemId === 'install-userscript-page' && tab?.id) {
      chrome.tabs.sendMessage(tab.id, { type: 'sf:install-scripts' });
    }
  });
}

async function installScriptFromUrl(url: string, tabId?: number) {
  try {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const code = await resp.text();
    const { registerScript, restoreAllScripts } = await import('./registry');
    await registerScript(code);
    await restoreAllScripts();
    if (tabId) {
      chrome.action.setBadgeText({ tabId, text: '✓' });
      setTimeout(() => chrome.action.setBadgeText({ tabId, text: '' }), 2000);
    }
  } catch (e) {
    console.error('[ScriptFox] Failed to install from URL:', e);
  }
}
