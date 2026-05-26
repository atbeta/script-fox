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
| `@connect` enforcement | No built-in | No built-in | Manual enforcement needed |

## GM API Coverage

### MVP (Phase 0-1)

| API | Status | Notes |
|---|---|---|
| `GM_getValue` | Implemented | chrome.storage.local with script namespace |
| `GM_setValue` | Implemented | JSON serializable values |
| `GM_deleteValue` | Implemented | - |
| `GM_listValues` | Implemented | - |
| `GM_addStyle` | Implemented | Direct page DOM injection |
| `GM_xmlhttpRequest` | Basic | GET/POST with response text; headers, binary not fully supported |
| `GM_registerMenuCommand` | Stub | Registered via messaging; no context menu visible yet |

### Not Yet Implemented

- `GM_notification`
- `GM_openInTab`
- `GM_setClipboard`
- `GM_getResourceText`
- `GM_getResourceURL`
- `GM_info`
- `GM_log`

## Service Worker Limitations

- SW can be terminated at any time; state must be persisted
- No DOM access in SW
- `chrome.storage.local` is the primary persistence mechanism
- Long-running operations may be interrupted

## Permission Model

- `host_permissions: ["http://*/*", "https://*/*"]` is broad
- Future versions should support dynamic, per-script host permission requests
- `@connect` enforcement not yet implemented (scripts can request any URL)
