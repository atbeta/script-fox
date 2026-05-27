import type { StoredScript } from '../shared/types';
import { loadAllScripts, saveScript, deleteScriptFromStorage } from '../shared/storage';
import { parseMetadata } from '../runtime/metadata';
import { generateId } from '../shared/id';

export interface ExportData {
  version: 1;
  exportedAt: number;
  scripts: StoredScript[];
}

export async function exportScripts(): Promise<ExportData> {
  const scripts = await loadAllScripts();
  return {
    version: 1,
    exportedAt: Date.now(),
    scripts,
  };
}

export async function exportScriptsAsJSON(): Promise<string> {
  const data = await exportScripts();
  return JSON.stringify(data, null, 2);
}

export async function importScriptsFromJSON(
  json: string,
  strategy: 'merge' | 'replace' = 'merge'
): Promise<{ imported: number; skipped: number }> {
  let data: ExportData;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('Invalid JSON format');
  }

  if (!data.scripts || !Array.isArray(data.scripts)) {
    throw new Error('Invalid export format: missing scripts array');
  }

  if (strategy === 'replace') {
    const existing = await loadAllScripts();
    for (const script of existing) {
      await deleteScriptFromStorage(script.id);
    }
  }

  let imported = 0;
  let skipped = 0;

  for (const script of data.scripts) {
    if (!script.code || !script.meta) {
      skipped++;
      continue;
    }

    const existing = await loadAllScripts();
    const duplicate = existing.find(
      (s) => s.name === script.name && s.meta.namespace === script.meta.namespace
    );

    const toSave: StoredScript = {
      ...script,
      id: duplicate ? duplicate.id : generateId(),
      installedAt: script.installedAt || Date.now(),
      updatedAt: Date.now(),
    };

    if (!toSave.meta.match || !Array.isArray(toSave.meta.match)) {
      toSave.meta = parseMetadata(toSave.code);
    }

    await saveScript(toSave);
    imported++;
  }

  return { imported, skipped };
}

export async function importFromUserJS(code: string): Promise<{ name: string }> {
  const meta = parseMetadata(code);
  const id = generateId();
  const script: StoredScript = {
    id,
    name: meta.name || 'Imported Script',
    namespace: meta.namespace,
    version: meta.version,
    description: meta.description,
    code,
    meta,
    enabled: true,
    installedAt: Date.now(),
    updatedAt: Date.now(),
  };
  await saveScript(script);
  return { name: script.name };
}
