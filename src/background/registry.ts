import type { ScriptMeta, StoredScript } from '../shared/types';
import {
  loadAllScripts,
  saveScript,
  deleteScriptFromStorage,
  getGMValues,
  setGMValue,
  deleteGMValue,
  listGMKeys,
} from '../shared/storage';
import { parseMetadata } from '../runtime/metadata';
import { generateId } from '../shared/id';
import { getUserScriptsApi, getRuntimeApi } from '../shared/browser-api';
import { generateGMEUiRuntime } from '../runtime/gme-ui-runtime';
import { generateGMEAIRuntime } from '../runtime/gme-ai-runtime';
import { generateGMESettingsRuntime } from '../runtime/gme-settings-runtime';

let fallbackRegistered = false;
let relayRegistered = false;

export async function ensureRelayRegistered(): Promise<void> {
  if (relayRegistered) return;
  try {
    const existing = await chrome.scripting.getRegisteredContentScripts();
    if (existing?.some((s) => s.id === 'scriptfox-relay')) {
      relayRegistered = true;
      return;
    }

    await chrome.scripting.registerContentScripts([{
      id: 'scriptfox-relay',
      js: ['content/relay.js'],
      matches: ['<all_urls>'],
      runAt: 'document_start',
      world: 'ISOLATED',
      allFrames: true,
    }]);
    relayRegistered = true;
    console.log('[ScriptFox] Relay content script registered');
  } catch (e) {
    if ((e as Error).message?.includes('Duplicate script ID')) {
      relayRegistered = true;
      return;
    }
    console.error('[ScriptFox] Failed to register relay:', e);
  }
}

export async function ensureFallbackRegistered(): Promise<void> {
  if (fallbackRegistered) return;
  try {
    const existing = await chrome.scripting.getRegisteredContentScripts();
    if (existing?.some((s) => s.id === 'scriptfox-bootstrap')) {
      fallbackRegistered = true;
      return;
    }

    await chrome.scripting.registerContentScripts([{
      id: 'scriptfox-bootstrap',
      js: ['content/bootstrap.js'],
      matches: ['<all_urls>'],
      runAt: 'document_start',
      world: 'ISOLATED' as any,
      allFrames: true,
    }]);
    fallbackRegistered = true;
    console.log('[ScriptFox] Bootstrap content script registered');
  } catch (e) {
    if ((e as Error).message?.includes('Duplicate script ID')) {
      fallbackRegistered = true;
      console.log('[ScriptFox] Bootstrap already registered (from previous session)');
      return;
    }
    console.error('[ScriptFox] Failed to register bootstrap content script:', e);
  }
}

async function unregisterFallback(): Promise<void> {
  try {
    await chrome.scripting.unregisterContentScripts({ ids: ['scriptfox-bootstrap'] });
    fallbackRegistered = false;
    console.log('[ScriptFox] Bootstrap content script unregistered (userScripts available)');
  } catch {
    // Not registered — that's fine
  }
}

export async function registerScript(code: string): Promise<StoredScript> {
  const meta = parseMetadata(code);
  const id = generateId();

  const script: StoredScript = {
    id,
    name: meta.name || 'Untitled Script',
    namespace: meta.namespace,
    version: meta.version,
    description: meta.description,
    code,
    meta,
    enabled: true,
    installedAt: Date.now(),
    updatedAt: Date.now(),
  };

  await registerUserScript(script);
  try {
    await saveScript(script);
  } catch (e) {
    await unregisterUserScript(script.id);
    throw e;
  }
  return script;
}

export async function updateScript(scriptId: string, code: string): Promise<StoredScript> {
  const scripts = await loadAllScripts();
  const previous = scripts.find((s) => s.id === scriptId);
  if (!previous) {
    throw new Error('Script not found');
  }

  const meta = parseMetadata(code);
  const updated: StoredScript = {
    ...previous,
    name: meta.name || 'Untitled Script',
    namespace: meta.namespace,
    version: meta.version,
    description: meta.description,
    code,
    meta,
    updatedAt: Date.now(),
  };

  if (!updated.enabled) {
    await saveScript(updated);
    return updated;
  }

  try {
    await registerUserScript(updated);
    await saveScript(updated);
    return updated;
  } catch (e) {
    try {
      await registerUserScript(previous);
    } catch (restoreError) {
      console.error(`[ScriptFox] Failed to restore previous script "${previous.name}":`, restoreError);
    }
    throw e;
  }
}

