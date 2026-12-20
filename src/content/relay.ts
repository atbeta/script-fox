window.addEventListener('message', (e) => {
  if (e.source !== window) return;
  let data;
  try { data = JSON.parse(e.data); } catch(_) { return; }
  if (!data || data.ns !== '__sf__' || data.direction !== 'request') return;

  const { requestId, message } = data;
  if (!requestId || !message) return;

  chrome.runtime.sendMessage(message, (response: any) => {
    if (chrome.runtime.lastError) {
      window.postMessage(JSON.stringify({
        ns: '__sf__',
        direction: 'response',
        requestId,
        response: { success: false, error: String(chrome.runtime.lastError.message || '') },
      }), '*');
      return;
    }
    window.postMessage(JSON.stringify({
      ns: '__sf__',
      direction: 'response',
      requestId,
      response: response || { success: false },
    }), '*');
  });
});

// Broadcast GM storage changes into the page so GME_settings.onChange
// handlers in userscripts can react to dashboard edits.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  for (const key of Object.keys(changes)) {
    if (!key.startsWith('gm:')) continue;
    const scriptId = key.slice(3);
    const change = changes[key];
    const oldVals = (change.oldValue || {}) as Record<string, unknown>;
    const newVals = (change.newValue || {}) as Record<string, unknown>;
    const keys = new Set([...Object.keys(oldVals), ...Object.keys(newVals)]);
    for (const gmKey of keys) {
      if (oldVals[gmKey] === newVals[gmKey]) continue;
      window.postMessage(JSON.stringify({
        ns: '__sf__',
        direction: 'broadcast',
        scriptId,
        gmKey,
        newValue: newVals[gmKey],
      }), '*');
    }
  }
});
