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

  for (const pattern of script.userExcludes || []) {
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

interface MatchParts {
  schemes: string[];
  host: string;
  hostWildcard: boolean;
  hostAny: boolean;
  pathRegex: RegExp;
}

// Chrome match-pattern semantics:
//   scheme://host/path — there is no port component; ports never participate.
//   scheme `*` (and legacy `http*`) matches http+https.
//   host `*` matches any host; `*.example.com` matches example.com AND its subdomains.
//   path is a glob matched against pathname + query string.
function parseMatchPattern(pattern: string): MatchParts | null {
  const m = /^([A-Za-z*]+):\/\/([^/]*)(\/.*)$/.exec(pattern);
  if (!m) return null;
  const [, schemeRaw, hostRaw, pathRaw] = m;

  let schemes: string[];
  if (schemeRaw === '*' || schemeRaw === 'http*') {
    schemes = ['http', 'https'];
  } else {
    schemes = [schemeRaw.toLowerCase()];
  }

  const hostAny = hostRaw === '*';
  const hostWildcard = !hostAny && hostRaw.startsWith('*.');
  const host = hostWildcard ? hostRaw.slice(2).toLowerCase() : hostRaw.toLowerCase();
  if (!hostAny && !host) return null;

  return { schemes, host, hostWildcard, hostAny, pathRegex: globToRegex(pathRaw) };
}

function matchByParts(u: URL, mp: MatchParts): boolean {
  const scheme = u.protocol.replace(':', '').toLowerCase();
  if (!mp.schemes.includes(scheme)) return false;

  if (!mp.hostAny) {
    const host = u.hostname.toLowerCase();
    if (mp.hostWildcard) {
      if (host !== mp.host && !host.endsWith('.' + mp.host)) return false;
    } else if (host !== mp.host) {
      return false;
    }
  }

  return mp.pathRegex.test(u.pathname + u.search);
}

export function matchesPattern(url: string, pattern: string): boolean {
  try {
    if (pattern === '<all_urls>' || pattern === '*://*/*' || pattern === 'http*://*/*') {
      return true;
    }

    if (pattern.startsWith('/') && pattern.endsWith('/') && pattern.length > 2) {
      const regex = new RegExp(pattern.slice(1, -1));
      return regex.test(url);
    }

    let u: URL;
    try {
      u = new URL(url);
    } catch {
      return false;
    }

    const mp = parseMatchPattern(pattern);
    if (mp) {
      return matchByParts(u, mp);
    }

    // Tampermonkey-style @include glob that is not a structured match pattern
    // (e.g. `*example.com*`) — match against the full URL.
    return globToRegex(pattern).test(url);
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
