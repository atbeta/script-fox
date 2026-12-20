/** In-app mark — keep in sync with public/icons/scriptfox-icon.svg */
export function BrandMark({ size = 24, gradId = 'sf-brand' }: { size?: number; gradId?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" fill="none" aria-hidden="true" class="brand-mark">
      <defs>
        <linearGradient id={gradId} x1="28" y1="24" x2="100" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#7C6CF0" />
          <stop offset="0.55" stop-color="#5B52EB" />
          <stop offset="1" stop-color="#2898E8" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${gradId})`}
        d="M40 36 L52 26 H76 L88 36
           C98 38 104 46 104 56
           V92 C104 102 96 110 86 110
           H42 C32 110 24 102 24 92
           V56 C24 46 30 38 40 36 Z"
      />
      <path d="M54 58 L44 68 L54 78" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M74 58 L84 68 L74 78" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M88 64 L100 68 L88 72" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

export function scriptInitial(name: string): string {
  const c = name.trim()[0];
  return c ? c.toUpperCase() : '?';
}
