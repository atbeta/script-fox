import { toast, dismissToast } from '../shared/toast';

export function ToastHost() {
  const item = toast.value;
  if (!item) return null;

  return (
    <div class="toast-host" role="status" aria-live="polite">
      <div class={`toast toast--${item.kind}`}>
        <span class="toast__message">{item.message}</span>
        <button type="button" class="toast__dismiss btn btn-ghost" aria-label="Dismiss" onClick={dismissToast}>×</button>
      </div>
    </div>
  );
}
