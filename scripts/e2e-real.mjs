// Real-environment smoke test: load built extension in system Chrome,
// verify userscript injection, popup and options rendering.
// Usage: node scripts/e2e-real.mjs  (requires `npm run build` first)
import { chromium } from 'playwright-core';
import { createServer } from 'http';
import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
if (!existsSync(resolve(dist, 'manifest.json'))) {
  console.error('dist/ missing — run npm run build first');
  process.exit(1);
}

// tiny static server for a test page (script injection target)
const testPage = `<!doctype html><html><head><title>e2e-target</title></head>
<body><h1>target</h1><div id="sfinject-marker-absent"></div>
<script>window.__ready = true;</script></body></html>`;
const server = createServer((req, res) => {
  res.setHeader('content-type', 'text/html');
  res.end(testPage);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const targetUrl = `http://127.0.0.1:${port}/`;

const ctx = await chromium.launchPersistentContext('', {
  headless: false,
  args: [
    '--headless=new',
    `--disable-extensions-except=${dist}`,
    `--load-extension=${dist}`,
    '--no-first-run',
    '--disable-sync',
  ],
});

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
};

try {
  // 1. service worker registered?
  let sw;
  try {
    sw = ctx.serviceWorkers().length
      ? ctx.serviceWorkers()[0]
      : await ctx.waitForEvent('serviceworker', { timeout: 8000 });
    check('service worker registered', true);
  } catch {
    check('service worker registered', false, 'no serviceworker event');
  }

  const extId = sw ? new URL(sw.url()).host : null;

  // 2. install a test userscript via the options page messaging path:
  //    simplest reliable route — use the extension's own install:script message
  //    by evaluating in the options page context.
  if (extId) {
    const opts = await ctx.newPage();
    await opts.goto(`chrome-extension://${extId}/options/index.html`);
    await opts.waitForTimeout(2500);
    const scriptsVisible = await opts.evaluate(() => document.body.innerText.length > 0);
    check('options page renders', scriptsVisible);

    // install test script through the UI-independent message channel
    const installed = await opts.evaluate(async (url) => {
      const code = `// ==UserScript==
// @name        E2E Injection Probe
// @namespace   scriptfox-e2e
// @version     1.0.0
// @match       http://127.0.0.1/*
// @run-at      document-end
// @grant       none
// ==/UserScript==
(function() {
  var d = document.createElement('div');
  d.id = 'sfinject-marker';
  d.textContent = 'injected';
  document.body.appendChild(d);
})();`;
      return await new Promise((res) => {
        chrome.runtime.sendMessage({ type: 'install:script', code }, (r) => res(r));
      });
    }, targetUrl);
    check('install:script message accepted', !!installed && installed.success !== false, JSON.stringify(installed)?.slice(0, 120));

    // inspect how the script got registered (userScripts API vs scripting fallback)
    const regInfo = await opts.evaluate(async () => {
      const out = {};
      try {
        if (chrome.userScripts?.getScripts) {
          const us = await chrome.userScripts.getScripts();
          out.userScripts = us.map(x => x.id);
        } else out.userScripts = 'api-unavailable';
      } catch (e) { out.userScripts = 'err: ' + e.message; }
      try {
        const cs = await chrome.scripting.getRegisteredContentScripts();
        out.contentScripts = cs.map(x => x.id);
      } catch (e) { out.contentScripts = 'err: ' + e.message; }
      return out;
    });
    console.log('  registration state:', JSON.stringify(regInfo));
    await opts.close();

    // 3. navigate target page, look for injection marker
    //    (registration is not retroactive — wait for it to settle first)
    await new Promise(r => setTimeout(r, 2000));
    const page = await ctx.newPage();
    page.on('console', m => console.log('  [page]', m.text().slice(0, 120)));
    page.on('pageerror', e => console.log('  [pageerror]', String(e).slice(0, 150)));
    await page.goto(targetUrl, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    const marker = await page.evaluate(() => !!document.getElementById('sfinject-marker'));
    check('userscript injected into page', marker);

    // diagnostic: dump SW debug events when injection fails
    if (!marker) {
      const odiag = await ctx.newPage();
      await odiag.goto(`chrome-extension://${extId}/options/index.html`);
      await odiag.waitForTimeout(1200);
      const evts = await odiag.evaluate(async () => {
        return await new Promise((res) => {
          chrome.runtime.sendMessage({ type: 'debug:get-events' }, (r) => res(r));
        });
      });
      console.log('  debug events:', JSON.stringify(evts?.data || evts).slice(0, 600));
      await odiag.close();
    }

    // ── GME_settings end-to-end: schema registration + live update ──
    const demoInstall = await page.evaluate(async () => {
      const res = await fetch('http://127.0.0.1:' + location.port + '/').catch(() => null);
      return !!res;
    }).catch(() => false);
    void demoInstall;

    // install the settings demo through the extension messaging path
    const opts2 = await ctx.newPage();
    await opts2.goto(`chrome-extension://${extId}/options/index.html`);
    await opts2.waitForTimeout(1500);
    const demoScriptCode = `// ==UserScript==
// @name        E2E Settings Banner
// @namespace   scriptfox-e2e
// @version     1.0.0
// @match       http://127.0.0.1/*
// @run-at      document-end
// @grant       GM_getValue
// @grant       GM_setValue
// @grant       GM_listValues
// @grant       GME_settings
// ==/UserScript==
(async function() {
  GME_settings.define({
    enabled: { type: 'boolean', label: 'Show banner', default: true },
    text:    { type: 'text', label: 'Banner text', default: 'e2e-banner' },
  });
  var banner = null;
  function render(st) {
    if (banner) { banner.remove(); banner = null; }
    if (!st.enabled) return;
    banner = document.createElement('div');
    banner.id = 'sf-settings-banner';
    banner.textContent = st.text;
    document.body.appendChild(banner);
  }
  var st = await GME_settings.getAll();
  render(st);
  GME_settings.onChange('*', function() { GME_settings.getAll().then(render); });
})();`;
    const demoInst = await opts2.evaluate(async (code) => {
      return await new Promise((res) => {
        chrome.runtime.sendMessage({ type: 'install:script', code }, (r) => res(r));
      });
    }, demoScriptCode);
    check('settings demo installed', !!demoInst && demoInst.success !== false);
    const demoId = demoInst && demoInst.data && demoInst.data.id;

    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(2000);
    const banner1 = await page.evaluate(() => {
      const el = document.getElementById('sf-settings-banner');
      return el ? el.textContent : null;
    });
    check('settings banner rendered with default', banner1 === 'e2e-banner', String(banner1));

    // schema registered?
    const schemaCheck = await opts2.evaluate(async (sid) => {
      return await new Promise((res) => {
        chrome.runtime.sendMessage({ type: 'gme:get-settings-schema', scriptId: sid }, (r) => res(r));
      });
    }, demoId);
    check('settings schema registered', !!(schemaCheck && schemaCheck.success && schemaCheck.data && schemaCheck.data.text),
      JSON.stringify(schemaCheck).slice(0, 100));

    // live update: write enabled=false from dashboard context, banner must vanish
    await opts2.evaluate(async (sid) => {
      return await new Promise((res) => {
        chrome.runtime.sendMessage({ type: 'gm:set', scriptId: sid, key: 'enabled', value: false }, (r) => res(r));
      });
    }, demoId);
    await page.waitForTimeout(1200);
    const bannerGone = await page.evaluate(() => !document.getElementById('sf-settings-banner'));
    check('live update: banner removed after enabled=false', bannerGone);

    // re-enable with new text
    await opts2.evaluate(async (sid) => {
      await new Promise((res) => chrome.runtime.sendMessage({ type: 'gm:set', scriptId: sid, key: 'text', value: 'live-updated' }, () => res()));
      await new Promise((res) => chrome.runtime.sendMessage({ type: 'gm:set', scriptId: sid, key: 'enabled', value: true }, () => res()));
    }, demoId);
    await page.waitForTimeout(1200);
    const banner2 = await page.evaluate(() => {
      const el = document.getElementById('sf-settings-banner');
      return el ? el.textContent : null;
    });
    check('live update: banner re-rendered with new text', banner2 === 'live-updated', String(banner2));

    await opts2.close();

    // ── per-site control: pause → no injection, resume → injection ──
    const probeId = installed && installed.data && installed.data.id;
    const opts3 = await ctx.newPage();
    await opts3.goto(`chrome-extension://${extId}/options/index.html`);
    await opts3.waitForTimeout(1200);

    // confirm probe currently injects
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const before = await page.evaluate(() => !!document.getElementById('sfinject-marker'));

    // pause on this site
    await opts3.evaluate(async (sid) => {
      return await new Promise((res) => {
        chrome.runtime.sendMessage({ type: 'site:set-excluded', scriptId: sid, pattern: '*://127.0.0.1/*', excluded: true }, (r) => res(r));
      });
    }, probeId);
    await page.waitForTimeout(300);
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const paused = await page.evaluate(() => !document.getElementById('sfinject-marker'));
    check('site pause stops injection', before && paused, `before=${before} paused=${paused}`);

    // get:tab-scripts should still list it with siteExcluded flag
    const tabList = await opts3.evaluate(async (url) => {
      return await new Promise((res) => {
        chrome.runtime.sendMessage({ type: 'get:tab-scripts', tabId: 0, url }, (r) => res(r));
      });
    }, targetUrl);
    const probeEntry = tabList && tabList.data && tabList.data.find((x) => x.id === probeId);
    check('paused script still listed with siteExcluded flag', !!(probeEntry && probeEntry.siteExcluded === true),
      JSON.stringify(probeEntry && probeEntry.siteExcluded));

    // resume
    await opts3.evaluate(async (sid) => {
      return await new Promise((res) => {
        chrome.runtime.sendMessage({ type: 'site:set-excluded', scriptId: sid, pattern: '*://127.0.0.1/*', excluded: false }, (r) => res(r));
      });
    }, probeId);
    await page.waitForTimeout(300);
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(1200);
    const resumed = await page.evaluate(() => !!document.getElementById('sfinject-marker'));
    check('site resume restores injection', resumed);

    await opts3.close();
    await page.close();

    // 4. popup renders
    const pop = await ctx.newPage();
    await pop.goto(`chrome-extension://${extId}/popup/index.html`);
    await pop.waitForTimeout(2000);
    const popText = await pop.evaluate(() => document.body.innerText);
    check('popup renders shell', popText.includes('ScriptFox'), popText.slice(0, 80).replace(/\n/g, ' '));
    await pop.close();
  }
} finally {
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  await ctx.close();
  server.close();
  process.exit(failed ? 1 : 0);
}
