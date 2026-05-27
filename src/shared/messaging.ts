import { sendRuntimeMessage, addRuntimeListener } from './browser-api';
import type { BackgroundMessage, BackgroundResponse } from './types';

export async function sendMessage<T = unknown>(
  message: BackgroundMessage
): Promise<BackgroundResponse<T>> {
  try {
    const response = await sendRuntimeMessage<BackgroundResponse<T>>(message);
    if (response && response.error) {
      return { success: false, error: response.error };
    }
    return response || { success: false, error: 'No response' };
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}

export function listenMessages(
  handler: (message: BackgroundMessage, sender: chrome.runtime.MessageSender) => Promise<BackgroundResponse> | BackgroundResponse
): () => void {
  return addRuntimeListener(handler);
}