export async function refreshRegistration(script: StoredScript): Promise<void> {
  try {
    await unregisterUserScript(script.id);
  } catch { /* not registered — fine */ }
  if (script.enabled) {
    await registerUserScript(script);
  }
}

export async function unregisterScript(scriptId: string): Promise<void> {
  await deleteScriptFromStorage(scriptId);
  await unregisterUserScript(scriptId);
}

export async function toggleScript(scriptId: string, enabled: boolean): Promise<void> {
  const scripts = await loadAllScripts();
  const script = scripts.find((s) => s.id === scriptId);
  if (!script) return;

  script.enabled = enabled;
  script.updatedAt = Date.now();
  await saveScript(script);

  if (enabled) {
    await registerUserScript(script);
  } else {
    await unregisterUserScript(scriptId);
  }
}

export async function restoreAllScripts(): Promise<void> {
  await unregisterFallback();
  await ensureRelayRegistered();

  const userScripts = getUserScriptsApi();
  if (userScripts) {
    console.log('[ScriptFox] Using chrome.userScripts API');
  } else {
    console.log('[ScriptFox] userScripts unavailable — using scripting fallback');
    await ensureFallbackRegistered();
  }
  const scripts = await loadAllScripts();
  for (const script of scripts) {
    if (script.enabled) {
      try {
        await registerUserScript(script);
      } catch (e) {
        console.error(`[ScriptFox] Failed to register script "${script.name}":`, e);
      }
    }
  }
}

async function registerUserScript(script: StoredScript): Promise<void> {
  const userScripts = getUserScriptsApi();

  if (!userScripts) {
    console.log(`[ScriptFox] userScripts API unavailable — using scripting fallback for "${script.name}"`);
    await ensureFallbackRegistered();
    return;
  }

  const matches = buildMatchPatterns(script.meta);
  if (matches.length === 0) {
    console.warn(`[ScriptFox] No match patterns for "${script.name}"`);
    return;
  }

  try {
    const existing = await userScripts.getScripts({
      ids: [script.id],
    });

    if (existing.length > 0) {
      await userScripts.unregister({ ids: [script.id] });
    }

    const world = determineWorld(script.meta.grant);
    const requireCode = await fetchRequiredScripts(script);

    const excludeMatches = buildExcludePatterns(script);

    await userScripts.register([
      {
        id: script.id,
        matches,
        excludeMatches: excludeMatches.length > 0 ? excludeMatches : undefined,
        runAt: convertRunAt(script.meta.runAt),
        world,
        js: [
          {
            code: wrapScriptCode(script, requireCode),
          },
        ],
      },
    ]);
    console.log(`[ScriptFox] Registered: ${script.name} (${matches.length} patterns, ${world})`);
  } catch (e) {
    console.error(`[ScriptFox] Failed to register "${script.name}":`, e);
    throw e;
  }
}

async function unregisterUserScript(scriptId: string): Promise<void> {
  const userScripts = getUserScriptsApi();
  if (!userScripts) return;

  try {
    await userScripts.unregister({ ids: [scriptId] });
    console.log(`[ScriptFox] Unregistered: ${scriptId}`);
  } catch (e) {
    console.error(`[ScriptFox] Failed to unregister ${scriptId}:`, e);
  }
}

function determineWorld(grants: string[]): 'MAIN' | 'USER_SCRIPT' {
  if (grants.length === 0) return 'MAIN';

  const isNone = grants.every(
    (g) => g.toLowerCase() === 'none'
  );
  if (isNone) return 'MAIN';

  return 'USER_SCRIPT';
}

