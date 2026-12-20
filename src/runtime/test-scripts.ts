const TEST_SCRIPTS: Record<string, { name: string; code: string; description: string }> = {
  'dom-check': {
    name: 'DOM Injection Check',
    description: 'Verifies script injection at different runAt values by modifying DOM and logging timing',
    code: `// ==UserScript==
// @name        ScriptFox DOM Injection Check
// @namespace   scriptfox-test
// @version     1.0
// @match       *://*/*
// @run-at      document-end
// @grant       none
// ==/UserScript==

(function() {
  'use strict';
  var startTime = performance.now();
  var readyState = document.readyState;

  console.log('[ScriptFox Test] DOM Injection Check running at ' + readyState + ' (' + startTime.toFixed(2) + 'ms)');

  var marker = document.createElement('div');
  marker.id = 'scriptfox-injection-marker';
  marker.style.cssText = 'position:fixed;top:0;right:0;background:#4f46e5;color:#fff;padding:4px 10px;font:12px sans-serif;z-index:2147483647;border-radius:0 0 0 6px;';
  marker.textContent = 'ScriptFox active (' + readyState + ')';
  document.body.appendChild(marker);
})();
`,
  },

  'gm-storage-test': {
    name: 'GM Storage API Test',
    description: 'Verifies GM_getValue, GM_setValue, GM_deleteValue, GM_listValues',
    code: `// ==UserScript==
// @name        ScriptFox GM Storage Test
// @namespace   scriptfox-test
// @version     1.0
// @match       *://*/*
// @grant       GM_getValue
// @grant       GM_setValue
// @grant       GM_deleteValue
// @grant       GM_listValues
// ==/UserScript==

(async function() {
  'use strict';

  console.log('[ScriptFox Test] GM Storage API Test starting');

  var value = await GM_getValue('test-key', null);
  console.log('[ScriptFox Test] GM_getValue returned:', JSON.stringify(value));

  await GM_setValue('test-key', { timestamp: Date.now(), count: 42 });
  console.log('[ScriptFox Test] GM_setValue succeeded');

  value = await GM_getValue('test-key');
  console.log('[ScriptFox Test] GM_getValue after set:', JSON.stringify(value));

  await GM_setValue('test-key-2', 'hello world');
  console.log('[ScriptFox Test] GM_setValue (2) succeeded');

  var keys = await GM_listValues();
  console.log('[ScriptFox Test] GM_listValues:', JSON.stringify(keys));

  await GM_deleteValue('test-key-2');
  console.log('[ScriptFox Test] GM_deleteValue succeeded');

  keys = await GM_listValues();
  console.log('[ScriptFox Test] GM_listValues after delete:', JSON.stringify(keys));

  var marker = document.createElement('div');
  marker.id = 'scriptfox-storage-marker';
  marker.style.cssText = 'position:fixed;top:24px;right:0;background:#10b981;color:#fff;padding:4px 10px;font:12px sans-serif;z-index:2147483647;border-radius:0 0 0 6px;';
  marker.textContent = 'GM Storage OK';
  document.body.appendChild(marker);
})();
`,
  },

  'gm-style-test': {
    name: 'GM_addStyle Test',
    description: 'Verifies GM_addStyle injects CSS correctly',
    code: `// ==UserScript==
// @name        ScriptFox GM AddStyle Test
// @namespace   scriptfox-test
// @version     1.0
// @match       *://*/*
// @grant       GM_addStyle
// ==/UserScript==

(function() {
  'use strict';

  console.log('[ScriptFox Test] GM_addStyle Test running');

  GM_addStyle('.scriptfox-injection-marker { outline: 3px solid #10b981 !important; }');

  var indicator = document.createElement('div');
  indicator.id = 'scriptfox-style-marker';
  indicator.style.cssText = 'position:fixed;top:48px;right:0;background:#10b981;color:#fff;padding:4px 10px;font:12px sans-serif;z-index:2147483647;border-radius:0 0 0 6px;';
  indicator.textContent = 'GM Style OK';
  document.body.appendChild(indicator);
})();
`,
  },

  'run-at-test': {
    name: 'Run-At Timing Test',
    description: 'Records document readyState at script execution to verify run-at behavior',
    code: `// ==UserScript==
// @name        ScriptFox Run-At Timing Test
// @namespace   scriptfox-test
// @version     1.0
// @match       *://*/*
// @run-at      document-start
// @grant       none
// ==/UserScript==

(function() {
  'use strict';

  var readyState = document.readyState;
  var timing = performance.now();
  var loadEventTime = 0;

  console.log('[ScriptFox Test] Run-At (document-start): ' + readyState + ' @ ' + timing.toFixed(2) + 'ms');

  if (readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      console.log('[ScriptFox Test] DOMContentLoaded fired @ ' + performance.now().toFixed(2) + 'ms');
    });
    window.addEventListener('load', function() {
      loadEventTime = performance.now();
      console.log('[ScriptFox Test] Load fired @ ' + loadEventTime.toFixed(2) + 'ms');
      showTiming(readyState, timing, loadEventTime);
    });
  } else {
    showTiming(readyState, timing, loadEventTime);
  }

  function showTiming(initialState, startTime, loadTime) {
    var div = document.createElement('div');
    div.style.cssText = 'position:fixed;bottom:0;left:0;background:rgba(0,0,0,0.85);color:#fff;padding:8px 16px;font:13px monospace;z-index:2147483647;border-radius:0 6px 0 0;max-width:400px;';
    div.innerHTML = [
      '<b>ScriptFox Run-At Test</b>',
      'Initial state: ' + initialState,
      'Script start: ' + startTime.toFixed(2) + 'ms',
      'Load event: ' + (loadTime > 0 ? loadTime.toFixed(2) + 'ms' : 'N/A'),
      'Delta: ' + (loadTime > 0 ? (loadTime - startTime).toFixed(2) + 'ms' : 'N/A')
    ].join('<br>');
    document.body.appendChild(div);
  }
})();
`,
  },

  'gm-xhr-test': {
    name: 'GM_xmlhttpRequest Test',
    description: 'Verifies GM_xmlhttpRequest can make GET and POST requests',
    code: `// ==UserScript==
// @name        ScriptFox GM XHR Test
// @namespace   scriptfox-test
// @version     1.0
// @match       *://*/*
// @grant       GM_xmlhttpRequest
// @connect     httpbin.org
// ==/UserScript==

(async function() {
  'use strict';

  console.log('[ScriptFox Test] GM_xmlhttpRequest Test starting');

  try {
    var getResp = await GM_xmlhttpRequest({
      method: 'GET',
      url: 'https://httpbin.org/get?test=scriptfox',
      onload: null,
      onerror: null
    });
    console.log('[ScriptFox Test] GET status:', getResp.status);
    console.log('[ScriptFox Test] GET response:', getResp.responseText.substring(0, 200));
  } catch(e) {
    console.error('[ScriptFox Test] GET failed:', e);
  }

  try {
    var postResp = await GM_xmlhttpRequest({
      method: 'POST',
      url: 'https://httpbin.org/post',
      headers: { 'Content-Type': 'application/json' },
      data: JSON.stringify({ test: 'scriptfox', value: 42 }),
      onload: null,
      onerror: null
    });
    console.log('[ScriptFox Test] POST status:', postResp.status);
    console.log('[ScriptFox Test] POST response:', postResp.responseText.substring(0, 200));
  } catch(e) {
    console.error('[ScriptFox Test] POST failed:', e);
  }

  var marker = document.createElement('div');
  marker.id = 'scriptfox-xhr-marker';
  marker.style.cssText = 'position:fixed;top:48px;right:0;background:#f59e0b;color:#fff;padding:4px 10px;font:12px sans-serif;z-index:2147483647;border-radius:0 0 0 6px;';
  marker.textContent = 'GM XHR - see console';
  document.body.appendChild(marker);

  console.log('[ScriptFox Test] GM_xmlhttpRequest Test complete');
})();
`,
  },

  'run-at-idle-test': {
    name: 'Run-At document-idle Test',
    description: 'Verifies document-idle injection timing (script runs after DOM is ready)',
    code: `// ==UserScript==
// @name        ScriptFox Run-At Idle Test
// @namespace   scriptfox-test
// @version     1.0
// @match       *://*/*
// @run-at      document-idle
// @grant       none
// ==/UserScript==

(function() {
  'use strict';

  var readyState = document.readyState;
  var timing = performance.now();

  console.log('[ScriptFox Test] Run-At (document-idle): ' + readyState + ' @ ' + timing.toFixed(2) + 'ms');

  var marker = document.createElement('div');
  marker.id = 'scriptfox-idle-marker';
  marker.style.cssText = 'position:fixed;bottom:72px;right:0;background:#4f46e5;color:#fff;padding:4px 10px;font:12px sans-serif;z-index:2147483647;border-radius:6px 0 0 6px;';
  marker.textContent = 'doc-idle @ ' + timing.toFixed(0) + 'ms';
  document.body.appendChild(marker);

  console.log('[ScriptFox Test] document-idle test complete. readyState=' + readyState);
})();
`,
  },

  'gme-ui-test': {
    name: 'GME_ui SDK Test',
    description: 'Verifies toast, panel, modal, floating button, and form APIs',
    code: `// ==UserScript==
// @name        ScriptFox GME_ui Test
// @namespace   scriptfox-test
// @version     1.0
// @match       *://*/*
// @grant       GME_ui
// ==/UserScript==

(function() {
  'use strict';

  console.log('[GME_ui Test] GME_ui SDK running');
  console.log('[GME_ui Test] GME_ui available:', typeof GME_ui, Object.keys(GME_ui || {}));

  if (typeof GME_ui === 'undefined') {
    console.error('[GME_ui Test] GME_ui not injected!');
    return;
  }

  GME_ui.toast('GME_ui SDK is working! 🎉', 3000);

  var fab = GME_ui.floatingButton({
    label: '🧪',
    onClick: async function() {
      var choice = await GME_ui.modal({
        title: 'GME_ui Test',
        content: 'This modal is rendered with Shadow DOM isolation.\\n\\nChoose an action:',
        okText: 'Open Panel',
      });

      if (choice) {
        var panel = GME_ui.panel({ title: 'GME_ui Panel', width: 340 });
        panel.setContent('<h3 style="margin:0 0 12px">Panel Demo</h3><p>This panel uses Shadow DOM and is isolated from page CSS.</p><button onclick="alert(\'clicked\')" style="padding:6px 12px;background:#6366f1;color:#fff;border:none;border-radius:6px;cursor:pointer">Test Button</button>');
      } else {
        var result = await GME_ui.form({
          title: 'Quick Settings',
          fields: [
            { key: 'name', label: 'Your Name', type: 'text', defaultValue: 'User' },
            { key: 'notify', label: 'Enable Notifications', type: 'switch', defaultValue: true },
          ],
        });
        if (result) GME_ui.toast('Saved: ' + JSON.stringify(result));
      }
    },
  });
})();
`,
  },

  'gme-ai-test': {
    name: 'GME_ai SDK Test',
    description: 'Verifies GME_ai.summarize with a sample text',
    code: `// ==UserScript==
// @name        ScriptFox GME_ai Test
// @namespace   scriptfox-test
// @version     1.0
// @match       *://*/*
// @grant       GME_ai
// ==/UserScript==

(async function() {
  'use strict';

  console.log('[GME_ai Test] GME_ai available:', typeof GME_ai, Object.keys(GME_ai || {}));

  if (typeof GME_ai === 'undefined') {
    console.error('[GME_ai Test] GME_ai not injected! Check @grant GME_ai');
    return;
  }

  try {
    var summary = await GME_ai.summarize({
      text: 'The quick brown fox jumps over the lazy dog. This sentence contains every letter of the English alphabet. It is commonly used for typing practice and font testing.',
      maxWords: 10
    });
    console.log('[GME_ai Test] summarize result:', summary);

    var label = await GME_ai.classify({
      text: 'Your order has been shipped and will arrive tomorrow.',
      labels: ['spam', 'shipping', 'complaint', 'general']
    });
    console.log('[GME_ai Test] classify result:', label);

    GME_ui && GME_ui.toast('AI: ' + label + ' - ' + (summary || '').substring(0, 50));
  } catch(e) {
    console.error('[GME_ai Test] Failed:', e.message);
    console.log('[GME_ai Test] This is expected if no AI provider is configured.');
  }
})();
`,
  },

  'gme-settings-demo': {
    name: 'GME_settings Demo',
    description: 'Declarative script settings: banner whose text/color/position are configurable live from the dashboard',
    code: `// ==UserScript==
// @name        ScriptFox GME_settings Demo
// @namespace   scriptfox-test
// @version     1.0
// @description Demo banner configured via GME_settings — edit values in the ScriptFox dashboard and watch the banner update live
// @match       *://*/*
// @run-at      document-end
// @grant       GM_getValue
// @grant       GM_setValue
// @grant       GM_listValues
// @grant       GME_settings
// ==/UserScript==

(async function() {
  'use strict';

  GME_settings.define({
    enabled:   { type: 'boolean', label: 'Show banner', default: true },
    text:      { type: 'text', label: 'Banner text', default: 'Hello from GME_settings!', placeholder: 'Text to display' },
    position:  { type: 'select', label: 'Position', default: 'top', options: [
      { value: 'top', label: 'Top' },
      { value: 'bottom', label: 'Bottom' },
    ]},
    color:     { type: 'color', label: 'Background color', default: '#6366f1' },
    fontScale: { type: 'number', label: 'Font scale', default: 1, min: 0.5, max: 2, step: 0.1 },
  });

  var banner = null;

  function render(settings) {
    if (banner) { banner.remove(); banner = null; }
    if (!settings.enabled) return;
    banner = document.createElement('div');
    var pos = settings.position === 'bottom'
      ? 'bottom:0;border-radius:6px 6px 0 0;'
      : 'top:0;border-radius:0 0 6px 6px;';
    banner.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);' + pos +
      'background:' + settings.color + ';color:#fff;padding:6px 16px;z-index:2147483647;' +
      'font:' + (13 * (settings.fontScale || 1)) + 'px/-apple-system,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,0.2);';
    banner.textContent = settings.text;
    document.body.appendChild(banner);
  }

  var settings = await GME_settings.getAll();
  render(settings);

  GME_settings.onChange('*', function() {
    GME_settings.getAll().then(render);
  });
})();
`,
  },
};

export function getTestScript(key: string) {
  return TEST_SCRIPTS[key] || null;
}

export function getTestScriptKeys(): string[] {
  return Object.keys(TEST_SCRIPTS);
}

export function getTestScriptList(): Array<{ key: string; name: string; description: string }> {
  return Object.entries(TEST_SCRIPTS).map(([key, s]) => ({
    key,
    name: s.name,
    description: s.description,
  }));
}
