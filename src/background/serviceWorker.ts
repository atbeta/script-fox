import { registerScript, unregisterScript, toggleScript, restoreAllScripts, updateScript } from './registry';
import { loadAllScripts, getGMValues, setGMValue, deleteGMValue, listGMKeys } from '../shared/storage';
import { matchScripts } from '../runtime/matcher';
import { setupUpdateChecker } from './update-checker';
import { exportScriptsAsJSON, importScriptsFromJSON } from './io';
import { getRuntimeApi } from '../shared/browser-api';
import { listenMessages } from '../shared/messaging';
import { registerMenuCommand, getMenuCommands, triggerMenuCommand, clearMenuCommands } from './menu-commands';
import { analyzeScript, isAIEnabled, getAIProvider } from './ai-providers';
import { addDebugEvent, getDebugEvents, clearDebugEvents } from './debug-events';
import { setupContextMenu } from './context-menu';
import type { BackgroundMessage, BackgroundResponse, RuntimeScript } from '../shared/types';

const runtime = getRuntimeApi();

runtime.onInstalled.addListener(() => {
  console.log('[ScriptFox] Extension installed/updated');
  restoreAllScripts();
  setupUpdateChecker();
});

runtime.onStartup.addListener(() => {
  console.log('[ScriptFox] Browser startup - restoring scripts');
  restoreAllScripts();
  setupUpdateChecker();
});

restoreAllScripts();
setupUpdateChecker();
setupContextMenu();

chrome.tabs.onRemoved.addListener((tabId) => {
  clearMenuCommands(tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'loading') {
    clearMenuCommands(tabId);
    if (tab.url) updateBadge(tabId, tab.url);
  }
});

async function updateBadge(tabId: number, url: string) {
  const allScripts = await loadAllScripts();
  const matched = matchScripts(url, allScripts).filter(s => s.enabled);
  const count = matched.length;
  if (count > 0) {
    chrome.action.setBadgeText({ tabId, text: String(count) });
    chrome.action.setBadgeBackgroundColor({ tabId, color: '#6366f1' });
  } else {
    chrome.action.setBadgeText({ tabId, text: '' });
  }
}

listenMessages(
  (message, sender): Promise<BackgroundResponse> => {
    return handleMessage(message as BackgroundMessage, sender);
  }
);

