# ScriptFox Compatibility Report

## Test Environment

| Field | Value |
|---|---|
| Browser | Google Chrome |
| Browser Version | 120+ (MV3 required) |
| OS | TBD |
| ScriptFox Version | 0.1.0 |
| Test Date | TBD |

## Result Grades

| Grade | Definition |
|---|---|
| Working | Main functionality works, no noticeable issues |
| Mostly Working | Main functionality works, minor degradation |
| Partially Working | Only partial core functionality works |
| Not Working | Cannot run or core functionality fails |
| N/A | Script outdated or target website inaccessible |

---

## Phase 0 Built-in Test Scripts

| # | Script | Run-At | Target | Result | Notes |
|---|--------|--------|--------|--------|-------|
| 1 | DOM Injection Check | document-end | *://*/* | - | Verifies basic injection and DOM marker |
| 2 | GM Storage API Test | (default) | *://*/* | - | Tests get/set/delete/listValues via bridge |
| 3 | GM_addStyle Test | (default) | *://*/* | - | Tests CSS injection into page |
| 4 | Run-At Timing Test | document-start | *://*/* | - | Measures injection timing |
| 5 | GM_xmlhttpRequest Test | (default) | *://*/* | - | Tests GET/POST to httpbin.org |
| 6 | Run-At document-idle Test | document-idle | *://*/* | - | Verifies idle injection timing |

---

## Phase 0 Architecture Verification

| Capability | Status | Notes |
|---|---|---|
| chrome.userScripts registration | Implemented | Script registered via userScripts API |
| MAIN world injection | Implemented | Via `world: 'MAIN'` for no-grant scripts |
| USER_SCRIPT world injection | Implemented | Isolated world for granted scripts |
| Service worker persistence | Implemented | chrome.storage.local with restore on startup |
| Message bridge (content ↔ SW) | Implemented | chrome.runtime.sendMessage with typed protocol |
| Metadata parsing | Implemented | Full Tampermonkey compatibility |
| URL matching engine | Implemented | Glob and regex pattern support |

---

## Real Script Compatibility (20 Scripts - Phase 0)

| # | Script Name | Source | Test Site | Capabilities | Result | Failure Reason | MV3 Limit | Fixable |
|---|-------------|--------|-----------|-------------|--------|----------------|-----------|---------|
| 1 | - | - | - | - | - | - | - | - |
| 2 | - | - | - | - | - | - | - | - |
| 3 | - | - | - | - | - | - | - | - |
| 4 | - | - | - | - | - | - | - | - |
| 5 | - | - | - | - | - | - | - | - |
| 6 | - | - | - | - | - | - | - | - |
| 7 | - | - | - | - | - | - | - | - |
| 8 | - | - | - | - | - | - | - | - |
| 9 | - | - | - | - | - | - | - | - |
| 10 | - | - | - | - | - | - | - | - |
| 11 | - | - | - | - | - | - | - | - |
| 12 | - | - | - | - | - | - | - | - |
| 13 | - | - | - | - | - | - | - | - |
| 14 | - | - | - | - | - | - | - | - |
| 15 | - | - | - | - | - | - | - | - |
| 16 | - | - | - | - | - | - | - | - |
| 17 | - | - | - | - | - | - | - | - |
| 18 | - | - | - | - | - | - | - | - |
| 19 | - | - | - | - | - | - | - | - |
| 20 | - | - | - | - | - | - | - | - |

## Summary

- Working: 0/0
- Mostly Working: 0/0
- Partially Working: 0/0
- Not Working: 0/0
- N/A: 0/0
