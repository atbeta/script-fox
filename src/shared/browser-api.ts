export function detectBrowser(): 'chrome' | 'firefox' | 'edge' | 'unknown' {
  if (typeof browser !== 'undefined') return 'firefox';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('edg/')) return 'edge';
  if (ua.includes('chrome')) return 'chrome';
  return 'unknown';
}

function getApi() {
  return (typeof browser !== 'undefined' ? browser : chrome) as typeof chrome;
}

export function sendRuntimeMessage<T = unknown>(message: unknown): Promise<T> {
  const api = getApi();
  if (typeof browser !== 'undefined') {
    return (api.runtime.sendMessage as any)(message) as Promise<T>;
  }
  return new Promise((resolve, reject) => {
    api.runtime.sendMessage(message, (response: T) => {
      if (api.runtime.lastError) {
        reject(new Error(api.runtime.lastError.message));
        return;
      }
      resolve(response);
    });
  });
}

export function addRuntimeListener(
  handler: (message: any, sender: any) => Promise<any> | any
): () => void {
  const api = getApi();

  const chromeHandler = (
    message: any,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: any) => void
  ): boolean => {
    const result = handler(message, sender);
    if (result instanceof Promise) {
      result.then(sendResponse, sendResponse);
      return true;
    }
    sendResponse(result);
    return false;
  };

  api.runtime.onMessage.addListener(chromeHandler as any);
  return () => api.runtime.onMessage.removeListener(chromeHandler as any);
}

export function getStorageApi() {
  return getApi().storage;
}

export function getUserScriptsApi(): typeof chrome.userScripts | undefined {
  return getApi().userScripts;
}

export function getRuntimeApi() {
  return getApi().runtime;
}

export function getTabsApi() {
  return getApi().tabs;
}

export function getAlarmsApi() {
  return getApi().alarms;
}
