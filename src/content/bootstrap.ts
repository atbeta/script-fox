(async function bootstrap() {
  if (chrome.userScripts) {
    return;
  }

  const url = location.href;
  const tabId = await getTabId();

  if (!tabId) return;

  try {
    const scripts = await chrome.runtime.sendMessage({ type: 'get:scripts' });
    if (!scripts?.success || !scripts.data) return;

    const allScripts = scripts.data;
    const matching = allScripts.filter((s: any) => s.enabled && doesMatch(s, url));

    for (const script of matching) {
      await executeUserScript(script, tabId);
    }
  } catch (e) {
    console.error('[ScriptFox Bootstrap] Error:', e);
  }
})();

async function getTabId(): Promise<number | undefined> {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    return tabs[0]?.id;
  } catch {
    return undefined;
  }
}

function doesMatch(script: any, url: string): boolean {
  const { meta } = script;
  for (const pattern of meta.exclude || []) {
    if (matchPattern(url, pattern)) return false;
  }
  for (const pattern of meta.match || []) {
    if (matchPattern(url, pattern)) return true;
  }
  for (const pattern of meta.include || []) {
    if (matchPattern(url, pattern)) return true;
  }
  return false;
}

function matchPattern(url: string, pattern: string): boolean {
  if (pattern === '<all_urls>' || pattern === '*://*/*' || pattern === 'http*://*/*') return true;
  try {
    const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
    return new RegExp('^' + escaped + '$').test(url);
  } catch {
    return false;
  }
}

async function executeUserScript(script: any, tabId: number): Promise<void> {
  const isMainWorld = script.meta.grant.length === 0 ||
    script.meta.grant.every((g: string) => g.toLowerCase() === 'none');

  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      world: isMainWorld ? 'MAIN' : 'ISOLATED',
      func: evalScript,
      args: [script.code, script.id, script.name, isMainWorld],
    });
  } catch (e) {
    console.error(`[ScriptFox Bootstrap] Injection failed for "${script.name}":`, e);
  }
}

function evalScript(code: string, scriptId: string, scriptName: string, isMainWorld: boolean): void {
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
