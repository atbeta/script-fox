import type { Completion, CompletionResult } from '@codemirror/autocomplete';

interface APISpec {
  name: string;
  params: string;
  detail: string;
  info: string;
}

const GM_APIS: APISpec[] = [
  { name: 'GM_getValue', params: '(key, defaultValue?)', detail: 'Promise<any>', info: 'Get a stored value by key. Returns defaultValue if key does not exist.' },
  { name: 'GM_setValue', params: '(key, value)', detail: 'Promise<void>', info: 'Store a value by key. Values are scoped per script.' },
  { name: 'GM_deleteValue', params: '(key)', detail: 'Promise<void>', info: 'Delete a stored value by key.' },
  { name: 'GM_listValues', params: '()', detail: 'Promise<string[]>', info: 'List all stored keys for this script.' },
  { name: 'GM_addStyle', params: '(css)', detail: 'void', info: 'Add CSS to the page. Returns the style element.' },
  { name: 'GM_xmlhttpRequest', params: '(details)', detail: 'Promise<GMXHR>', info: 'Make a cross-origin HTTP request. details: { method, url, headers?, data?, onload?, onerror? }' },
  { name: 'GM_registerMenuCommand', params: '(name, callback)', detail: 'void', info: 'Register a menu command shown in the popup.' },
  { name: 'GM_notification', params: '(details)', detail: 'void', info: 'Show a system notification. details: { text, title?, image? } or a string.' },
  { name: 'GM_openInTab', params: '(url, options?)', detail: 'void', info: 'Open a URL in a new browser tab. options: { active? }' },
  { name: 'GM_setClipboard', params: '(text, type?)', detail: 'void', info: 'Copy text to the clipboard. type: "text" (default).' },
  { name: 'GM_download', params: '(details)', detail: 'void', info: 'Download a file. details: { url, name? } or a string URL.' },
  { name: 'GM_getResourceText', params: '(name)', detail: 'Promise<string>', info: 'Get the text content of a @resource defined in metadata.' },
  { name: 'GM_addElement', params: '(parent, tag, attributes?)', detail: 'HTMLElement', info: 'Create and append a DOM element. parent: selector string or element.' },
];

const GME_UI_APIS: APISpec[] = [
  { name: 'GME_ui.toast', params: '(message)', detail: 'void', info: 'Show a temporary toast notification on the page.' },
  { name: 'GME_ui.panel', params: '(options)', detail: 'Promise<Panel>', info: 'Open a side panel. options: { title, position?, width? }' },
  { name: 'GME_ui.modal', params: '(options)', detail: 'Promise<Modal>', info: 'Open a modal dialog. options: { title, content }' },
  { name: 'GME_ui.form', params: '(options)', detail: 'Promise<object>', info: 'Open a form dialog. options: { title, fields: [{key, label, type}] }' },
  { name: 'GME_ui.floatingButton', params: '(options)', detail: 'void', info: 'Add a floating action button to the page. options: { label, onClick }' },
];

const GME_AI_APIS: APISpec[] = [
  { name: 'GME_ai.summarize', params: '(options)', detail: 'Promise<string>', info: 'Ask AI to summarize text. options: { text, maxWords? }' },
  { name: 'GME_ai.extract', params: '(options)', detail: 'Promise<object>', info: 'Ask AI to extract structured data. options: { text, schema }' },
  { name: 'GME_ai.classify', params: '(options)', detail: 'Promise<string>', info: 'Ask AI to classify text. options: { text, labels }' },
];

const ALL_APIS = [...GM_APIS, ...GME_UI_APIS, ...GME_AI_APIS];

const META_KEYS: APISpec[] = [
  { name: '@name', params: ' <name>', detail: 'string', info: 'Script name (required).' },
  { name: '@namespace', params: ' <url>', detail: 'string', info: 'Script namespace URL.' },
  { name: '@version', params: ' <version>', detail: 'string', info: 'Script version (semver).' },
  { name: '@description', params: ' <text>', detail: 'string', info: 'Short description of the script.' },
  { name: '@match', params: ' <pattern>', detail: 'string', info: 'Match pattern for script activation (e.g. *://*.example.com/*).' },
  { name: '@include', params: ' <pattern>', detail: 'string', info: 'Glob or regex pattern for script activation.' },
  { name: '@exclude', params: ' <pattern>', detail: 'string', info: 'Glob or regex pattern to exclude from activation.' },
  { name: '@grant', params: ' <api>', detail: 'string', info: 'Request a GM/GME API. Use "none" for no special permissions.' },
  { name: '@connect', params: ' <domain>', detail: 'string', info: 'Domain allowed for GM_xmlhttpRequest.' },
  { name: '@require', params: ' <url>', detail: 'string', info: 'External script dependency URL.' },
  { name: '@resource', params: ' <name> <url>', detail: 'string', info: 'External resource (name and URL).' },
  { name: '@run-at', params: ' <timing>', detail: 'string', info: 'Injection timing: document-start, document-end, document-idle.' },
  { name: '@updateURL', params: ' <url>', detail: 'string', info: 'URL to check for script updates.' },
  { name: '@downloadURL', params: ' <url>', detail: 'string', info: 'URL to download the script.' },
  { name: '@icon', params: ' <url>', detail: 'string', info: 'Script icon URL.' },
  { name: '@noframes', params: '', detail: 'flag', info: 'Prevent script from running in iframes.' },
  { name: '@antifeature', params: ' <type> <desc>', detail: 'string', info: 'Declare a feature that may affect user experience.' },
];

function toCompletion(api: APISpec): Completion {
  const type = api.name.startsWith('@') ? 'keyword' : 'function';
  return {
    label: api.name,
    type,
    detail: api.detail,
    info: () => {
      const div = document.createElement('div');
      div.style.padding = '8px 12px';
      div.style.maxWidth = '340px';
      div.style.fontSize = '13px';
      div.style.lineHeight = '1.6';
      div.innerHTML = `<strong style="font-family: monospace">${api.name}${api.params}</strong><br><span style="color: var(--color-text-secondary)">→ ${api.detail}</span><br><span style="color: var(--color-text-muted); font-size: 12px">${api.info}</span>`;
      return div;
    },
  };
}

export function gmCompletions(context: { matchBefore: (pattern: RegExp) => { text: string; from: number; to: number } | null }): CompletionResult | null {
  const word = context.matchBefore(/(?:@|GM_|GME_)\w*/);
  if (!word) return null;

  let completions: Completion[];
  if (word.text.startsWith('@')) {
    completions = META_KEYS.filter(k => k.name.startsWith(word.text)).map(toCompletion);
  } else {
    completions = ALL_APIS.filter(k => k.name.startsWith(word.text)).map(toCompletion);
  }
  if (completions.length === 0) return null;

  return { from: word.from, options: completions };
}
