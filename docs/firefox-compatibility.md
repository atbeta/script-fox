# Firefox Compatibility Notes

## Status

ScriptFox has preliminary Firefox MV3 support. Firefox's Manifest V3 implementation differs from Chrome's in several key areas, particularly around the `userScripts` API.

## Build

```bash
npm run build:firefox       # Build to dist-firefox/
npm run release:firefox      # Build + zip
```

The Firefox build uses a separate manifest (`public/manifest-firefox.json`) with:
- `browser_specific_settings.gecko` — Firefox extension ID and min version
- Same permissions and host_permissions as Chrome

## API Differences

### Runtime Messaging

| API | Chrome | Firefox |
|---|---|---|
| `runtime.sendMessage` | Callback: `(msg, cb)` | Promise: `(msg)` returns Promise |
| `runtime.onMessage` | `sendResponse` callback | Return value / Promise |

ScriptFox uses a browser API abstraction layer (`src/shared/browser-api.ts`) that handles both:
- Detects `browser` global (Firefox) vs `chrome` global (Chrome/Edge)
- Normalizes `sendMessage` to Promise-based
- Normalizes `onMessage` listeners

### userScripts API

| Feature | Chrome | Firefox |
|---|---|---|
| API namespace | `chrome.userScripts` | `browser.userScripts` |
| Return values | Promises | Promises |
| `register()` options | Same basic shape | May differ slightly |
| `world` support | `MAIN` / `USER_SCRIPT` | Limited support |
| `user_scripts` manifest key | Required | May not be required |

### Known Firefox Limitations

1. **userScripts availability** — Firefox's `userScripts` API may not be fully available in all versions. Check `about:config` for `extensions.userScripts.enabled`.

2. **World isolation** — Firefox may not support `MAIN` world via `userScripts`. Scripts with `@grant none` may not run in the page context.

3. **service_worker persistence** — Firefox may terminate service workers differently than Chrome, potentially affecting update checking and message handling.

4. **alarms API** — May have different minimum intervals in Firefox.

5. **storage.local** — Uses the same API but storage quotas may differ.

## Testing

1. Build the Firefox version:
   ```bash
   npm run build:firefox
   ```

2. Load in Firefox:
   - Navigate to `about:debugging#/runtime/this-firefox`
   - Click "Load Temporary Add-on"
   - Select `dist-firefox/manifest.json`

3. Verify:
   - Extension icon appears in toolbar
   - Clicking opens popup
   - Options page opens
   - Install a test script from the Install tab
   - Script runs on matching pages

## Capability Gap Summary

| Capability | Chrome/Edge | Firefox |
|---|---|---|
| Script installation | Supported | Supported |
| Script execution | Supported | Partial — depends on userScripts API availability |
| GM storage API | Supported | Supported |
| GM_addStyle | Supported | Supported |
| GM_xmlhttpRequest | Supported | Supported |
| Auto-update checks | Supported | Supported |
| MAIN world injection | Supported | May not work |
| Popup / Dashboard | Supported | Supported |

## References

- [Firefox Manifest V3 migration guide](https://extensionworkshop.com/documentation/develop/manifest-v3-migration-guide/)
- [MDN userScripts API](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/userScripts)
- [Firefox extension workshop](https://extensionworkshop.com/)
