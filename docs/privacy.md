# Privacy Policy for ScriptFox

*Last updated: 2026-05-27*

ScriptFox is a browser extension that manages user scripts. This privacy policy explains what data ScriptFox handles and how it is used.

## Data Storage

**All data is stored locally on your device.** ScriptFox does not transmit any personal data to external servers except as described below.

### What is stored locally

- **User script source code** — The JavaScript code you install or write, stored in `chrome.storage.local`
- **Script metadata** — Name, version, description, URL match patterns, permissions (grants), and update URLs
- **Script configuration** — Enable/disable state, installation date, update history
- **GM API values** — Data saved by scripts using `GM_getValue`/`GM_setValue`, stored per-script in `chrome.storage.local`

### Where data is stored

All data is stored using the browser's `chrome.storage.local` API. This data remains on your device and is subject to Chrome's own storage limits and policies.

## Network Requests

### Script updates

If a user script specifies an `@updateURL` in its metadata, ScriptFox will periodically fetch that URL to check for newer versions. The update URL is set by the script author.

### GM_xmlhttpRequest

Scripts may make network requests using the `GM_xmlhttpRequest` API. These requests are:
- Initiated only by user scripts you have installed
- Restricted to domains listed in the script's `@connect` metadata
- Proxied through the extension's service worker

ScriptFox does not monitor, log, or transmit the content of these requests.

## Third-Party Services

ScriptFox does not integrate with or send data to any third-party analytics, advertising, or tracking services.

## Permissions

ScriptFox requests the following permissions:

| Permission | Purpose |
|---|---|
| `storage` | Save scripts and their data locally |
| `userScripts` | Register and execute user scripts on matching websites |
| `scripting` | Fallback script injection mechanism |
| `alarms` | Periodic update checks |
| `host_permissions` | Allow scripts to run on any website as specified by script metadata (`@match` rules). Uses the `<all_urls>` pattern to support arbitrary user scripts. |

## Data Removal

Uninstalling the ScriptFox extension will remove all locally stored scripts and data. You can also delete individual scripts or clear all data from within the extension's Settings tab.

## Changes

If this privacy policy changes, the updated version will be included with new releases of the extension.

## Contact

For questions about this privacy policy, please open an issue on the project's GitHub repository.
