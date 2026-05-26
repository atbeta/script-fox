import { describe, it, expect, beforeEach, vi } from 'vitest';

const mockStorage: Record<string, unknown> = {};

beforeEach(() => {
  Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
});

vi.stubGlobal('chrome', {
  storage: {
    local: {
      get: vi.fn((keys: string | string[] | Record<string, unknown>) => {
        if (typeof keys === 'string') {
          return Promise.resolve({ [keys]: mockStorage[keys] });
        }
        if (Array.isArray(keys)) {
          const result: Record<string, unknown> = {};
          for (const k of keys) result[k] = mockStorage[k];
          return Promise.resolve(result);
        }
        const result: Record<string, unknown> = {};
        for (const k of Object.keys(keys)) {
          result[k] = mockStorage[k] ?? keys[k];
        }
        return Promise.resolve(result);
      }),
      set: vi.fn((items: Record<string, unknown>) => {
        for (const [k, v] of Object.entries(items)) {
          mockStorage[k] = v;
        }
        return Promise.resolve();
      }),
      remove: vi.fn((keys: string | string[]) => {
        if (typeof keys === 'string') {
          delete mockStorage[keys];
        } else {
          for (const k of keys) delete mockStorage[k];
        }
        return Promise.resolve();
      }),
    },
  },
  runtime: {
    onMessage: { addListener: vi.fn(), removeListener: vi.fn() },
    sendMessage: vi.fn(),
    lastError: undefined,
  },
} as any);

import {
  loadAllScripts,
  saveScript,
  deleteScriptFromStorage,
  getGMValues,
  setGMValue,
  deleteGMValue,
  listGMKeys,
} from '../../src/shared/storage';
import type { StoredScript } from '../../src/shared/types';

function makeScript(overrides: Partial<StoredScript> = {}): StoredScript {
  return {
    id: 'test-id-1',
    name: 'Test Script',
    code: '// ==UserScript==\n// @name Test\n// @match *://*/*\n// ==/UserScript==',
    meta: {
      name: 'Test Script',
      match: ['*://*/*'],
      include: [],
      exclude: [],
      grant: ['none'],
      connect: [],
      runAt: 'document-idle',
      require: [],
      resource: {},
      raw: {},
    },
    enabled: true,
    installedAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  };
}

describe('storage (chrome.storage.local)', () => {
  describe('saveScript', () => {
    it('saves a new script', async () => {
      const script = makeScript();
      await saveScript(script);
      const loaded = await loadAllScripts();
      expect(loaded).toHaveLength(1);
      expect(loaded[0].id).toBe('test-id-1');
      expect(loaded[0].name).toBe('Test Script');
    });

    it('updates an existing script (same id)', async () => {
      await saveScript(makeScript({ id: 'same-id', name: 'Original' }));
      await saveScript(makeScript({ id: 'same-id', name: 'Updated' }));
      const loaded = await loadAllScripts();
      expect(loaded).toHaveLength(1);
      expect(loaded[0].name).toBe('Updated');
    });

    it('saves multiple scripts', async () => {
      await saveScript(makeScript({ id: 'id-1', name: 'Script 1' }));
      await saveScript(makeScript({ id: 'id-2', name: 'Script 2' }));
      await saveScript(makeScript({ id: 'id-3', name: 'Script 3' }));
      const loaded = await loadAllScripts();
      expect(loaded).toHaveLength(3);
    });
  });

  describe('deleteScriptFromStorage', () => {
    it('removes a script', async () => {
      await saveScript(makeScript({ id: 'to-delete' }));
      await deleteScriptFromStorage('to-delete');
      const loaded = await loadAllScripts();
      expect(loaded).toHaveLength(0);
    });

    it('does nothing for non-existent id', async () => {
      await saveScript(makeScript({ id: 'real' }));
      await deleteScriptFromStorage('non-existent');
      const loaded = await loadAllScripts();
      expect(loaded).toHaveLength(1);
    });
  });

  describe('GM value storage', () => {
    const SCRIPT_ID = 'script-1';

    it('stores and retrieves values per script namespace', async () => {
      await setGMValue(SCRIPT_ID, 'theme', 'dark');
      await setGMValue(SCRIPT_ID, 'count', 42);

      const vals = await getGMValues(SCRIPT_ID);
      expect(vals).toEqual({ theme: 'dark', count: 42 });
    });

    it('isolates values between scripts', async () => {
      await setGMValue('script-a', 'key', 'value-a');
      await setGMValue('script-b', 'key', 'value-b');

      const valsA = await getGMValues('script-a');
      const valsB = await getGMValues('script-b');
      expect(valsA).toEqual({ key: 'value-a' });
      expect(valsB).toEqual({ key: 'value-b' });
    });

    it('deletes a value', async () => {
      await setGMValue(SCRIPT_ID, 'temp', 'remove-me');
      await deleteGMValue(SCRIPT_ID, 'temp');
      const vals = await getGMValues(SCRIPT_ID);
      expect(vals).not.toHaveProperty('temp');
    });

    it('lists keys', async () => {
      await setGMValue(SCRIPT_ID, 'a', 1);
      await setGMValue(SCRIPT_ID, 'b', 2);
      await setGMValue(SCRIPT_ID, 'c', 3);
      const keys = await listGMKeys(SCRIPT_ID);
      expect(keys.sort()).toEqual(['a', 'b', 'c']);
    });

    it('returns empty list for uninitialized script', async () => {
      const keys = await listGMKeys('never-used');
      expect(keys).toEqual([]);
    });

    it('returns empty object for uninitialized script values', async () => {
      const vals = await getGMValues('never-used');
      expect(vals).toEqual({});
    });

    it('handles complex JSON values', async () => {
      const complex = { nested: { deeply: [1, 2, { arr: true }] }, str: 'hello' };
      await setGMValue(SCRIPT_ID, 'complex', complex);
      const vals = await getGMValues(SCRIPT_ID);
      expect(vals.complex).toEqual(complex);
    });
  });
});
