import { loadAllScripts } from '../shared/storage';
import { matchScripts } from '../runtime/matcher';

async function injectMatchingScripts() {
  const url = location.href;

  try {
    const scripts = await loadAllScripts();
    const matching = matchScripts(url, scripts).filter((s) => s.enabled);

    for (const script of matching) {
      injectScript(script);
    }
  } catch (e) {
    console.error('[ScriptFox Bootstrap] Injection error:', e);
  }
}

function injectScript(script: { id: string; name: string; code: string; meta: { grant: string[] } }) {
  try {
    const isNoGrant = script.meta.grant.length === 0 ||
      script.meta.grant.every((g: string) => g.toLowerCase() === 'none');

    if (isNoGrant) {
      const el = document.createElement('script');
      el.setAttribute('data-scriptfox-id', script.id);
      el.textContent = wrapCode(script);
      (document.head || document.documentElement).appendChild(el);
      el.remove();
    } else {
      const el = document.createElement('script');
      el.setAttribute('data-scriptfox-id', script.id);
      el.setAttribute('data-scriptfox-world', 'user-script');
      el.textContent = wrapCode(script);
      (document.head || document.documentElement).appendChild(el);
      el.remove();
    }
  } catch (e) {
    console.error(`[ScriptFox Bootstrap] Failed to inject "${script.name}":`, e);
  }
}

function wrapCode(script: { id: string; name: string; code: string }): string {
  return `
(function() {
  var SCRIPT_ID = ${JSON.stringify(script.id)};
  var SCRIPT_NAME = ${JSON.stringify(script.name)};

  ${generateGMApiShim(script.id)}

  try {
    ${script.code}
  } catch (e) {
    console.error('[ScriptFox Bootstrap] Script error in "' + SCRIPT_NAME + '":', e);
  }
})();
`;
}

function generateGMApiShim(scriptId: string): string {
  const id = JSON.stringify(scriptId);

  return `
var __sf_cmds = {};

function _gmMsg(type, payload) {
  return new Promise(function(resolve) {
    chrome.runtime.sendMessage(
      { type: type, scriptId: ${id}, key: payload.key, value: payload.value },
      function(resp) {
        if (resp && resp.success) {
          resolve(resp);
        } else {
          resolve({ success: false, error: resp && resp.error });
        }
      }
    );
  });
}

var GM_getValue = function(key, defaultValue) {
  return _gmMsg('gm:get', { key: key }).then(function(resp) {
    return resp && resp.value !== undefined ? resp.value : defaultValue;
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
  return _gmMsg('gm:xhr', {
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
    var xhr = {
      status: resp.status,
      statusText: resp.statusText,
      responseText: resp.responseText,
      readyState: 4,
      response: resp.responseText
    };
    if (details.onload) details.onload(xhr);
    return xhr;
  });
};

var GM_registerMenuCommand = function(name, callback) {
  __sf_cmds[name] = callback;
  _gmMsg('gm:register-menu', { key: name, value: name });
};

document.addEventListener('__scriptfox_cmd__', function(e) {
  if (!e.detail) return;
  var cb = __sf_cmds[e.detail];
  if (typeof cb === 'function') {
    try { cb(); } catch (err) { console.error('[ScriptFox Bootstrap] Menu command error:', err); }
  }
});
`;
}

injectMatchingScripts();
