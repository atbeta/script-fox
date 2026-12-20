import { useEffect } from 'preact/hooks';

interface DialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function Dialog({
  open, title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel',
  danger, onConfirm, onCancel,
}: DialogProps) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onCancel(); }
    };
    window.addEventListener('keydown', handler, true);
    return () => window.removeEventListener('keydown', handler, true);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div class="dialog-overlay" onClick={onCancel}>
      <div class="dialog-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h3 class="dialog-panel__title">{title}</h3>
        <p class="dialog-panel__message">{message}</p>
        <div class="dialog-panel__actions">
          <button type="button" class="btn btn-secondary" autoFocus onClick={onCancel}>{cancelLabel}</button>
          <button type="button" class={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