function buildMatchPatterns(meta: StoredScript['meta']): string[] {
  const patterns: string[] = [];

  for (const m of meta.match) {
    if (m === '<all_urls>' || m === '*://*/*' || m === 'http*://*/*') {
      patterns.push('*://*/*');
    } else if (m.includes('*')) {
      patterns.push(m);
    } else if (m.startsWith('/') && m.endsWith('/')) {
      patterns.push(m);
    } else {
      patterns.push(m);
    }
  }

  if (patterns.length === 0 && meta.include.length > 0) {
    for (const inc of meta.include) {
      if (inc.startsWith('http') || inc.startsWith('*')) {
        patterns.push(inc);
      }
    }
  }

  return [...new Set(patterns)];
}

function buildExcludePatterns(script: StoredScript): string[] {
  const raw = [...(script.meta.exclude || []), ...(script.userExcludes || [])];
  // only structured match patterns are valid for the userScripts API;
  // regex/glob excludes are enforced by the matcher in fallback mode only
  const valid = raw.filter((p) => /^[A-Za-z*]+:\/\/[^/]*\/.+$/.test(p) || p === '<all_urls>');
  return [...new Set(valid)];
}

function convertRunAt(runAt: ScriptMeta['runAt']): 'document_start' | 'document_end' | 'document_idle' {
  switch (runAt) {
    case 'document-start': return 'document_start';
    case 'document-end': return 'document_end';
    case 'document-idle': return 'document_idle';
  }
}

export async function fetchRequiredScripts(script: StoredScript): Promise<string> {
  const urls = script.meta.require;
  if (!urls || urls.length === 0) return '';

  const parts: string[] = [];
  for (const url of urls) {
    try {
      const resp = await fetch(url);
      if (!resp.ok) {
        console.warn(`[ScriptFox] @require fetch failed for "${script.name}": HTTP ${resp.status} ${url}`);
        continue;
      }
      const code = await resp.text();
      parts.push(`/* @require ${url} */\n${code}\n`);
    } catch (e) {
      console.warn(`[ScriptFox] @require fetch error for "${script.name}": ${url}`, e);
    }
  }
  return parts.join('\n');
}

export function wrapScriptCode(script: StoredScript, requireCode?: string): string {
  const hasGMEUi = script.meta.grant.includes('GME_ui');
  const hasGMEAI = script.meta.grant.includes('GME_ai');
  const hasGMESettings = script.meta.grant.includes('GME_settings');
  return `
(function() {
  var SCRIPT_ID = ${JSON.stringify(script.id)};
  var SCRIPT_NAME = ${JSON.stringify(script.name)};

  ${requireCode || ''}

  ${generateGMApiShim(script.id)}

  ${hasGMEUi ? generateGMEUiRuntime(script.id) : ''}
  ${hasGMEAI ? generateGMEAIRuntime(script.id) : ''}
  ${hasGMESettings ? generateGMESettingsRuntime(script.id) : ''}

  try {
    ${script.code}
  } catch (e) {
    console.error('[ScriptFox] Script error in "' + SCRIPT_NAME + '":', e);
  }
})();
`;
}

