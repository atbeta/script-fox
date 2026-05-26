import type { StoredScript } from '../shared/types';

export function matchScripts(url: string, scripts: StoredScript[]): StoredScript[] {
  return scripts.filter((script) => doesScriptMatch(url, script));
}

function doesScriptMatch(url: string, script: StoredScript): boolean {
  const { meta } = script;

  for (const pattern of meta.exclude) {
    if (matchesPattern(url, pattern)) {
      return false;
    }
  }

  if (meta.match.length > 0) {
    for (const pattern of meta.match) {
      if (matchesPattern(url, pattern)) {
        return true;
      }
    }
  }

  for (const pattern of meta.include) {
    if (matchesPattern(url, pattern)) {
      return true;
    }
  }

  return false;
}

function matchesPattern(url: string, pattern: string): boolean {
  try {
    if (pattern === '<all_urls>' || pattern === '*://*/*' || pattern === 'http*://*/*') {
      return true;
    }

    if (pattern.startsWith('/') && pattern.endsWith('/')) {
      const regexStr = pattern.slice(1, -1);
      const regex = new RegExp(regexStr);
      return regex.test(url);
    }

    const regex = globToRegex(pattern);
    return regex.test(url);
  } catch {
    return false;
  }
}

function globToRegex(glob: string): RegExp {
  const escaped = glob
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*')
    .replace(/\?/g, '.');
  return new RegExp('^' + escaped + '$');
}
