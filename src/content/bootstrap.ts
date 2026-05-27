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
