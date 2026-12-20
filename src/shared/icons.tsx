type IconProps = { size?: number; class?: string };

const defaults = { size: 16, class: '' };

function svgProps({ size, class: cls }: IconProps) {
  const s = size ?? defaults.size;
  return { width: s, height: s, viewBox: '0 0 24 24', fill: 'none', class: cls, 'aria-hidden': true as const };
}

export function IconEdit(p: IconProps = {}) {
  const s = svgProps(p);
  return (
    <svg {...s} stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
      <path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

export function IconTrash(p: IconProps = {}) {
  const s = svgProps(p);
  return (
    <svg {...s} stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
    </svg>
  );
}

export function IconPlus(p: IconProps = {}) {
  const s = svgProps(p);
  return (
    <svg {...s} stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

export function IconChevronLeft(p: IconProps = {}) {
  const s = svgProps(p);
  return (
    <svg {...s} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

export function IconTags(p: IconProps = {}) {
  const s = svgProps(p);
  return (
    <svg {...s} stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  );
}

export function IconActivity(p: IconProps = {}) {
  const s = svgProps(p);
  return (
    <svg {...s} stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  );
}

export function IconSave(p: IconProps = {}) {
  const s = svgProps(p);
  return (
    <svg {...s} stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" />
      <polyline points="17 21 17 13 7 13 7 21" />
      <polyline points="7 3 7 8 15 8" />
    </svg>
  );
}

export function IconX(p: IconProps = {}) {
  const s = svgProps(p);
  return (
    <svg {...s} stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export function IconSparkles(p: IconProps = {}) {
  const s = svgProps(p);
  return (
    <svg {...s} stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 3l1.2 4.2L17 8l-3.8 1.2L12 14l-1.2-4.8L7 8l3.8-0.8L12 3z" />
      <path d="M5 16l.6 2.1L8 19l-2.1.6L5 22l-.6-2.4L2 19l2.4-.5L5 16z" />
      <path d="M19 14l.5 1.7L21 16l-1.5.5L19 18l-.5-1.8L17 16l1.5-.3L19 14z" />
    </svg>
  );
}

export function IconList(p: IconProps = {}) {
  const s = svgProps(p);
  return (
    <svg {...s} stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  );
}

export function IconCheckCircle(p: IconProps = {}) {
  const s = svgProps(p);
  return (
    <svg {...s} stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

export function IconPauseCircle(p: IconProps = {}) {
  const s = svgProps(p);
  return (
    <svg {...s} stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="10" y1="15" x2="10" y2="9" />
      <line x1="14" y1="15" x2="14" y2="9" />
    </svg>
  );
}

export function IconSliders(p: IconProps = {}) {
  const s = svgProps(p);
  return (
    <svg {...s} stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
      <circle cx="9" cy="6" r="2" fill="var(--color-surface, #fff)" />
      <circle cx="15" cy="12" r="2" fill="var(--color-surface, #fff)" />
      <circle cx="7" cy="18" r="2" fill="var(--color-surface, #fff)" />
    </svg>
  );
}

export function IconDatabase(p: IconProps = {}) {
  const s = svgProps(p);
  return (
    <svg {...s} stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5" />
      <path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3" />
    </svg>
  );
}
