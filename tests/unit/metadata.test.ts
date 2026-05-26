import { describe, it, expect } from 'vitest';
import { parseMetadata, parseMetadataDetailed } from '../../src/runtime/metadata';
import {
  simpleScript,
  multiMatchScript,
  missingBlock,
  minimalScript,
  malformedRunAt,
  unknownFields,
  scriptWithIncludeExclude,
  emptyBlock,
  complexRealScript,
} from './fixtures/metadata-samples';

describe('parseMetadata', () => {
  it('parses a simple script with basic fields', () => {
    const meta = parseMetadata(simpleScript);
    expect(meta.name).toBe('Simple Test Script');
    expect(meta.namespace).toBe('https://example.com/');
    expect(meta.version).toBe('1.2.3');
    expect(meta.description).toBe('A simple test userscript');
    expect(meta.match).toEqual(['https://example.com/*']);
    expect(meta.grant).toEqual(['none']);
    expect(meta.runAt).toBe('document-idle');
  });

  it('parses multiple @match @grant @connect entries as arrays', () => {
    const meta = parseMetadata(multiMatchScript);
    expect(meta.match).toEqual([
      'https://site-a.com/*',
      'https://site-b.com/*',
      'https://site-c.com/*',
    ]);
    expect(meta.grant).toEqual([
      'GM_getValue',
      'GM_setValue',
      'GM_xmlhttpRequest',
    ]);
    expect(meta.connect).toEqual([
      'api.example.com',
      'cdn.example.com',
    ]);
  });

  it('parses @resource entries', () => {
    const meta = parseMetadata(multiMatchScript);
    expect(meta.resource).toEqual({
      myCSS: 'https://example.com/style.css',
      myJSON: 'https://example.com/data.json',
    });
  });

  it('parses @run-at correctly', () => {
    const meta = parseMetadata(multiMatchScript);
    expect(meta.runAt).toBe('document-start');
  });

  it('parses @require entries', () => {
    const meta = parseMetadata(multiMatchScript);
    expect(meta.require).toContain('https://code.jquery.com/jquery-3.6.0.min.js');
  });

  it('parses @noframes flag', () => {
    const meta = parseMetadata(multiMatchScript);
    expect(meta.noframes).toBe(true);
  });

  it('returns default values for missing metadata block', () => {
    const meta = parseMetadata(missingBlock);
    expect(meta.name).toBe('');
    expect(meta.match).toEqual([]);
    expect(meta.grant).toEqual([]);
  });

  it('handles minimal valid script', () => {
    const meta = parseMetadata(minimalScript);
    expect(meta.name).toBe('Minimal');
    expect(meta.match).toEqual(['*://*/*']);
    expect(meta.version).toBeUndefined();
  });

  it('returns warnings for malformed @run-at', () => {
    const result = parseMetadataDetailed(malformedRunAt);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings.some((w) => w.message.includes('run-at'))).toBe(true);
    expect(result.meta.runAt).toBe('document-idle');
  });

  it('preserves unknown fields in raw', () => {
    const meta = parseMetadata(unknownFields);
    expect(meta.raw['license']).toBe('MIT');
    expect(meta.raw['supportURL']).toBe('https://github.com/example/issues');
    expect(meta.raw['antifeature']).toEqual([
      'ads Some ad features',
      'tracking User tracking',
    ]);
  });

  it('parses @include and @exclude rules', () => {
    const meta = parseMetadata(scriptWithIncludeExclude);
    expect(meta.include).toEqual([
      'https://example.com/*',
      'https://example.org/*',
    ]);
    expect(meta.exclude).toEqual([
      'https://example.com/admin/*',
      'https://example.com/private/*',
    ]);
  });

  it('handles empty metadata block gracefully', () => {
    const result = parseMetadataDetailed(emptyBlock);
    expect(result.hasBlock).toBe(true);
    expect(result.warnings.some((w) => w.message.includes('Missing @name'))).toBe(true);
  });

  it('parses a complex real-world script', () => {
    const meta = parseMetadata(complexRealScript);
    expect(meta.name).toBe('YouTube Ad Blocker');
    expect(meta.namespace).toBe('Violentmonkey Scripts');
    expect(meta.version).toBe('2.4.1');
    expect(meta.description).toBe('Block ads on YouTube');
    expect(meta.match).toContain('https://www.youtube.com/*');
    expect(meta.match).toContain('https://m.youtube.com/*');
    expect(meta.grant).toContain('GM_getValue');
    expect(meta.grant).toContain('GM_addStyle');
    expect(meta.grant).toContain('GM_xmlhttpRequest');
    expect(meta.connect).toContain('youtube.com');
    expect(meta.connect).toContain('googlevideo.com');
    expect(meta.runAt).toBe('document-start');
    expect(meta.require).toContain('https://cdn.jsdelivr.net/npm/mutation-summary@1.0.0/src/mutation-summary.js');
    expect(meta.icon).toBe('https://example.com/icon.png');
    expect(meta.updateURL).toBe('https://example.com/updates/youtube-adblock.user.js');
    expect(meta.downloadURL).toBe('https://example.com/scripts/youtube-adblock.user.js');
    expect(meta.homepageURL).toBe('https://example.com/youtube-adblock');
    expect(meta.raw['antifeature']).toEqual(['ads Script blocks advertisements on pages']);
    expect(meta.raw['license']).toBe('GPL-3.0');
  });

  it('warns when @name is missing', () => {
    const result = parseMetadataDetailed(emptyBlock);
    expect(
      result.warnings.some((w) => w.message.includes('@name'))
    ).toBe(true);
  });

  it('warns when no @match or @include is specified', () => {
    const result = parseMetadataDetailed(emptyBlock);
    expect(
      result.warnings.some((w) => w.message.includes('@match'))
    ).toBe(true);
  });
});
