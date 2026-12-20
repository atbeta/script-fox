# ScriptFox — Agent Guide

MV3 userscript manager extension (Chrome/Edge + Firefox build). Preact + Signals + CodeMirror 6, Vite + TS.

## Verify

- `npm run lint` — tsc --noEmit
- `npm test` — vitest unit tests
- `npm run build` — outputs dist/ (ui + background, two vite passes)
- `npm run test:e2e` — real-browser smoke test: loads dist/ in Chrome for Testing (playwright-core), verifies SW registration, install pipeline, live userscript injection, popup render. Requires `npx playwright-core install chromium` once.

## Dev loop

- `npm run dev` → `http://localhost:5199/dev/popup.html` / `/dev/options.html` — visual harness with stateful mock chrome API. Query params: `?tab=scripts|install|settings`, `?scripts=0` (empty state).
- Prefer screenshot iteration in the harness before touching real-browser tests.

## Environment facts

- `--load-extension` is ignored by branded Chrome 137+; e2e uses Chrome for Testing via playwright. System Chrome cannot be automated for extension testing.
- `chrome.userScripts` API is gated behind the per-extension user-scripts toggle; when unavailable the bootstrap content-script fallback drives injection (service worker matches + executeScript with sender tab/frame).
- Dev machines may point npm at a tailnet-only mirror via global npmrc — the project `.npmrc` pins registry.npmjs.org so lockfiles stay CI-reachable. If `npm ci` fails in CI with ETIMEDOUT to a 100.64.x.x address, the lockfile was re-poisoned; rewrite the tarball host to registry.npmjs.org.
- Matching follows chrome match-pattern semantics (ports ignored, `*.x` includes bare x, path covers query) — see src/runtime/matcher.ts.
