// Fallback injection bootstrap — used only when chrome.userScripts is
// unavailable (older Chrome, Firefox builds). Content scripts cannot use
// chrome.tabs, so all matching/execution happens in the service worker,
// which knows sender.tab / sender.frameId / sender.url.
(function bootstrap() {
  if (chrome.userScripts) {
    return;
  }

  try {
    chrome.runtime.sendMessage({ type: 'inject:fallback' }, () => {
      // Swallow errors: the service worker may have no receiver yet during
      // cold start, and some frames (e.g. extension pages) are not injectable.
      void chrome.runtime.lastError;
    });
  } catch {
    // Extension context invalidated — nothing to do.
  }
})();
