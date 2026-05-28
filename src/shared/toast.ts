import { signal } from '@preact/signals';

export type ToastKind = 'success' | 'error' | 'info';

export interface ToastState {
  message: string;
  kind: ToastKind;
}

export const toast = signal<ToastState | null>(null);

let hideTimer: ReturnType<typeof setTimeout> | undefined;

export function showToast(message: string, kind: ToastKind = 'success', durationMs = 3200): void {
  toast.value = { message, kind };
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    if (toast.value?.message === message) toast.value = null;
  }, durationMs);
}

export function dismissToast(): void {
  toast.value = null;
  if (hideTimer) clearTimeout(hideTimer);
}
