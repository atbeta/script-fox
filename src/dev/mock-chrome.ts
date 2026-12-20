/**
 * Dev harness — stateful in-browser mock of the chrome.* APIs that the
 * popup / options UIs depend on. Only loaded by src/dev/*.html entries,
 * never part of the production extension build.
 *
 * Uses the real metadata parser and URL matcher so behaviour stays honest.
 */
import type { StoredScript, BackgroundResponse } from '../shared/types';
import { parseMetadataDetailed } from '../runtime/metadata';
import { matchScripts } from '../runtime/matcher';

/* ── Demo data ── */

const now = Date.now();
const DAY = 86_400_000;

function makeScript(
  id: string,
  header: string,
  body: string,
  overrides: Partial<StoredScript> = {}
): StoredScript {
  const code = `${header}\n${body}`;
  const parsed = parseMetadataDetailed(code);
  return {
    id,
    name: parsed.meta.name || id,
    namespace: parsed.meta.namespace,
    version: parsed.meta.version,
    description: parsed.meta.description,
    code,
    meta: parsed.meta,
    enabled: true,
    installedAt: now - 21 * DAY,
    updatedAt: now - 2 * DAY,
    ...overrides,
  };
}

const demoScripts: StoredScript[] = [
  makeScript(
    'demo-bilibili',
    `// ==UserScript==
// @name        Bilibili 宽屏增强
// @namespace   scriptfox-demo
// @version     2.3.1
// @description 自动宽屏、屏蔽首页推广、播放器快捷键增强，支持动态页过滤已看内容
// @match       *://*.bilibili.com/*
// @grant       GM_addStyle
// @grant       GM_getValue
// @grant       GM_setValue
// @run-at      document-start
// ==/UserScript==`,
    `(function() {
  'use strict';
  GM_addStyle('.bili-video-card.is-ad { display: none !important; }');
})();`,
    { updatedAt: now - 3 * 3600_000 }
  ),
  makeScript(
    'demo-github-filter',
    `// ==UserScript==
// @name        GitHub PR File Filter
// @namespace   scriptfox-demo
// @version     1.0.4
// @description Filter pull-request files by extension and collapse generated files
// @match       https://github.com/*/pull/*
// @match       https://github.com/*/commit/*
// @grant       GM_addStyle
// @grant       GM_registerMenuCommand
// ==/UserScript==`,
    `(function() {
  'use strict';
  console.log('pr filter active');
})();`,
    { installedAt: now - 8 * DAY, updatedAt: now - 8 * DAY }
  ),
  makeScript(
    'demo-twitter-dl',
    `// ==UserScript==
// @name        X Media Downloader
// @namespace   scriptfox-demo
// @version     0.9.2
// @description One-click download for images and videos on x.com timelines
// @match       https://x.com/*
// @match       https://twitter.com/*
// @connect     video.twimg.com
// @grant       GM_download
// @grant       GM_xmlhttpRequest
// @grant       GM_notification
// @grant       GM_setClipboard
// ==/UserScript==`,
    `(function() {
  'use strict';
})();`,
    { enabled: false, installedAt: now - 40 * DAY, updatedAt: now - 12 * DAY }
  ),
  makeScript(
    'demo-copy-unlock',
    `// ==UserScript==
// @name        Copy Unlocker
// @namespace   scriptfox-demo
// @version     3.1.0
// @description Re-enable right-click, selection and copy on sites that block them
// @match       *://*/*
// @grant       none
// @run-at      document-start
// ==/UserScript==`,
    `(function() {
  'use strict';
  ['copy', 'contextmenu', 'selectstart'].forEach((type) => {
    document.addEventListener(type, (e) => e.stopImmediatePropagation(), true);
  });
})();`,
    { installedAt: now - 90 * DAY, updatedAt: now - 30 * DAY }
  ),
  makeScript(
    'demo-video-speed',
    `// ==UserScript==
// @name        HTML5 Video Speed Control
// @namespace   scriptfox-demo
// @version     1.2.0
// @description Keyboard speed control for any HTML5 video, remembers per-site preference
// @match       *://*/*
// @grant       GM_getValue
// @grant       GM_setValue
// @grant       GM_registerMenuCommand
// ==/UserScript==`,
    `(function() {
  'use strict';
})();`,
    { installedAt: now - 5 * DAY, updatedAt: now - 1 * DAY }
  ),
];