function generateGMApiShim(scriptId: string): string {
  const id = JSON.stringify(scriptId);

  return `
var _sfReqId = 0;
var _sfScriptId = ${id};

function _gmMsg(type, payload) {
  return new Promise(function(resolve) {
    var reqId = _sfScriptId + '_' + (++_sfReqId);
    function handler(e) {
      if (e.source !== window) return;
      try {
        var data = JSON.parse(e.data);
        if (data && data.ns === '__sf__' && data.direction === 'response' && data.requestId === reqId) {
          window.removeEventListener('message', handler);
          resolve(data.response || { success: false });
        }
      } catch(_) {}
    }
    window.addEventListener('message', handler);
    var msg = Object.assign({ type: type, scriptId: ${id} }, payload);
    window.postMessage(JSON.stringify({
      ns: '__sf__',
      direction: 'request',
      requestId: reqId,
      message: msg
    }), '*');
  });
}

var GM_getValue = function(key, defaultValue) {
  return new Promise(function(resolve) {
    _gmMsg('gm:get', { key: key }).then(function(resp) {
      resolve(resp && resp.value !== undefined ? resp.value : defaultValue);
    });
  });
};

var GM_setValue = function(key, value) {
  return _gmMsg('gm:set', { key: key, value: value });
};

var GM_deleteValue = function(key) {
  return _gmMsg('gm:delete', { key: key });
};

var GM_listValues = function() {
  return _gmMsg('gm:list', {}).then(function(resp) {
    return resp.keys || [];
  });
};

var GM_addStyle = function(css) {
  var style = document.createElement('style');
  style.setAttribute('data-scriptfox', ${id});
  style.textContent = css;
  (document.head || document.documentElement).appendChild(style);
  return style;
};

var GM_xmlhttpRequest = function(details) {
  return new Promise(function(resolve, reject) {
    _gmMsg('gm:xhr', {
      method: details.method || 'GET',
      url: details.url,
      headers: details.headers,
      data: details.data,
      timeout: details.timeout,
      responseType: details.responseType
    }).then(function(resp) {
      if (!resp || !resp.success) {
        if (details.onerror) details.onerror(resp && resp.error);
        reject(new Error(resp && resp.error));
        return;
      }
      var xhr = {
        status: resp.status,
        statusText: resp.statusText,
        responseText: resp.responseText,
        responseHeaders: resp.responseHeaders,
        readyState: 4,
        response: resp.responseText
      };
      if (details.onload) details.onload(xhr);
      resolve(xhr);
    });
  });
};

var GM_registerMenuCommand = function(name, callback) {
  if (!window.__sf_cmds) window.__sf_cmds = {};
  window.__sf_cmds[name] = callback;
  _gmMsg('gm:register-menu', { key: name, value: name }).then(function() {
    console.log('[ScriptFox] Menu command registered: ' + name);
  });
};

var GM_notification = function(details) {
  if (!details) return;
  if (typeof details === 'string') details = { text: details };
  if (!details.text) return;
  _gmMsg('gm:notification', { text: details.text, title: details.title, image: details.image });
};

var GM_openInTab = function(url, options) {
  if (!url) return;
  if (typeof url !== 'string') { options = url; url = options && options.url; }
  if (!url) return;
  _gmMsg('gm:open-tab', { url: url, active: !(options && options.active === false) });
};

var GM_setClipboard = function(text, type) {
  if (text == null) return;
  type = type || 'text';
  if (type === 'text' && navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(String(text)).catch(function(){});
  }
  try {
    var ta = document.createElement('textarea');
    ta.value = String(text);
    ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select();
    var ok = document.execCommand('copy');
    document.body.removeChild(ta);
    if (!ok) console.error('[ScriptFox] GM_setClipboard: copy failed');
  } catch(e) {
    console.error('[ScriptFox] GM_setClipboard:', e);
  }
};

var GM_download = function(details) {
  if (!details) return;
  if (typeof details === 'string') details = { url: details };
  if (!details.url) return;
  _gmMsg('gm:download', { url: details.url, name: details.name });
};

var GM_getResourceText = function(name) {
  if (!name) return Promise.reject(new Error('Missing resource name'));
  return _gmMsg('gm:resource', { name: name }).then(function(resp) {
    if (!resp || !resp.success) throw new Error(resp && resp.error || 'Resource not found');
    return resp.responseText || '';
  });
};

var GM_addElement = function(parent, tag, attrs) {
  if (!parent || !tag) return null;
  var el;
  if (typeof tag === 'string') {
    el = document.createElement(tag);
  } else {
    el = tag;
  }
  if (attrs) {
    for (var k in attrs) {
      if (!attrs.hasOwnProperty(k)) continue;
      if (k === 'style' && typeof attrs[k] === 'object') {
        for (var sk in attrs[k]) { try { el.style[sk] = attrs[k][sk]; } catch(_) {} }
      } else if (k.indexOf('on') === 0) {
        el.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
      } else {
        el.setAttribute(k, attrs[k]);
      }
    }
  }
  if (typeof parent === 'string') parent = document.querySelector(parent);
  if (!parent) { console.error('[ScriptFox] GM_addElement: parent not found'); return el; }
  parent.appendChild(el);
  return el;
};

document.addEventListener('__scriptfox_cmd__', function(e) {
  if (e.data && e.data.ns === '__sf_cmd__') {
    var cb = window.__sf_cmds && window.__sf_cmds[e.data.name];
    if (typeof cb === 'function') {
      try { cb(); } catch (err) { console.error('[ScriptFox] Menu command error:', err); }
    }
  }
});
`;
}
