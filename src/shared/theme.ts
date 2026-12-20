/** Theme preference — auto follows OS, explicit light/dark overrides via data-theme. */
import { signal } from '@preact/signals';

export type ThemePreference = 'auto' | 'light' | 'dark';
const THEME_KEY = 'sf_theme';

export const themePreference = signal<ThemePreference>('auto');

function applyToDom(pref: ThemePreference) {
  if (pref === 'auto') {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = pref;
  }
}

export async function initTheme(): Promise<void> {
  try {
    const stored = (await chrome.storage.local.get(THEME_KEY))[THEME_KEY] as ThemePreference | undefined;
    const pref: ThemePreference = stored === 'light' || stored === 'dark' ? stored : 'auto';
    themePreference.value = pref;
    applyToDom(pref);
  } catch {
    applyToDom('auto');
  }
}

export async function setThemePreference(pref: ThemePreference): Promise<void> {
  themePreference.value = pref;
  applyToDom(pref);
  try {
    await chrome.storage.local.set({ [THEME_KEY]: pref });
  } catch {}
}

/** Effective dark-mode state, honoring manual override (falls back to OS). */
export function isDarkMode(): boolean {
  const explicit = typeof document !== 'undefined' ? document.documentElement.dataset.theme : undefined;
  if (explicit === 'dark') return true;
  if (explicit === 'light') return false;
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}
