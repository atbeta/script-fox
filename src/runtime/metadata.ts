import type { ScriptMeta } from '../shared/types';

export interface ParseWarning {
  line: number;
  message: string;
}

export interface ParseResult {
  meta: ScriptMeta;
  warnings: ParseWarning[];
  hasBlock: boolean;
}

const META_KEY_MAP: Record<string, keyof ScriptMeta | null> = {
  name: 'name',
  namespace: 'namespace',
  version: 'version',
  description: 'description',
  match: 'match',
  include: 'include',
  exclude: 'exclude',
  grant: 'grant',
  connect: 'connect',
  'run-at': 'runAt',
  require: 'require',
  resource: 'resource',
  icon: 'icon',
  updateURL: 'updateURL',
  downloadURL: 'downloadURL',
  homepageURL: 'homepageURL',
  noframes: 'noframes',
  antifeature: null,
  license: null,
  supportURL: null,
  contributor: null,
  copyright: null,
  'inject-into': null,
};

const MULTI_VALUE_KEYS = new Set<string>([
  'match',
  'include',
  'exclude',
  'grant',
  'connect',
  'require',
  'resource',
  'antifeature',
]);

const VALID_RUN_AT = new Set(['document-start', 'document-end', 'document-idle', 'document-body']);

function createEmptyMeta(): ScriptMeta {
  return {
    name: '',
    match: [],
    include: [],
    exclude: [],
    grant: [],
    connect: [],
    runAt: 'document-idle',
    require: [],
    resource: {},
    raw: {},
  };
}

export function parseMetadata(code: string): ScriptMeta {
  return parseMetadataDetailed(code).meta;
}

export function parseMetadataDetailed(code: string): ParseResult {
  const warnings: ParseWarning[] = [];
  const meta: ScriptMeta = createEmptyMeta();

  const block = extractMetadataBlock(code);
  if (block === null) {
    warnings.push({ line: 0, message: 'No metadata block found. Script may lack // ==UserScript== header.' });
    validateFinal(meta, warnings);
    return { meta, warnings, hasBlock: false };
  }

  if (block.trim() === '') {
    warnings.push({ line: 0, message: 'Empty metadata block found.' });
    validateFinal(meta, warnings);
    return { meta, warnings, hasBlock: true };
  }

  const lines = block.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const parsed = parseLine(lines[i]);
    if (!parsed) continue;

    const mappedKey = META_KEY_MAP[parsed.key];
    const value = parsed.value;

    if (mappedKey === undefined) {
      meta.raw[parsed.key] = isMultiValue(parsed.key)
        ? [...(meta.raw[parsed.key] as string[] || []), value]
        : value;
      continue;
    }

    if (mappedKey === null) {
      meta.raw[parsed.key] = isMultiValue(parsed.key)
        ? [...(meta.raw[parsed.key] as string[] || []), value]
        : value;
      continue;
    }

    if (mappedKey === 'runAt') {
      const normalized = value.toLowerCase().replace(/_/g, '-');
      if (VALID_RUN_AT.has(normalized)) {
        meta.runAt = normalized as ScriptMeta['runAt'];
      } else {
        warnings.push({ line: i + 1, message: `Unknown run-at value: "${value}". Using default "document-idle".` });
      }
      continue;
    }

    if (mappedKey === 'resource') {
      const m = value.match(/^(\S+)\s+(.+)/);
      if (m) {
        meta.resource[m[1]] = m[2];
      } else {
        warnings.push({ line: i + 1, message: `Invalid @resource format: "${value}". Expected "name URL".` });
      }
      continue;
    }

    if (mappedKey === 'noframes') {
      meta.noframes = true;
      continue;
    }

    if (isMultiValue(parsed.key)) {
      const arr = meta[mappedKey] as string[];
      if (arr) arr.push(value);
    } else {
      (meta as any)[mappedKey] = value;
    }
  }

  validateFinal(meta, warnings);

  return { meta, warnings, hasBlock: true };
}

function validateFinal(meta: ScriptMeta, warnings: ParseWarning[]): void {
  if (!meta.name) {
    warnings.push({ line: 0, message: 'Missing @name in metadata. Script will be named "Untitled Script".' });
  }
  if (meta.match.length === 0 && meta.include.length === 0) {
    warnings.push({ line: 0, message: 'No @match or @include rules. Script will not run on any page.' });
  }
}

function isMultiValue(key: string): boolean {
  return MULTI_VALUE_KEYS.has(key);
}

function extractMetadataBlock(code: string): string | null {
  const match = code.match(/\/\/\s*==UserScript==\n?([\s\S]*?)\/\/\s*==\/UserScript==/i);
  return match ? match[1] : null;
}

interface ParsedLine {
  key: string;
  value: string;
}

function parseLine(line: string): ParsedLine | null {
  const trimmed = line.trim();
  if (!trimmed || !trimmed.startsWith('//')) return null;

  const content = trimmed.replace(/^\/\/\s*/, '');
  if (!content) return null;

  const match = content.match(/^@(\S+)\s+(.+)/);
  if (!match) {
    const singleMatch = content.match(/^@(\S+)\s*$/);
    if (singleMatch) {
      return { key: singleMatch[1], value: 'true' };
    }
    return null;
  }

  return { key: match[1], value: match[2].trim() };
}