async function handleMessage(
  message: BackgroundMessage,
  sender: chrome.runtime.MessageSender
): Promise<BackgroundResponse> {
  try {
    switch (message.type) {
      case 'get:scripts': {
        const scripts = await loadAllScripts();
        return { success: true, data: scripts };
      }

      case 'get:tab-scripts': {
        const allScripts = await loadAllScripts();
        const matched = matchScripts(message.url, allScripts);
        const result: RuntimeScript[] = matched
          .map((s) => ({
            id: s.id,
            name: s.name,
            meta: s.meta,
            enabled: s.enabled,
          }));
        return { success: true, data: result };
      }

      case 'inject:fallback': {
        const tabId = sender.tab?.id;
        const url = sender.url || sender.tab?.url;
        if (!tabId || !url) return { success: false, error: 'no tab context' };
        const allScripts = await loadAllScripts();
        const matched = matchScripts(url, allScripts).filter((sc) => sc.enabled);
        for (const script of matched) {
          const isMainWorld = script.meta.grant.length === 0 ||
            script.meta.grant.every((g) => g.toLowerCase() === 'none');
          try {
            await chrome.scripting.executeScript({
              target: {
                tabId,
                frameIds: sender.frameId != null ? [sender.frameId] : undefined,
              },
              world: isMainWorld ? 'MAIN' : 'ISOLATED',
              func: evalScriptFallback,
              args: [script.code, script.id, script.name, isMainWorld],
              injectImmediately: true,
            });
          } catch (e) {
            console.error(`[ScriptFox] Fallback injection failed for "${script.name}":`, e);
          }
        }
        return { success: true, data: matched.length };
      }

      case 'toggle:script': {
        await toggleScript(message.scriptId, message.enabled);
        return { success: true };
      }

      case 'install:script': {
        const script = await registerScript(message.code);
        return { success: true, data: script };
      }

      case 'preview:script': {
        const { parseMetadataDetailed } = await import('../runtime/metadata');
        const result = parseMetadataDetailed(message.code);
        const scripts = await loadAllScripts();
        const existing = scripts.find(
          (s) => s.name === result.meta.name && s.meta.namespace === result.meta.namespace
        );
        return {
          success: true,
          data: {
            meta: result.meta,
            warnings: result.warnings,
            hasBlock: result.hasBlock,
            existingScript: existing ? { id: existing.id, name: existing.name, version: existing.version } : null,
          },
        };
      }

      case 'delete:script': {
        await unregisterScript(message.scriptId);
        return { success: true };
      }

      case 'update:script': {
        await updateScript(message.scriptId, message.code);
        return { success: true };
      }

      case 'export:scripts': {
        const json = await exportScriptsAsJSON();
        return { success: true, data: json };
      }

      case 'import:scripts': {
        const result = await importScriptsFromJSON(message.data, message.strategy);
        await restoreAllScripts();
        return { success: true, data: result };
      }

      case 'gm:get': {
        if (!message.key) return { success: false, error: 'Missing key' };
        const vals = await getGMValues(message.scriptId);
        const val = vals[message.key];
        addDebugEvent(message.scriptId, '', 'gm:storage', 'info', `GM_getValue("${message.key}")`, undefined, sender.tab?.id, sender.tab?.url);
        return { success: true, key: message.key, value: val };
      }

      case 'gm:set': {
        if (!message.key) return { success: false, error: 'Missing key' };
        await setGMValue(message.scriptId, message.key, message.value);
        addDebugEvent(message.scriptId, '', 'gm:storage', 'info', `GM_setValue("${message.key}")`, message.value, sender.tab?.id, sender.tab?.url);
        return { success: true };
      }

      case 'gm:delete': {
        if (!message.key) return { success: false, error: 'Missing key' };
        await deleteGMValue(message.scriptId, message.key);
        addDebugEvent(message.scriptId, '', 'gm:storage', 'info', `GM_deleteValue("${message.key}")`, undefined, sender.tab?.id, sender.tab?.url);
        return { success: true };
      }

      case 'gm:list': {
        const keys = await listGMKeys(message.scriptId);
        addDebugEvent(message.scriptId, '', 'gm:storage', 'info', `GM_listValues() → ${keys.length} keys`, undefined, sender.tab?.id, sender.tab?.url);
        return { success: true, keys };
      }

      case 'gm:xhr': {
        return await handleGMXhr(message);
      }

      case 'gm:register-menu': {
        const tabId = sender.tab?.id;
        if (!tabId) return { success: false, error: 'Cannot determine tab' };
        const scripts = await loadAllScripts();
        const script = scripts.find((s) => s.id === message.scriptId);
        registerMenuCommand(tabId, message.scriptId, script?.name || 'Unknown', message.key || 'Command');
        return { success: true };
      }

      case 'gm:notification': {
        try {
          chrome.notifications.create({
            type: 'basic',
            iconUrl: 'icons/icon-128.png',
            title: message.title || 'ScriptFox',
            message: message.text || '',
            ...(message.image ? { iconUrl: message.image } : {}),
          });
        } catch (e) { console.error('[ScriptFox] GM_notification error:', e); }
        return { success: true };
      }

      case 'gm:open-tab': {
        if (!message.url) return { success: false, error: 'Missing URL' };
        await chrome.tabs.create({ url: message.url, active: message.active !== false });
        return { success: true };
      }

      case 'gm:resource': {
        if (!message.name) return { success: false, error: 'Missing resource name' };
        const allScripts = await loadAllScripts();
        const found = allScripts.find((s) => s.id === message.scriptId);
        if (!found) return { success: false, error: 'Script not found' };
        const resourceUrl = found.meta.resource[message.name];
        if (!resourceUrl) return { success: false, error: `Resource "${message.name}" not found` };
        if (!resourceUrl.startsWith('http://') && !resourceUrl.startsWith('https://')) {
          return { success: false, error: 'Resource URL must be http/https' };
        }
        try {
          const resp = await fetch(resourceUrl);
          if (!resp.ok) return { success: false, error: `HTTP ${resp.status}` };
          const text = await resp.text();
          return { success: true, responseText: text };
        } catch (e) {
          return { success: false, error: (e as Error).message };
        }
      }

      case 'gm:download': {
        if (!message.url) return { success: false, error: 'Missing URL' };
        try {
          await chrome.downloads.download({ url: message.url, filename: message.name || undefined, saveAs: false });
          return { success: true };
        } catch (e) {
          return { success: false, error: (e as Error).message };
        }
      }

      case 'get:menu-commands': {
        const commands = getMenuCommands(message.tabId);
        return { success: true, data: commands };
      }

      case 'trigger:menu-command': {
        const ok = await triggerMenuCommand(message.tabId, message.commandName);
        return { success: ok };
      }

      case 'ai:analyze': {
        try {
          const result = await analyzeScript(message.action || 'safety', message.code, { runEvents: message.context });
          return { success: true, data: result };
        } catch (e) {
          return { success: false, error: (e as Error).message };
        }
      }

      case 'ai:summarize':
      case 'ai:extract':
      case 'ai:classify': {
        try {
          const provider = await getAIProvider();
          if (!provider) return { success: false, error: 'No AI provider configured. Add API key in Settings → AI Assistant.' };

          let systemPrompt: string;
          let userPrompt: string;

          if (message.type === 'ai:summarize') {
            systemPrompt = 'Summarize text concisely.';
            userPrompt = `Summarize in ${message.maxWords || 100} words or less:\n\n${message.text}`;
          } else if (message.type === 'ai:extract') {
            systemPrompt = 'Extract structured data from text. Return ONLY valid JSON matching the schema.';
            userPrompt = `Extract data matching this schema: ${JSON.stringify(message.schema)}\n\nText:\n${message.text}`;
          } else {
            systemPrompt = 'Classify text into one of the given labels. Return ONLY the label name.';
            userPrompt = `Classify into one of: ${(message.labels || []).join(', ')}\n\nText:\n${message.text}`;
          }

          addDebugEvent(message.scriptId, '', 'gm:xhr', 'info', `AI ${message.type.replace('ai:', '')}`, undefined, sender.tab?.id, sender.tab?.url);

          const result = await provider.prompt(systemPrompt, userPrompt);
          return { success: true, data: result };
        } catch (e) {
          return { success: false, error: (e as Error).message };
        }
      }

      case 'debug:get-events': {
        const result = getDebugEvents(message.scriptId);
        return { success: true, data: result };
      }

      case 'debug:clear-events': {
        clearDebugEvents(message.scriptId);
        return { success: true };
      }

      default:
        return { success: false, error: `Unknown message type: ${(message as any).type}` };
    }
  } catch (e) {
    return { success: false, error: (e as Error).message };
  }
}

