import { getAlarmsApi } from '../shared/browser-api';

const RC_CHECK_ALARM = 'rc-health-check';
const CHECK_INTERVAL_MINUTES = 0.25; // every 15 seconds

export type RCStatus = 'connected' | 'disconnected' | 'checking';

let currentStatus: RCStatus = 'disconnected';
let currentPort: number = 8080;
let statusListeners: Array<(status: RCStatus) => void> = [];

export function getRCStatus(): RCStatus {
  return currentStatus;
}

export function onRCStatusChange(fn: (status: RCStatus) => void): () => void {
  statusListeners.push(fn);
  return () => { statusListeners = statusListeners.filter(l => l !== fn); };
}

function notifyListeners(status: RCStatus) {
  currentStatus = status;
  for (const fn of statusListeners) fn(status);
}

async function checkRelayCoreHealth(): Promise<boolean> {
  try {
    const resp = await fetch(`http://127.0.0.1:${currentPort}/health`, {
      signal: AbortSignal.timeout(2000),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

async function enableProxy() {
  const config = {
    mode: 'fixed_servers' as chrome.proxy.ProxyMode,
    rules: {
      singleProxy: {
        scheme: 'http' as const,
        host: '127.0.0.1',
        port: currentPort,
      },
      bypassList: ['<local>'],
    },
  };
  try {
    await chrome.proxy.settings.set({
      value: config,
      scope: 'regular',
    });
  } catch (e) {
    console.error('[ScriptFox] Failed to set proxy:', e);
  }
}

async function disableProxy() {
  try {
    await chrome.proxy.settings.clear({ scope: 'regular' });
  } catch {
    // May fail if no proxy was set — that's fine
  }
}

export async function setRCPort(port: number) {
  currentPort = port;
  try {
    await chrome.storage.local.set({ sf_rc_port: port });
  } catch {}
  // Restart the health check
  runHealthCheck();
}

export async function setupRelayCoreIntegration() {
  try {
    const stored = (await chrome.storage.local.get('sf_rc_port')).sf_rc_port;
    if (typeof stored === 'number') currentPort = stored;
  } catch {}

  const alarms = getAlarmsApi();
  alarms.create(RC_CHECK_ALARM, { periodInMinutes: CHECK_INTERVAL_MINUTES });
  alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === RC_CHECK_ALARM) runHealthCheck();
  });

  runHealthCheck();
}

async function runHealthCheck() {
  notifyListeners('checking');

  const healthy = await checkRelayCoreHealth();

  if (healthy && currentStatus !== 'connected') {
    console.log(`[ScriptFox] RelayCore detected on port ${currentPort}`);
    await enableProxy();
    notifyListeners('connected');
  } else if (!healthy && currentStatus === 'connected') {
    console.log('[ScriptFox] RelayCore disconnected');
    await disableProxy();
    notifyListeners('disconnected');
  } else if (healthy && currentStatus === 'connected') {
    // Still connected, no change needed — but notify to keep UI fresh
    notifyListeners('connected');
  } else {
    notifyListeners('disconnected');
  }
}
