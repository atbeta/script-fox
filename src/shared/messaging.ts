import type { BackgroundMessage, BackgroundResponse } from './types';

export async function sendMessage<T = unknown>(
  message: BackgroundMessage
): Promise<BackgroundResponse<T>> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response: BackgroundResponse<T>) => {
      if (chrome.runtime.lastError) {
        resolve({ success: false, error: chrome.runtime.lastError.message });
        return;
      }
      resolve(response);
    });
  });
}

export function listenMessages(
  handler: (
    message: BackgroundMessage,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response: BackgroundResponse) => void
  ) => boolean | undefined
): () => void {
  chrome.runtime.onMessage.addListener(handler as any);
  return () => chrome.runtime.onMessage.removeListener(handler as any);
}