/* ── In-memory storage ── */
const storageListeners: Array<(changes: Record<string, { oldValue?: unknown; newValue?: unknown }>, area: string) => void> = [];
function fireStorageChanged(key: string, oldValue: unknown, newValue: unknown) {
  for (const fn of storageListeners) {
    try { fn({ [key]: { oldValue, newValue } }, 'local'); } catch { /* ignore */ }
  }
}


const store: Record<string, unknown> = {};

function storageGet(keys?: string | string[] | Record<string, unknown> | null): Promise<Record<string, unknown>> {
  if (keys == null) return Promise.resolve({ ...store });
  const out: Record<string, unknown> = {};
  const list = typeof keys === 'string' ? [keys] : Array.isArray(keys) ? keys : Object.keys(keys);
  for (const k of list) {
    if (k in store) out[k] = store[k];
    else if (typeof keys === 'object' && !Array.isArray(keys) && typeof keys !== 'string') {
      out[k] = (keys as Record<string, unknown>)[k];
    }
  }
  return Promise.resolve(out);
}

/* ── Message router ── */

/* Scenario overrides via query params:
   ?tab=example.com/x   — active tab url (default: github PR page)
   ?scripts=0           — start with zero scripts installed        */
const params = new URLSearchParams(location.search);
const tabParam = params.get('tab');
if (params.get('scripts') === '0') demoScripts.splice(0, demoScripts.length);

const activeTab = {
  id: 7,
  url: tabParam ? `https://${tabParam}` : 'https://github.com/atbeta/script-fox/pull/42/files',
  active: true,
};

function ok<T>(data?: T): BackgroundResponse<T> {
  return { success: true, data };
}

