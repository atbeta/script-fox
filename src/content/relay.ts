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
