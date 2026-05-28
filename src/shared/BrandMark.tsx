/** Shared logo mark — gradient ids are scoped per instance to avoid SVG clashes */
export function BrandMark({ size = 24, gradId = 'sf-brand' }: { size?: number; gradId?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" class="brand-mark">
      <rect width="24" height="24" rx="6" fill="var(--color-surface-3)" stroke="var(--color-border-strong)" stroke-width="1" />
      <path d="M7 8l5 4-5 4V8z" fill="var(--color-text-secondary)" />
      <path d="M12 8l5 4-5 4V8z" fill="var(--color-text-muted)" />
    </svg>
  );
}

export function scriptInitial(name: string): string {
  const c = name.trim()[0];
  return c ? c.toUpperCase() : '?';
}
