import { describe, it, expect } from 'vitest';
import { matchScripts } from '../../src/runtime/matcher';
import type { StoredScript } from '../../src/shared/types';

function makeScript(
  overrides: { id?: string; match?: string[]; include?: string[]; exclude?: string[]; enabled?: boolean } = {}
): StoredScript {
  return {
    id: overrides.id || 'test',
    name: 'Test',
    code: 'void 0;',
    meta: {
      name: 'Test',
      match: overrides.match || [],
      include: overrides.include || [],
      exclude: overrides.exclude || [],
      grant: [],
      connect: [],
      runAt: 'document-idle',
      require: [],
      resource: {},
      raw: {},
    },
    enabled: overrides.enabled !== undefined ? overrides.enabled : true,
    installedAt: 0,
    updatedAt: 0,
  };
}

describe('matchScripts', () => {
  describe('@match patterns', () => {
    it('matches exact domain', () => {
      const scripts = [makeScript({ match: ['https://example.com/*'] })];
      expect(matchScripts('https://example.com/page', scripts)).toHaveLength(1);
      expect(matchScripts('https://other.com/page', scripts)).toHaveLength(0);
    });

    it('matches wildcard subdomain (chrome semantics: bare domain included)', () => {
      const scripts = [makeScript({ match: ['*://*.example.com/*'] })];
      expect(matchScripts('https://sub.example.com/page', scripts)).toHaveLength(1);
      expect(matchScripts('https://example.com/page', scripts)).toHaveLength(1);
      expect(matchScripts('https://notexample.com/page', scripts)).toHaveLength(0);
    });

    it('matches <all_urls>', () => {
      const scripts = [makeScript({ match: ['<all_urls>'] })];
      expect(matchScripts('https://any.com/page', scripts)).toHaveLength(1);
      expect(matchScripts('http://other.net/path', scripts)).toHaveLength(1);
    });

    it('matches *://*/*', () => {
      const scripts = [makeScript({ match: ['*://*/*'] })];
      expect(matchScripts('https://anything.com', scripts)).toHaveLength(1);
      expect(matchScripts('http://whatever.org', scripts)).toHaveLength(1);
    });

    it('matches multiple rules (any match = true)', () => {
      const scripts = [
        makeScript({ match: ['https://site-a.com/*', 'https://site-b.com/*'] }),
      ];
      expect(matchScripts('https://site-a.com/page', scripts)).toHaveLength(1);
      expect(matchScripts('https://site-b.com/page', scripts)).toHaveLength(1);
      expect(matchScripts('https://site-c.com/page', scripts)).toHaveLength(0);
    });
  });

  describe('@include patterns', () => {
    it('matches by include when no @match exists', () => {
      const scripts = [makeScript({ include: ['https://included.com/*'] })];
      expect(matchScripts('https://included.com/page', scripts)).toHaveLength(1);
      expect(matchScripts('https://other.com/page', scripts)).toHaveLength(0);
    });

    it('matches include with wildcard glob', () => {
      const scripts = [makeScript({ include: ['*://*.example.com/*'] })];
      expect(matchScripts('https://sub.example.com/page', scripts)).toHaveLength(1);
    });
  });

  describe('@exclude patterns', () => {
    it('excludes a matched URL', () => {
      const scripts = [
        makeScript({
          match: ['https://example.com/*'],
          exclude: ['https://example.com/admin/*'],
        }),
      ];
      expect(matchScripts('https://example.com/page', scripts)).toHaveLength(1);
      expect(matchScripts('https://example.com/admin/dashboard', scripts)).toHaveLength(0);
    });

    it('exclude takes priority over include', () => {
      const scripts = [
        makeScript({
          include: ['https://example.com/*'],
          exclude: ['https://example.com/*'],
        }),
      ];
      expect(matchScripts('https://example.com/page', scripts)).toHaveLength(0);
    });
  });

  describe('regex patterns', () => {
    it('matches regex patterns from @include', () => {
      const scripts = [
        makeScript({ include: ['/^https:\\/\\/(www\\.)?example\\.(com|org)\\//'] }),
      ];
      expect(matchScripts('https://example.com/page', scripts)).toHaveLength(1);
      expect(matchScripts('https://example.org/page', scripts)).toHaveLength(1);
      expect(matchScripts('https://example.net/page', scripts)).toHaveLength(0);
    });
  });

  describe('userExcludes (per-site pause)', () => {
    it('excludes URLs matching userExcludes even when meta matches', () => {
      const script = makeScript({ match: ['*://*/*'] });
      script.userExcludes = ['*://*.example.com/*'];
      expect(matchScripts('https://example.com/page', [script])).toHaveLength(0);
      expect(matchScripts('https://other.com/page', [script])).toHaveLength(1);
    });

    it('scripts without userExcludes are unaffected', () => {
      const script = makeScript({ match: ['*://*/*'] });
      expect(matchScripts('https://example.com/page', [script])).toHaveLength(1);
    });

    it('exact-host userExclude does not affect other hosts', () => {
      const script = makeScript({ match: ['*://*/*'] });
      script.userExcludes = ['*://example.com/*'];
      expect(matchScripts('https://example.com/page', [script])).toHaveLength(0);
      expect(matchScripts('https://sub.example.com/page', [script])).toHaveLength(1);
    });
  });

  describe('disabled scripts', () => {
    it('matches disabled scripts by pattern (filtering is caller responsibility)', () => {
      const scripts = [
        makeScript({ match: ['https://example.com/*'], enabled: false }),
      ];
      expect(matchScripts('https://example.com/page', scripts)).toHaveLength(1);
    });
  });

  describe('multiple scripts', () => {
    it('returns all scripts with matching patterns', () => {
      const scripts = [
        makeScript({ id: 'a', match: ['https://example.com/*'] }),
        makeScript({ id: 'b', match: ['https://example.com/*'] }),
        makeScript({ id: 'c', match: ['https://other.com/*'] }),
      ];
      const matched = matchScripts('https://example.com/page', scripts);
      expect(matched).toHaveLength(2);
      expect(matched.map((s) => s.id)).toEqual(['a', 'b']);
    });
  });

  describe('edge cases', () => {
    it('returns empty for URL with no matches', () => {
      expect(matchScripts('https://no-match.com', [makeScript()])).toHaveLength(0);
    });

    it('returns empty for empty scripts list', () => {
      expect(matchScripts('https://example.com', [])).toHaveLength(0);
    });

    it('handles URLs with query params and hashes', () => {
      const scripts = [makeScript({ match: ['https://example.com/*'] })];
      expect(matchScripts('https://example.com/page?q=1#section', scripts)).toHaveLength(1);
    });

    it('ignores non-default ports when matching host patterns', () => {
      const scripts = [makeScript({ match: ['http://127.0.0.1/*'] })];
      expect(matchScripts('http://127.0.0.1:8080/page', scripts)).toHaveLength(1);
      expect(matchScripts('http://127.0.0.1/page', scripts)).toHaveLength(1);
    });

    it('respects scheme in structured match patterns', () => {
      const scripts = [makeScript({ match: ['http://example.com/*'] })];
      expect(matchScripts('http://example.com/page', scripts)).toHaveLength(1);
      expect(matchScripts('https://example.com/page', scripts)).toHaveLength(0);
    });

    it('star scheme matches both http and https but not other schemes', () => {
      const scripts = [makeScript({ match: ['*://example.com/*'] })];
      expect(matchScripts('http://example.com/page', scripts)).toHaveLength(1);
      expect(matchScripts('https://example.com/page', scripts)).toHaveLength(1);
      expect(matchScripts('ftp://example.com/page', scripts)).toHaveLength(0);
    });

    it('matches legacy http* scheme as http+https', () => {
      const scripts = [makeScript({ match: ['http*://example.com/*'] })];
      expect(matchScripts('http://example.com/page', scripts)).toHaveLength(1);
      expect(matchScripts('https://example.com/page', scripts)).toHaveLength(1);
    });

    it('path glob covers query string', () => {
      const scripts = [makeScript({ match: ['https://example.com/search*'] })];
      expect(matchScripts('https://example.com/search?q=abc', scripts)).toHaveLength(1);
      expect(matchScripts('https://example.com/other?q=abc', scripts)).toHaveLength(0);
    });

    it('falls back to full-url glob for non-structured @include', () => {
      const scripts = [makeScript({ include: ['*example.com*'] })];
      expect(matchScripts('https://www.example.com/page', scripts)).toHaveLength(1);
      expect(matchScripts('https://other.net/page', scripts)).toHaveLength(0);
    });
  });
});
