# MV3 Capability Boundaries

This document tracks known limitations and capabilities of the ScriptFox MV3 runtime.

## chrome.userScripts API

### Confirmed Capabilities

- Script registration with match patterns
- `runAt` support: `document_start`, `document_end`, `document_idle`
- World isolation: `MAIN` vs `USER_SCRIPT`
- Script unregistration by ID
- Script enumeration (`getScripts`)

### Known Limitations

- `document_start` injection may not be early enough for some anti-CSP scripts
- `USER_SCRIPT` world cannot access page JS variables directly
- Some `@match` patterns may not be directly convertible to chrome.userScripts formats

### Gaps vs MV2

| Feature | MV2 (Content Scripts) | MV3 (userScripts) | Impact |
|---|---|---|---|
| `document_start` timing | True page start | May miss some early events | Scripts depending on very early injection |
| MAIN world access | Available via `<script>` injection | Available via `world: 'MAIN'` | Same capability |
| Dynamic script updating | Requires page reload | Requires page reload | Same limitation |
| Per-match include/exclude | Manual in content script | Native pattern matching | Improved in MV3 |
| `@connect` enforcement | Manual | Enforced via SW handler | Improved in MV3 |

## GM API Coverage

### Phase 0

| API | Status | Notes |
|---|---|---|
| `GM_getValue` | Implemented | chrome.storage.local with script namespace, tested |
| `GM_setValue` | Implemented | JSON serializable values, tested |
| `GM_deleteValue` | Implemented | Tested |
| `GM_listValues` | Implemented | Tested |
| `GM_addStyle` | Implemented | Direct page DOM injection |
| `GM_xmlhttpRequest` | Implemented | GET/POST with connect enforcement; headers not fully tested |
| `GM_registerMenuCommand` | Basic | Registered via messaging; context menu UI not yet visible |
| `GM_notification` | Implemented | chrome.notifications.create, basic type |
| `GM_openInTab` | Implemented | chrome.tabs.create |
| `GM_setClipboard` | Implemented | navigator.clipboard + execCommand fallback |
| `GM_download` | Implemented | chrome.downloads.download, saveAs:false |
| `GM_getResourceText` | Implemented | Fetches @resource URLs, http/https only |
| `GM_addElement` | Implemented | Pure DOM manipulation with attribute/event support |

### Not Yet Implemented

- `GM_info`
- `GM_log`
- `GM_getResourceURL`
- `GM_cookie`
- `GM_webRequest`

## Unit Test Coverage (Phase 0)

| Module | Tests | Status |
|---|---|---|
| metadata.ts | 15 | All passing |
| storage.ts | 12 | All passing |
| matcher.ts | 15 | All passing |
| **Total** | **42** | **All passing** |

## Service Worker Limitations

- SW can be terminated at any time; state persisted to chrome.storage.local
- No DOM access in SW
- `chrome.storage.local` is the primary persistence mechanism
- Long-running operations may be interrupted

## Permission Model

- `host_permissions: ["http://*/*", "https://*/*"]` is broad
- Future versions should support dynamic, per-script host permission requests
- `@connect` enforcement now active in GM_xmlhttpRequest handler
