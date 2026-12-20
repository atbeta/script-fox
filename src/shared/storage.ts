import type { StoredScript } from './types';

const STORAGE_KEY = 'scripts';

export async function loadAllScripts(): Promise<StoredScript[]> {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    return result[STORAGE_KEY] || [];
  } catch (e) {
    console.error('[ScriptFox] Failed to load scripts:', e);
    return [];
  }
}

export async function saveScript(script: StoredScript): Promise<void> {
  try {
    const scripts = await loadAllScripts();
    const index = scripts.findIndex((s) => s.id === script.id);
    if (index >= 0) {
      scripts[index] = script;
    } else {
      scripts.push(script);
    }
    await chrome.storage.local.set({ [STORAGE_KEY]: scripts });
  } catch (e) {
    console.error('[ScriptFox] Failed to save script:', e);
    throw e;
  }
}

export async function deleteScriptFromStorage(scriptId: string): Promise<void> {
  try {
    const scripts = await loadAllScripts();
    await chrome.storage.local.set({
      [STORAGE_KEY]: scripts.filter((s) => s.id !== scriptId),
    });
  } catch (e) {
    console.error('[ScriptFox] Failed to delete script:', e);
    throw e;
  }
}

export async function getScriptById(scriptId: string): Promise<StoredScript | undefined> {
  try {
    const scripts = await loadAllScripts();
    return scripts.find((s) => s.id === scriptId);
  } catch (e) {
    console.error('[ScriptFox] Failed to get script by id:', e);
    return undefined;
  }
}

export async function getGMValues(
  scriptId: string
): Promise<Record<string, unknown>> {
  try {
    const key = `gm:${scriptId}`;
    const result = await chrome.storage.local.get(key);
    return result[key] || {};
  } catch (e) {
    console.error('[ScriptFox] Failed to get GM values:', e);
    return {};
  }
}

export async function setGMValue(
  scriptId: string,
  valueKey: string,
  value: unknown
): Promise<void> {
  try {
    const key = `gm:${scriptId}`;
    const values = await getGMValues(scriptId);
    values[valueKey] = value;
    await chrome.storage.local.set({ [key]: values });
  } catch (e) {
    console.error('[ScriptFox] Failed to set GM value:', e);
    throw e;
  }
}

export async function deleteGMValue(
  scriptId: string,
  valueKey: string
): Promise<void> {
  try {
    const key = `gm:${scriptId}`;
    const values = await getGMValues(scriptId);
    delete values[valueKey];
    await chrome.storage.local.set({ [key]: values });
  } catch (e) {
    console.error('[ScriptFox] Failed to delete GM value:', e);
    throw e;
  }
}

export async function listGMKeys(scriptId: string): Promise<string[]> {
  try {
    const values = await getGMValues(scriptId);
    return Object.keys(values);
  } catch (e) {
    console.error('[ScriptFox] Failed to list GM keys:', e);
    return [];
  }
}

const SCHEMA_PREFIX = 'gme:schema:';

export async function saveSettingsSchema(
  scriptId: string,
  schema: import('./types').GMESettingsSchema
): Promise<void> {
  try {
    await chrome.storage.local.set({ [SCHEMA_PREFIX + scriptId]: schema });
  } catch (e) {
    console.error('[ScriptFox] Failed to save settings schema:', e);
  }
}

export async function getSettingsSchema(
  scriptId: string
): Promise<import('./types').GMESettingsSchema | null> {
  try {
    const key = SCHEMA_PREFIX + scriptId;
    const result = await chrome.storage.local.get(key);
    return result[key] || null;
  } catch {
    return null;
  }
}

export async function deleteSettingsSchema(scriptId: string): Promise<void> {
  try {
    await chrome.storage.local.remove(SCHEMA_PREFIX + scriptId);
  } catch {
    // best effort
  }
}
