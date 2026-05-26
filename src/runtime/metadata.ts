import type { ScriptMeta } from '../shared/types';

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
  license: null,
  supportURL: null,
  contributor: null,
  copyright: null,
};

const MULTI_VALUE_KEYS = new Set<string>([
  'match',
  'include',
  'exclude',
  'grant',
  'connect',
  'require',
  'resource',
]);

export function parseMetadata(code: string): ScriptMeta {
  const block = extractMetadataBlock(code);

  const meta: ScriptMeta = {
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

  if (!block) return meta;

  const lines = block.split('\n');
  for (const line of lines) {
    const parsed = parseLine(line);
    if (!parsed) continue;

    const mappedKey = META_KEY_MAP[parsed.key];
    const value = parsed.value;

    if (mappedKey === null) {
      if (block.includes(parsed.key)) {
        if (MULTI_VALUE_KEYS.has(parsed.key)) {
          meta.raw[parsed.key] = meta.raw[parsed.key]
            ? [...(meta.raw[parsed.key] as string[]), value]
            : [value];
        } else {
          meta.raw[parsed.key] = value;
        }
      }
      continue;
    }

    if (!mappedKey) continue;

    if (mappedKey === 'resource') {
      const m = value.match(/^(\S+)\s+(.+)/);
      if (m) {
        meta.resource[m[1]] = m[2];
      }
    } else if (mappedKey === 'noframes') {
      meta.noframes = true;
    } else if (MULTI_VALUE_KEYS.has(parsed.key)) {
      const arr = meta[mappedKey] as string[];
      if (arr) {
        arr.push(value);
      }
    } else {
      (meta as any)[mappedKey] = value;
    }
  }

  return meta;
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