async function handleGMXhr(
  message: BackgroundMessage & { scriptId: string; url: string; method?: string; headers?: Record<string, string>; data?: string }
): Promise<BackgroundResponse> {
  if (!message.url) {
    return { success: false, error: 'Missing URL for GM_xmlhttpRequest' };
  }

  const scripts = await loadAllScripts();
  const script = scripts.find((s) => s.id === message.scriptId);
  if (script && script.meta.connect.length > 0) {
    const allowed = script.meta.connect.some((pattern) => {
      return matchesConnect(pattern, message.url);
    });
    if (!allowed) {
      return {
        success: false,
        error: `URL "${message.url}" not allowed by @connect rules. Add @connect for this domain.`,
      };
    }
  }

  try {
    const resp = await fetch(message.url, {
      method: message.method || 'GET',
      headers: message.headers || {},
      body: message.method === 'POST' ? message.data : undefined,
    });

    const responseText = await resp.text();
    addDebugEvent(message.scriptId, '', 'gm:xhr', 'info', `${message.method || 'GET'} ${message.url} → ${resp.status}`, undefined, undefined, message.url);

    return {
      success: true,
      status: resp.status,
      statusText: resp.statusText,
      responseText,
    };
  } catch (e) {
    addDebugEvent(message.scriptId, '', 'gm:xhr', 'error', `${message.method || 'GET'} ${message.url} failed: ${(e as Error).message}`, undefined, undefined, message.url);
    return { success: false, error: (e as Error).message };
  }
}

