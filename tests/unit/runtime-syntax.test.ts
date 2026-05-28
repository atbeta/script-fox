import { describe, it, expect } from 'vitest';
import { generateGMEUiRuntime } from '../../src/runtime/gme-ui-runtime';
import { generateGMEAIRuntime } from '../../src/runtime/gme-ai-runtime';

// Simulate what wrapScriptCode does
function generateGMShim(scriptId: string): string {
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
    window.postMessage(JSON.stringify({ ns: '__sf__', direction: 'request', requestId: reqId, message: msg }), '*');
  });
}

var GM_getValue = function(key, defaultValue) {
  return _gmMsg('gm:get', { key: key }).then(function(resp) {
    return resp && resp.value !== undefined ? resp.value : defaultValue;
  });
};

var GM_setValue = function(key, value) { return _gmMsg('gm:set', { key: key, value: value }); };
var GM_deleteValue = function(key) { return _gmMsg('gm:delete', { key: key }); };
var GM_listValues = function() { return _gmMsg('gm:list', {}).then(function(resp) { return resp.keys || []; }); };
var GM_addStyle = function(css) { var s = document.createElement('style'); s.textContent = css; (document.head||document.documentElement).appendChild(s); };
var GM_xmlhttpRequest = function(details) {
  return _gmMsg('gm:xhr', { method: details.method||'GET', url: details.url, headers: details.headers, data: details.data, timeout: details.timeout, responseType: details.responseType }).then(function(resp) {
    if (!resp||!resp.success) { if (details.onerror) details.onerror(resp&&resp.error); throw new Error(resp&&resp.error); }
    var xhr = { status: resp.status, statusText: resp.statusText, responseText: resp.responseText, readyState: 4, response: resp.responseText };
    if (details.onload) details.onload(xhr); return xhr;
  });
};
var GM_notification = function(d) { if(!d)return; if(typeof d==='string')d={text:d}; if(!d.text)return; _gmMsg('gm:notification',{text:d.text,title:d.title,image:d.image}); };
var GM_openInTab = function(url,opts) { if(!url)return; if(typeof url!=='string'){opts=url;url=opts&&opts.url;} if(!url)return; _gmMsg('gm:open-tab',{url:url,active:!(opts&&opts.active===false)}); };
var GM_download = function(d) { if(!d)return; if(typeof d==='string')d={url:d}; if(!d.url)return; _gmMsg('gm:download',{url:d.url,name:d.name}); };
var GM_setClipboard = function(t) { if(t==null)return; if(navigator.clipboard?.writeText)return navigator.clipboard.writeText(String(t)).catch(function(){}); };
var GM_getResourceText = function(n) { if(!n)return Promise.reject(new Error('no name')); return _gmMsg('gm:resource',{name:n}).then(function(r){if(!r||!r.success)throw new Error(r&&r.error);return r.responseText||'';}); };
var GM_addElement = function(p,t,a) { if(!p||!t)return null; var e=typeof t==='string'?document.createElement(t):t; if(a){ for(var k in a){if(!a.hasOwnProperty(k))continue; if(k==='style'&&typeof a[k]==='object'){for(var sk in a[k]){try{e.style[sk]=a[k][sk];}catch(_){}}}else if(k.indexOf('on')===0){e.addEventListener(k.slice(2).toLowerCase(),a[k]);}else{e.setAttribute(k,a[k]);}}} if(typeof p==='string')p=document.querySelector(p); if(!p){return e;} p.appendChild(e); return e; };
var GM_registerMenuCommand = function(n,c) { if(!window.__sf_cmds)window.__sf_cmds={}; window.__sf_cmds[n]=c; _gmMsg('gm:register-menu',{key:n,value:n}); };
`;

  // Note: the GME_ui and GME_ai code references window.GME_ui/window.GME_ai at the end,
  // which is an assignment, not a problem for syntax checking
}

function wrapFullScript(code: string, scriptId: string): string {
  return `
(function() {
  var SCRIPT_ID = ${JSON.stringify(scriptId)};
  var SCRIPT_NAME = 'Test Script';

  ${generateGMShim(scriptId)}

  try {
    ${code}
  } catch (e) {}
})();
`;
}

function wrapWithUI(scriptId: string): string {
  return `
(function() {
  ${generateGMEUiRuntime(scriptId)}
  try { if (window.GME_ui) window.GME_ui.toast('test'); } catch(e) {}
})();
`;
}

function wrapWithAI(scriptId: string): string {
  return `
(function() {
  ${generateGMEAIRuntime(scriptId)}
})();
`;
}

describe('Runtime code syntax', () => {
  const SCRIPT_ID = 'test-script-123';

  it('GM shim + simple script: valid syntax', () => {
    const code = wrapFullScript('console.log("hello");', SCRIPT_ID);
    expect(() => new Function(code)).not.toThrow();
  });

  it('GM shim with GM_getValue: valid syntax', () => {
    const code = wrapFullScript('GM_getValue("key", "default").then(console.log);', SCRIPT_ID);
    expect(() => new Function(code)).not.toThrow();
  });

  it('GM shim with GM_xmlhttpRequest: valid syntax', () => {
    const code = wrapFullScript('GM_xmlhttpRequest({ method: "GET", url: "https://example.com" });', SCRIPT_ID);
    expect(() => new Function(code)).not.toThrow();
  });

  it('GM shim with GM_notification: valid syntax', () => {
    const code = wrapFullScript('GM_notification({ text: "hello", title: "Hi" });', SCRIPT_ID);
    expect(() => new Function(code)).not.toThrow();
  });

  it('GM shim with GM_openInTab: valid syntax', () => {
    const code = wrapFullScript('GM_openInTab("https://example.com");', SCRIPT_ID);
    expect(() => new Function(code)).not.toThrow();
  });

  it('GME_ui runtime: valid syntax', () => {
    const code = wrapWithUI(SCRIPT_ID);
    expect(() => new Function(code)).not.toThrow();
  });

  it('GME_ai runtime: valid syntax', () => {
    const code = wrapWithAI(SCRIPT_ID);
    expect(() => new Function(code)).not.toThrow();
  });

  it('Full script with GME_ui + GM shim: valid syntax', () => {
    const code = `
(function() {
  ${generateGMShim(SCRIPT_ID)}
  ${generateGMEUiRuntime(SCRIPT_ID)}
  try { if (window.GME_ui) window.GME_ui.toast('test'); } catch(e) {}
})();
`;
    expect(() => new Function(code)).not.toThrow();
  });

  it('Full script with GME_ai + GM shim: valid syntax', () => {
    const code = `
(function() {
  ${generateGMShim(SCRIPT_ID)}
  ${generateGMEAIRuntime(SCRIPT_ID)}
})();
`;
    expect(() => new Function(code)).not.toThrow();
  });

  it('GM shim with @grant none script (MAIN world): valid syntax', () => {
    // Scripts without grants use @grant none and run in MAIN world
    const code = wrapFullScript('document.title = "changed";', SCRIPT_ID);
    expect(() => new Function(code)).not.toThrow();
  });
});
