import { loadAllScripts } from '../shared/storage';
import { registerScript } from './registry';
import { parseMetadata } from '../runtime/metadata';
import { getAlarmsApi } from '../shared/browser-api';

const ALARM_NAME = 'scriptfox-update-check';
const CHECK_INTERVAL = 60;

export async function setupUpdateChecker(): Promise<void> {
  const alarms = getAlarmsApi();
  alarms.create(ALARM_NAME, { periodInMinutes: CHECK_INTERVAL });
  alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === ALARM_NAME) {
      checkAllUpdates();
    }
  });
  checkAllUpdates();
}

async function checkAllUpdates(): Promise<void> {
  console.log('[ScriptFox] Checking for script updates...');
  const scripts = await loadAllScripts();

  for (const script of scripts) {
    const updateUrl = script.meta.updateURL || script.meta.downloadURL || script.updateUrl;
    if (!updateUrl) continue;

    try {
      await checkUpdate(script, updateUrl);
    } catch (e) {
      console.error(`[ScriptFox] Update check failed for "${script.name}":`, e);
    }
  }
}

async function checkUpdate(script: { id: string; name: string; version?: string; code: string }, updateUrl: string): Promise<void> {
  const currentVersion = script.version || '0';

  const resp = await fetch(updateUrl, { cache: 'no-store' });
  if (!resp.ok) return;

  const newCode = await resp.text();
  const newMeta = parseMetadata(newCode);
  const newVersion = newMeta.version || '0';

  if (!newMeta.version) return;

  if (compareVersions(newVersion, currentVersion) <= 0) {
    return;
  }

  console.log(`[ScriptFox] Updating "${script.name}": ${currentVersion} → ${newVersion}`);
  await registerScript(newCode);
}

function compareVersions(a: string, b: string): number {
  const partsA = a.split('.').map(Number);
  const partsB = b.split('.').map(Number);
  const len = Math.max(partsA.length, partsB.length);

  for (let i = 0; i < len; i++) {
    const numA = partsA[i] || 0;
    const numB = partsB[i] || 0;
    if (numA > numB) return 1;
    if (numA < numB) return -1;
  }

  return 0;
}