async function routeMessage(message: any): Promise<BackgroundResponse> {
  const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
  switch (message?.type) {
    case 'get:scripts':
      return ok(demoScripts.map((s) => ({ ...s })));

    case 'get:tab-scripts': {
      const withoutUserExcludes = matchScripts(activeTab.url, demoScripts.map((x) => ({ ...x, userExcludes: undefined })) as any);
      return ok(withoutUserExcludes.map((s) => {
        const real = demoScripts.find((x) => x.id === s.id)!;
        const stillMatches = matchScripts(activeTab.url, [real as any]).length > 0;
        return { id: s.id, name: s.name, meta: s.meta, enabled: s.enabled, siteExcluded: !stillMatches };
      }));
    }

    case 'site:set-excluded': {
      const s = demoScripts.find((x) => x.id === message.scriptId);
      if (s) {
        const list = new Set(s.userExcludes || []);
        if (message.excluded) list.add(message.pattern);
        else list.delete(message.pattern);
        s.userExcludes = [...list];
      }
      return ok();
    }

    case 'gm:get': {
      const vals = store[`gm:${message.scriptId}`] as Record<string, unknown> | undefined;
      return { success: true, key: message.key, value: vals?.[message.key as string] };
    }

    case 'gm:set': {
      const storeKey = `gm:${message.scriptId}`;
      const vals = { ...((store[storeKey] as Record<string, unknown>) || {}) };
      vals[message.key as string] = message.value;
      const oldV = store[storeKey];
      store[storeKey] = vals;
      fireStorageChanged(storeKey, oldV, vals);
      return ok();
    }

    case 'gme:get-settings-schema': {
      // harness demo: pretend the first script declares settings
      if (demoScripts[0] && message.scriptId === demoScripts[0].id) {
        return ok({
          enabled: { type: 'boolean', label: 'Show banner', default: true },
          text: { type: 'text', label: 'Banner text', default: 'Hello from GME_settings!' },
          position: { type: 'select', label: 'Position', default: 'top', options: [{ value: 'top', label: 'Top' }, { value: 'bottom', label: 'Bottom' }] },
          fontScale: { type: 'number', label: 'Font scale', default: 1, min: 0.5, max: 2, step: 0.1 },
        });
      }
      return ok(null);
    }

    case 'toggle:script': {
      const s = demoScripts.find((x) => x.id === message.scriptId);
      if (s) s.enabled = message.enabled;
      return ok();
    }

    case 'delete:script': {
      const i = demoScripts.findIndex((x) => x.id === message.scriptId);
      if (i >= 0) demoScripts.splice(i, 1);
      return ok();
    }

    case 'update:script': {
      const s = demoScripts.find((x) => x.id === message.scriptId);
      if (!s) return { success: false, error: 'Script not found' };
      const parsed = parseMetadataDetailed(message.code);
      if (!parsed.hasBlock) return { success: false, error: 'No metadata block found' };
      s.code = message.code;
      s.meta = parsed.meta;
      s.name = parsed.meta.name || s.name;
      s.updatedAt = Date.now();
      return ok();
    }

    case 'install:script': {
      const parsed = parseMetadataDetailed(message.code);
      if (!parsed.hasBlock) return { success: false, error: 'No ==UserScript== metadata block found' };
      const existing = demoScripts.find(
        (x) => x.name === parsed.meta.name && x.namespace === parsed.meta.namespace
      );
      if (existing) {
        existing.code = message.code;
        existing.meta = parsed.meta;
        existing.updatedAt = Date.now();
        return ok({ ...existing });
      }
      const s: StoredScript = {
        id: `demo-${Math.random().toString(36).slice(2, 8)}`,
        name: parsed.meta.name || 'Unnamed',
        namespace: parsed.meta.namespace,
        version: parsed.meta.version,
        description: parsed.meta.description,
        code: message.code,
        meta: parsed.meta,
        enabled: true,
        installedAt: Date.now(),
        updatedAt: Date.now(),
      };
      demoScripts.push(s);
      return ok({ ...s });
    }

    case 'preview:script': {
      const parsed = parseMetadataDetailed(message.code);
      return ok({
        meta: parsed.meta,
        warnings: parsed.warnings,
        hasBlock: parsed.hasBlock,
        existingScript: null,
      });
    }

    case 'export:scripts':
      return ok(JSON.stringify({ version: 1, scripts: demoScripts }, null, 2));

    case 'import:scripts':
      return ok({ imported: 2, skipped: 1 });

    case 'get:menu-commands': {
      // Commands only exist for enabled scripts matching the active tab
      const matched = new Set(matchScripts(activeTab.url, demoScripts as any).filter((s) => s.enabled).map((s) => s.id));
      const all = [
        { scriptId: 'demo-github-filter', scriptName: 'GitHub PR File Filter', commandName: 'Collapse generated files' },
        { scriptId: 'demo-video-speed', scriptName: 'HTML5 Video Speed Control', commandName: 'Reset speed to 1.0×' },
      ];
      return ok(all.filter((c) => matched.has(c.scriptId)));
    }

    case 'trigger:menu-command':
      return ok();

    case 'debug:get-events': {
      const sid = message.scriptId;
      const mk = (type: string, level: string, msg: string, minAgo: number, detail?: unknown) => ({
        id: Math.random().toString(36).slice(2),
        scriptId: sid || 'demo-bilibili',
        scriptName: 'Bilibili 宽屏增强',
        url: 'https://www.bilibili.com/video/BV1xx411c7mD',
        type, level, message: msg, detail,
        createdAt: now - minAgo * 60_000,
      });
      return ok([
        mk('inject', 'info', 'Script injected at document-start', 2),
        mk('gm:storage', 'info', 'GM_getValue("layout")', 2, { value: 'wide' }),
        mk('gm:storage', 'info', 'GM_setValue("lastRun")', 1.5),
        mk('gm:xhr', 'warn', 'GM_xmlhttpRequest https://api.bilibili.com/x/web-interface/nav — 403 (not in @connect)', 1, { status: 403 }),
        mk('error', 'error', 'TypeError: Cannot read properties of null (reading "classList")', 0.5, { line: 42 }),
      ]);
    }

    case 'ai:analyze': {
      await delay(1400);
      const responses: Record<string, string> = {
        safety: `Risk Level: Low\n\nThis script uses standard GM APIs consistent with its declared purpose. No obfuscation, remote code execution, or data exfiltration patterns detected.\n\n- GM_addStyle: cosmetic only\n- GM_getValue/GM_setValue: local storage, no network transmission\n- No eval() or new Function()\n- No suspicious network endpoints`,
        explain: `This script enhances the page in three ways:\n\n1. Injects a stylesheet at document-start to hide promoted content before first paint\n2. Listens for keyboard shortcuts (shift+arrow keys) to control playback speed\n3. Persists user preferences via GM storage APIs so settings survive reloads\n\nThe document-start timing is intentional — it prevents a flash of unstyled content.`,
        fix: `Found 2 issues:\n\n1. Line 18: querySelector may return null before the player initializes — wrap in a MutationObserver or retry loop\n2. Line 34: addEventListener on document is never removed when navigating in the SPA — use a named handler and removeEventListener on pagehide`,
        'gen-meta': `Suggested metadata:\n\n@name        Video Speed Control\n@match       *://*/*\n@grant       GM_getValue\n@grant       GM_setValue\n@run-at      document-start\n@version     1.0.0`,
        'convert-tm': `Conversion notes:\n\n- GM.xmlHttpRequest → GM_xmlhttpRequest (already promise-based in ScriptFox)\n- unsafeWindow usage on line 12 is not needed — ScriptFox runs in the page context for DOM access\n- @run-at document-end is equivalent, no change needed\n\nNo blocking incompatibilities found.`,
      };
      return ok(responses[message.action] || responses.safety);
    }

    case 'gm:list': {
      const vals = (store[`gm:${message.scriptId}`] as Record<string, unknown>) || {};
      return { success: true, keys: Object.keys(vals) };
    }

    case 'gm:delete': {
      const storeKey = `gm:${message.scriptId}`;
      const vals = { ...((store[storeKey] as Record<string, unknown>) || {}) };
      delete vals[message.key as string];
      const oldV = store[storeKey];
      store[storeKey] = vals;
      fireStorageChanged(storeKey, oldV, vals);
      return ok();
    }

    default:
      return ok();
  }
}

