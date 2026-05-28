# ScriptFox Compatibility Report

## Test Environment

| Field | Value |
|---|---|
| Browser | Google Chrome |
| Chrome Version | TBD |
| ScriptFox Version | 0.1.0-beta |
| Test Date | TBD |

## Result Grades

| Grade | Definition |
|---|---|
| ✅ Working | Main functionality works, no issues |
| ⚠️ Mostly Working | Main functionality works, minor degradation |
| 🔶 Partial | Only partial core functionality works |
| ❌ Not Working | Cannot run or core functionality fails |
| N/A | Script outdated or target site inaccessible |

---

## Phase 0 Built-in Test Scripts

| # | Script | Result | Notes |
|---|--------|--------|-------|
| 1 | DOM Injection Check | ✅ | Works on all pages |
| 2 | GM Storage API Test | ✅ | get/set/delete/list |
| 3 | GM_addStyle Test | ✅ | CSS injection |
| 4 | Run-At Timing Test | ✅ | Measures timing |
| 5 | GM_xmlhttpRequest Test | ⚠️ | Needs AI config |
| 6 | Run-At Idle Test | ✅ | Idle injection |
| 7 | GME_ui SDK Test | ✅ | Toast/panel/modal/form/fab |
| 8 | GME_ai SDK Test | ⚠️ | Needs AI config |

---

## Real Script Compatibility (Phase 1 — 20 Scripts)

| # | Script Name | Source | Test Site | Capabilities | Result | Failure Reason | MV3 Limit | Fixable |
|---|-------------|--------|-----------|-------------|--------|----------------|-----------|---------|
| 1 | | Greasy Fork | | | | | | |
| 2 | | Greasy Fork | | | | | | |
| 3 | | Greasy Fork | | | | | | |
| 4 | | Greasy Fork | | | | | | |
| 5 | | Greasy Fork | | | | | | |
| 6 | | Greasy Fork | | | | | | |
| 7 | | Greasy Fork | | | | | | |
| 8 | | Greasy Fork | | | | | | |
| 9 | | Greasy Fork | | | | | | |
| 10 | | Greasy Fork | | | | | | |
| 11 | | Greasy Fork | | | | | | |
| 12 | | Greasy Fork | | | | | | |
| 13 | | Greasy Fork | | | | | | |
| 14 | | Greasy Fork | | | | | | |
| 15 | | Greasy Fork | | | | | | |
| 16 | | Greasy Fork | | | | | | |
| 17 | | Greasy Fork | | | | | | |
| 18 | | Greasy Fork | | | | | | |
| 19 | | Greasy Fork | | | | | | |
| 20 | | Greasy Fork | | | | | | |

## Failure Classification

| Category | Symbol | Description |
|---|---|---|
| MV3 Injection Timing | `[timing]` | `document_start` not early enough |
| World Isolation | `[world]` | USER_SCRIPT cannot access page JS variables |
| Missing GM API | `[api]` | GM_* API not implemented |
| Permission | `[perm]` | @connect or host permission not granted |
| Metadata | `[meta]` | @match/@include patterns cannot convert to MV3 |
| Script Outdated | `[old]` | Script code has bugs or target site changed |
| @require failed | `[req]` | @require dependency fetch failed |
| PostMessage | `[msg]` | Communication relay issue |

## Summary

- ✅ Working: /20
- ⚠️ Mostly Working: /20
- 🔶 Partial: /20
- ❌ Not Working: /20
- N/A: /20