function matchesConnect(pattern: string, url: string): boolean {
  try {
    const u = new URL(url);
    const host = u.hostname;

    if (pattern === '*' || pattern === host) return true;
    if (pattern === `*.${host.split('.').slice(-2).join('.')}`) return true;
    if (pattern.startsWith('*.')) {
      const domain = pattern.slice(2);
      return host.endsWith(domain) || host === domain;
    }
    if (pattern.includes('*')) {
      const regex = new RegExp('^' + pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
      return regex.test(host);
    }
    return false;
  } catch {
    return false;
  }
}

// Self-contained — serialized into the target world by chrome.scripting.
// Must not reference outer-scope variables.
function evalScriptFallback(code: string, scriptId: string, scriptName: string, isMainWorld: boolean): void {
  try {
    const fn = new Function('SCRIPT_ID', 'SCRIPT_NAME', 'IS_MAIN', `
      return (function() {
        var __sf_cmds = {};
        if (IS_MAIN) { window.__sf_cmds = __sf_cmds; }

        function _gmCall(type, payload) {
          return new Promise(function(resolve) {
            chrome.runtime.sendMessage(
              Object.assign({ type: type, scriptId: SCRIPT_ID }, payload),
              function(resp) { resolve(resp || { success: false }); }
            );
          });
        }

        var GM_getValue = function(key, def) {
          return _gmCall('gm:get', { key: key }).then(function(r) {
            return r && r.value !== undefined ? r.value : def;
          });
        };

        var GM_setValue = function(key, value) {
          return _gmCall('gm:set', { key: key, value: value });
        };

        var GM_deleteValue = function(key) {
          return _gmCall('gm:delete', { key: key });
        };

        var GM_listValues = function() {
          return _gmCall('gm:list', {}).then(function(r) { return r.keys || []; });
        };

        var GM_addStyle = function(css) {
          var s = document.createElement('style');
          s.setAttribute('data-sf', SCRIPT_ID);
          s.textContent = css;
          (document.head || document.documentElement).appendChild(s);
        };

        var GM_xmlhttpRequest = function(details) {
          return _gmCall('gm:xhr', {
            method: details.method || 'GET',
            url: details.url,
            headers: details.headers,
            data: details.data,
            timeout: details.timeout,
            responseType: details.responseType
          }).then(function(resp) {
            if (!resp || !resp.success) {
              if (details.onerror) details.onerror(resp && resp.error);
              throw new Error(resp && resp.error);
            }
            var xhr = { status: resp.status, statusText: resp.statusText, responseText: resp.responseText, readyState: 4, response: resp.responseText };
            if (details.onload) details.onload(xhr);
            return xhr;
          });
        };

        var GM_registerMenuCommand = function(name, cb) {
          __sf_cmds[name] = cb;
          _gmCall('gm:register-menu', { key: name });
        };

        var GM_notification = function(details) {
          if (!details) return;
          if (typeof details === 'string') details = { text: details };
          if (!details.text) return;
          _gmCall('gm:notification', { text: details.text, title: details.title, image: details.image });
        };

        var GM_openInTab = function(url, options) {
          if (!url) return;
          if (typeof url !== 'string') { options = url; url = options && options.url; }
          if (!url) return;
          _gmCall('gm:open-tab', { url: url, active: !(options && options.active === false) });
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
          } catch(e) { console.error('[ScriptFox] GM_setClipboard:', e); }
        };

        var GM_download = function(details) {
          if (!details) return;
          if (typeof details === 'string') details = { url: details };
          if (!details.url) return;
          _gmCall('gm:download', { url: details.url, name: details.name });
        };

        var GM_getResourceText = function(name) {
          if (!name) return Promise.reject(new Error('Missing resource name'));
          return _gmCall('gm:resource', { name: name }).then(function(resp) {
            if (!resp || !resp.success) throw new Error(resp && resp.error || 'Resource not found');
            return resp.responseText || '';
          });
        };

        var GM_addElement = function(parent, tag, attrs) {
          if (!parent || !tag) return null;
          var el;
          if (typeof tag === 'string') { el = document.createElement(tag); }
          else { el = tag; }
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

        window.addEventListener('message', function(e) {
          if (e.source !== window) return;
          if (e.data && e.data.ns === '__sf_cmd__') {
            var cb = __sf_cmds[e.data.name];
            if (typeof cb === 'function') { try { cb(); } catch(err) {} }
          }
        });

        try { ${code} } catch(e) {
          console.error('[ScriptFox] Error in "' + SCRIPT_NAME + '":', e);
        }
      })();
    `);
    fn(scriptId, scriptName, isMainWorld);
  } catch (e) {
    console.error('[ScriptFox Bootstrap] Script eval error:', e);
  }
}
