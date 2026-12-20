export interface ScriptMeta {
  name: string;
  namespace?: string;
  version?: string;
  description?: string;
  match: string[];
  include: string[];
  exclude: string[];
  grant: string[];
  connect: string[];
  runAt: 'document-start' | 'document-end' | 'document-idle';
  require: string[];
  resource: Record<string, string>;
  updateURL?: string;
  downloadURL?: string;
  homepageURL?: string;
  icon?: string;
  noframes?: boolean;
  raw: Record<string, string | string[]>;
}

export interface StoredScript {
  id: string;
  name: string;
  namespace?: string;
  version?: string;
  description?: string;
  code: string;
  meta: ScriptMeta;
  enabled: boolean;
  installedAt: number;
  updatedAt: number;
  updateUrl?: string;
  source?: string;
  /** User-added exclude patterns (per-site pause etc). Merged with meta.exclude
      at match/registration time; survives script updates. */
  userExcludes?: string[];
}

export interface RuntimeScript {
  id: string;
  name: string;
  meta: ScriptMeta;
  enabled: boolean;
  /** true when the script would match this page but is paused here via userExcludes */
  siteExcluded?: boolean;
}

export type GMESettingType = 'boolean' | 'number' | 'text' | 'select' | 'color';

export interface GMESettingOption {
  value: string;
  label?: string;
}

export interface GMESettingField {
  type: GMESettingType;
  label?: string;
  description?: string;
  default?: unknown;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  options?: Array<string | GMESettingOption>;
}

export type GMESettingsSchema = Record<string, GMESettingField>;

export type GMApiName =
  | 'GM_getValue'
  | 'GM_setValue'
  | 'GM_deleteValue'
  | 'GM_listValues'
  | 'GM_addStyle'
  | 'GM_xmlhttpRequest'
  | 'GM_registerMenuCommand';

export interface GMValueRequest {
  type: 'gm:get' | 'gm:set' | 'gm:delete' | 'gm:list';
  scriptId: string;
  key?: string;
  value?: unknown;
}

export interface GMValueResponse {
  success: boolean;
  key?: string;
  value?: unknown;
  keys?: string[];
  error?: string;
}

export interface GMXhrRequest {
  type: 'gm:xhr';
  scriptId: string;
  method: string;
  url: string;
  headers?: Record<string, string>;
  data?: string;
  timeout?: number;
  responseType?: string;
}

export interface GMXhrResponse {
  success: boolean;
  status?: number;
  statusText?: string;
  responseText?: string;
  responseHeaders?: string;
  error?: string;
}

export interface GMMenuRequest {
  type: 'gm:register-menu';
  scriptId: string;
  key?: string;
  value?: unknown;
}

export type BackgroundMessage =
  | { type: 'get:scripts' }
  | { type: 'get:tab-scripts'; tabId: number; url: string }
  | { type: 'toggle:script'; scriptId: string; enabled: boolean }
  | { type: 'install:script'; code: string }
  | { type: 'preview:script'; code: string }
  | { type: 'delete:script'; scriptId: string }
  | { type: 'update:script'; scriptId: string; code: string }
  | { type: 'export:scripts'; format: 'json' }
  | { type: 'import:scripts'; data: string; strategy: 'merge' | 'replace' }
  | { type: 'inject:fallback' }
  | { type: 'gme:define-settings'; scriptId: string; schema: GMESettingsSchema }
  | { type: 'gme:get-settings-schema'; scriptId: string }
  | { type: 'site:set-excluded'; scriptId: string; pattern: string; excluded: boolean }
  | { type: 'get:menu-commands'; tabId: number }
  | { type: 'trigger:menu-command'; tabId: number; commandName: string }
  | GMValueRequest
  | GMXhrRequest
  | GMMenuRequest
  | GMNotificationRequest
  | GMOpenTabRequest
  | GMResourceRequest
  | GMDownloadRequest
  | AIAnalyzeRequest
  | DebugEventsRequest
  | DebugClearRequest
  | AIActionRequest;

export interface AIActionRequest {
  type: 'ai:summarize' | 'ai:extract' | 'ai:classify';
  scriptId: string;
  text: string;
  maxWords?: number;
  schema?: Record<string, string>;
  labels?: string[];
}

export interface DebugEventsRequest {
  type: 'debug:get-events';
  scriptId?: string;
}

export interface DebugClearRequest {
  type: 'debug:clear-events';
  scriptId?: string;
}

export interface AIAnalyzeRequest {
  type: 'ai:analyze';
  action: 'safety' | 'explain' | 'fix' | 'gen-meta' | 'convert-tm';
  code: string;
  context?: string;
}

export interface GMNotificationRequest {
  type: 'gm:notification';
  scriptId: string;
  text: string;
  title?: string;
  image?: string;
}

export interface GMOpenTabRequest {
  type: 'gm:open-tab';
  scriptId: string;
  url: string;
  active?: boolean;
}

export interface GMResourceRequest {
  type: 'gm:resource';
  scriptId: string;
  name: string;
}

export interface GMDownloadRequest {
  type: 'gm:download';
  scriptId: string;
  url: string;
  name?: string;
}

export type BackgroundResponse<T = unknown> = {
  success: boolean;
  data?: T;
  error?: string;
  key?: string;
  value?: unknown;
  keys?: string[];
  status?: number;
  statusText?: string;
  responseText?: string;
  responseHeaders?: string;
};
