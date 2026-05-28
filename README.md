# ScriptFox

A modern **Manifest V3-first** userscript manager for Chrome and Edge. Install, edit, debug, and manage userscripts — with built-in AI assistance, a powerful editor, and a clean UI.

## Features

- **MV3 Native** — Built on Chrome's `userScripts` API for reliable injection
- **Script Management** — Install, enable/disable, edit, update, and delete userscripts
- **Code Editor** — Built-in CodeMirror 6 with API completion, metadata editor, bracket matching
- **AI Assistant** — Safety analysis, code explanation, bug fixing, metadata generation, TM script conversion. Supports Chrome Gemini Nano (free on-device), OpenAI, Anthropic
- **Security** — Permission risk assessment, `@connect` enforcement, AI-powered safety check
- **Runtime Debug** — Activity timeline showing XHR, storage, errors per script
- **Auto Updates** — Automatic update checking for scripts with `@updateURL`
- **Import/Export** — JSON backup/restore, GitHub Gist cloud sync
- **Greasy Fork Integration** — Right-click install, auto-detect scripts on Greasy Fork pages
- **Dark Mode** — Automatic light/dark theme with sidebar navigation

## Supported GM APIs

| API | Status |
|---|---|
| `GM_getValue` / `GM_setValue` / `GM_deleteValue` / `GM_listValues` | Supported |
| `GM_addStyle` | Supported |
| `GM_xmlhttpRequest` | Supported (GET/POST, `@connect` enforced) |
| `GM_registerMenuCommand` | Supported |
| `GM_notification` | Supported |
| `GM_openInTab` | Supported |
| `GM_setClipboard` | Supported |
| `GM_download` | Supported |
| `GM_getResourceText` | Supported |
| `GM_addElement` | Supported |
| `@require` | Supported (fetched at install time) |

## GME_ Extended APIs

| API | Status |
|---|---|
| `GME_ui.toast` / `GME_ui.panel` / `GME_ui.modal` | Supported |
| `GME_ui.form` / `GME_ui.floatingButton` | Supported |
| `GME_ai.summarize` / `GME_ai.extract` / `GME_ai.classify` | Supported |

## Supported Metadata

`@name`, `@namespace`, `@version`, `@description`, `@match`, `@include`, `@exclude`, `@grant`, `@connect`, `@run-at`, `@require`, `@resource`, `@icon`, `@updateURL`, `@downloadURL`, `@homepageURL`, `@noframes`

## Installation

### Developer Mode

1. Clone and build:
   ```bash
   git clone https://github.com/scriptfox/scriptfox.git
   cd scriptfox
   npm install
   npm run build
   ```
2. Open Chrome → `chrome://extensions` → Developer mode → Load unpacked → select `dist/`

### Requirements

- Chrome 120+ or Edge 120+
- For `chrome.userScripts` API: enable `chrome://flags/#user-scripts-extension`

## Development

```bash
npm install          # Install dependencies
npm run build        # Chrome/Edge build to dist/
npm run build:firefox # Firefox build to dist-firefox/
npm test             # Unit tests (vitest)
npm run lint         # TypeScript type checking
npm run release      # Build + zip for Chrome Web Store
```

## Tech Stack

| Layer | Technology |
|---|---|
| Extension | Manifest V3 |
| Runtime | `chrome.userScripts` API |
| UI | Preact + Signals |
| Editor | CodeMirror 6 + autocomplete |
| AI | Chrome Prompt API / OpenAI / Anthropic |
| Build | Vite + TypeScript |
| Tests | Vitest |

## License

MIT
