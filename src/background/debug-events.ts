export interface ScriptRunEvent {
  id: string;
  scriptId: string;
  scriptName: string;
  tabId?: number;
  url: string;
  type: 'inject' | 'error' | 'gm:xhr' | 'gm:storage' | 'menu';
  level: 'info' | 'warn' | 'error';
  message: string;
  detail?: unknown;
  createdAt: number;
}

const MAX_EVENTS = 200;
const events: ScriptRunEvent[] = [];

export function addDebugEvent(
  scriptId: string,
  scriptName: string,
  type: ScriptRunEvent['type'],
  level: ScriptRunEvent['level'],
  message: string,
  detail?: unknown,
  tabId?: number,
  url?: string,
) {
  const event: ScriptRunEvent = {
    id: crypto.randomUUID(),
    scriptId,
    scriptName,
    tabId,
    url: url || '',
    type,
    level,
    message,
    detail,
    createdAt: Date.now(),
  };

  events.push(event);

  if (events.length > MAX_EVENTS) {
    events.splice(0, events.length - MAX_EVENTS);
  }
}

export function getDebugEvents(scriptId?: string, limit?: number): ScriptRunEvent[] {
  let filtered = scriptId
    ? events.filter(e => e.scriptId === scriptId)
    : events;

  filtered = filtered.sort((a, b) => b.createdAt - a.createdAt);

  if (limit && limit > 0) {
    filtered = filtered.slice(0, limit);
  }

  return filtered;
}

export function clearDebugEvents(scriptId?: string) {
  if (scriptId) {
    for (let i = events.length - 1; i >= 0; i--) {
      if (events[i].scriptId === scriptId) events.splice(i, 1);
    }
  } else {
    events.length = 0;
  }
}