// seed demo GM storage so the storage inspector has content
if (demoScripts[0]) {
  store[`gm:${demoScripts[0].id}`] = {
    layout: 'wide',
    lastRun: Date.now() - 3600_000,
    shortcutsEnabled: true,
    playbackRates: [0.5, 1, 1.5, 2, 3],
    stats: { runs: 42, blockedAds: 1337 },
  };
}

/* ── Install the mock ── */

export function installMockChrome() {
  const mock = {
    runtime: {
      sendMessage(message: unknown, callback?: (resp: unknown) => void) {
        void routeMessage(message).then((resp) => callback?.(resp));
      },
      onMessage: {
        addListener() {},
        removeListener() {},
      },
      openOptionsPage() {
        window.open('/dev/options.html', '_blank');
      },
      getURL(path: string) {
        return path;
      },
      lastError: undefined,
      id: 'scriptfox-dev',
    },
    storage: {
      local: {
        get: storageGet,
        set(obj: Record<string, unknown>) {
          for (const [k, v] of Object.entries(obj)) {
            const oldV = store[k];
            store[k] = v;
            fireStorageChanged(k, oldV, v);
          }
          return Promise.resolve();
        },
        remove(keys: string | string[]) {
          for (const k of Array.isArray(keys) ? keys : [keys]) {
            const oldV = store[k];
            delete store[k];
            fireStorageChanged(k, oldV, undefined);
          }
          return Promise.resolve();
        },
        clear() {
          for (const k of Object.keys(store)) delete store[k];
          return Promise.resolve();
        },
      },
      onChanged: {
        addListener(fn: unknown) { storageListeners.push(fn as (c: Record<string, {oldValue?: unknown; newValue?: unknown}>, a: string) => void); },
        removeListener(fn: unknown) {
          const i = storageListeners.indexOf(fn as never);
          if (i >= 0) storageListeners.splice(i, 1);
        },
      },
    },
    tabs: {
      query() {
        return Promise.resolve([{ ...activeTab }]);
      },
      create() {
        return Promise.resolve({ id: 99 });
      },
    },
    alarms: {
      create() {},
      onAlarm: { addListener() {} },
    },
    scripting: {},
    notifications: { create() {} },
    downloads: { download() {} },
  };

  (globalThis as any).chrome = mock;
  console.info('[scriptfox dev] chrome mock installed —', demoScripts.length, 'demo scripts');
}
