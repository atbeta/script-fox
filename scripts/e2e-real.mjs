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
