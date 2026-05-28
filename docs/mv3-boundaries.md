# MV3 Capability Boundaries

## Unit Test Coverage

| Module | Tests | Status |
|---|---|---|
| metadata.ts | 15 | All passing |
| storage.ts | 12 | All passing |
| matcher.ts | 15 | All passing |
| script-risk.ts | 4 | All passing |
| **Total** | **46** | **All passing** |

## GM API Coverage

| API | Status |
|---|---|
| `GM_getValue` / `GM_setValue` / `GM_deleteValue` / `GM_listValues` | Implemented |
| `GM_addStyle` | Implemented |
| `GM_xmlhttpRequest` | Implemented (@connect enforced) |
| `GM_registerMenuCommand` | Implemented |
| `GM_notification` | Implemented |
| `GM_openInTab` | Implemented |
| `GM_setClipboard` | Implemented |
| `GM_download` | Implemented |
| `GM_getResourceText` | Implemented |
| `GM_addElement` | Implemented |
| `@require` | Implemented (fetch at install) |

### Not Yet Implemented

- `GM_info`, `GM_log`, `GM_getResourceURL`, `GM_cookie`, `GM_webRequest`

## GME_ Extended APIs

| API | Status |
|---|---|
| `GME_ui.toast` / `GME_ui.panel` / `GME_ui.modal` | Implemented |
| `GME_ui.floatingButton` / `GME_ui.form` | Implemented |
| `GME_ai.summarize` / `GME_ai.extract` / `GME_ai.classify` | Implemented |

## AI Provider Support

| Provider | Status |
|---|---|
| Chrome Gemini Nano (on-device) | Auto-detect |
| OpenAI / compatible | API key config |
| Anthropic Claude | API key config |

## Service Worker Limitations

- SW lifecycle managed by Chrome; all state persisted to `chrome.storage.local` and restored on wake
- `@require` scripts fetched at registration time and cached in userScript code

## Permission Model

- `host_permissions: ["<all_urls>"]` — required for arbitrary script matching
- `notifications`, `downloads`, `contextMenus`, `alarms`, `tabs` — per-feature
- `userScripts` — primary injection path
- `scripting` — fallback injection (bootstrap content script)
