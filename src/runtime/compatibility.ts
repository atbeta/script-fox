import type { ScriptMeta } from '../shared/types';

export interface CompatibilityIssue {
  type: 'warning' | 'error' | 'info';
  message: string;
}

const UNSUPPORTED_GRANTS = ['GM_webRequest', 'GM_cookie', 'GM_getResourceURL', 'GM_addValueChangeListener', 'GM_removeValueChangeListener'];

export function checkCompatibility(meta: ScriptMeta): CompatibilityIssue[] {
  const issues: CompatibilityIssue[] = [];

  if (!meta.name) {
    issues.push({ type: 'warning', message: 'Missing @name in metadata' });
  }

  if (meta.match.length === 0 && meta.include.length === 0) {
    issues.push({ type: 'error', message: 'No @match or @include rules. Script will not run on any page.' });
  }

  for (const grant of meta.grant) {
    if (UNSUPPORTED_GRANTS.includes(grant)) {
      issues.push({ type: 'warning', message: `Uses ${grant} which is not supported by ScriptFox` });
    }
  }

  if (meta.require.length > 0) {
    issues.push({
      type: 'info',
      message: `Uses ${meta.require.length} @require script(s). Dependencies are fetched at install time.`,
    });
  }

  if (meta.connect.length > 0) {
    const hasWildcard = meta.connect.some((c) => c === '*');
    if (hasWildcard) {
      issues.push({ type: 'warning', message: 'Uses @connect *, allowing requests to any domain' });
    }
  }

  return issues;
}

export function getUnsupportedGrantWarning(grant: string): string | null {
  if (UNSUPPORTED_GRANTS.includes(grant)) {
    return `${grant} is not supported by ScriptFox`;
  }
  return null;
}
