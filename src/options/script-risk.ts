import type { ScriptMeta } from '../shared/types';

export interface ScriptRisk {
  level: string;
  color: string;
}

export function getScriptRisk(meta: ScriptMeta): ScriptRisk {
  const allUrls = meta.match.some(isWidePattern) || meta.include.some(isWidePattern);
  const hasConnect = meta.connect.length > 0;
  const grantCount = meta.grant.filter((grant) => grant !== 'none').length;

  if (allUrls && (hasConnect || grantCount > 3)) {
    return { level: 'High - Wide access with network and API permissions', color: 'var(--color-danger)' };
  }
  if (allUrls || hasConnect) {
    return { level: 'Medium - Access to multiple sites or network', color: 'var(--color-warning)' };
  }
  return { level: 'Low - Limited access', color: 'var(--color-success)' };
}

function isWidePattern(pattern: string): boolean {
  return pattern === '<all_urls>' || pattern === '*://*/*' || pattern === 'http*://*/*' || pattern === '*';
}
