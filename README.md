# ScriptFox

A modern **Manifest V3-first** userscript manager for Chrome and Edge. Install, edit, and manage userscripts from Greasy Fork and other sources — with a clean, modern UI and full MV3 compatibility.

## Features

- **MV3 Native** — Built on Chrome's `userScripts` API for reliable injection
- **Script Management** — Install, enable/disable, edit, update, and delete userscripts
- **Code Editor** — Built-in CodeMirror 6 editor with syntax highlighting, search, undo/redo
- **Security** — Permission risk assessment at install time, `@connect` enforcement for network requests
- **Auto Updates** — Automatic update checking for scripts with `@updateURL`
- **Import/Export** — Backup and restore all scripts as JSON
- **Dark Mode** — Automatic light/dark theme based on system preference

## Supported GM APIs

| API | Status |
|---|---|
| `GM_getValue` / `GM_setValue` / `GM_deleteValue` / `GM_listValues` | Supported |
| `GM_addStyle` | Supported |
| `GM_xmlhttpRequest` | Supported (GET/POST, `@connect` enforced) |
| `GM_registerMenuCommand` | Basic support |

## Supported Metadata

`@name`, `@namespace`, `@version`, `@description`, `@match`, `@include`, `@exclude`, `@grant`, `@connect`, `@run-at`, `@require`, `@resource`, `@icon`, `@updateURL`, `@downloadURL`, `@homepageURL`, `@noframes`

## Installation

### Chrome Web Store / Edge Add-ons

*Coming soon — pending store review.*

### Developer Mode

1. Clone the repository:
   ```bash
   git clone https://github.com/your-org/scriptfox.git
   cd scriptfox
   npm install
   npm run build
   ```
2. Open Chrome and navigate to `chrome://extensions`
3. Enable **Developer mode** (top right)
4. Click **Load unpacked** and select the `dist/` directory

### Requirements

- Chrome 120+ or Edge 120+
- `chrome.userScripts` API support (Developer mode required until published)

## Development

```bash
npm install          # Install dependencies
npm run dev          # Start development server (Vite HMR)
npm run build        # Production build to dist/
npm test             # Run unit tests (vitest)
npm run lint         # TypeScript type checking
```

## Architecture

```
MV3 Extension
├── Service Worker    — Script registry, updates, GM API proxy, storage
├── UserScript Runtime — Metadata parser, match engine, GM API shim
├── Popup UI          — Current tab scripts, enable/disable
└── Dashboard UI      — Script list, editor, install, settings, import/export
```

## Tech Stack

| Layer | Technology |
|---|---|
| Extension | Manifest V3 |
| Runtime | `chrome.userScripts` API |
| UI | Preact + Signals |
| Editor | CodeMirror 6 |
| Build | Vite + TypeScript |
| Storage | `chrome.storage.local` |
| Tests | Vitest |

## Known Limitations

- `document_start` injection timing may not be as early as MV2 content scripts
- `USER_SCRIPT` isolated world cannot access page JavaScript variables — use `@grant none` for MAIN world access
- `GM_xmlhttpRequest` does not support binary response types
- Some advanced GM APIs (`GM_notification`, `GM_openInTab`, etc.) are not yet implemented

## Compatibility

See [docs/compatibility.md](docs/compatibility.md) for detailed compatibility tracking and [docs/mv3-boundaries.md](docs/mv3-boundaries.md) for MV3 capability boundaries.

## License

MIT — See [LICENSE](LICENSE)

---

**ScriptFox** is inspired by Violentmonkey and built from the ground up for the MV3 era.
