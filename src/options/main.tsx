import { render } from 'preact';
import '../styles/theme.css';
import { signal, computed, useSignal } from '@preact/signals';
import { sendMessage } from '../shared/messaging';
import type { StoredScript, ScriptMeta } from '../shared/types';
import { useEffect } from 'preact/hooks';
import { getTestScriptList, getTestScript } from '../runtime/test-scripts';
import { parseMetadataDetailed, type ParseWarning } from '../runtime/metadata';
import { CodeEditor } from './CodeEditor';
import { MetadataPreview } from './MetadataPreview';
import { Dialog } from './Dialog';
import { MetadataEditor } from './editor/MetadataEditor';
import { ActivityPanel } from './editor/ActivityPanel';
import { ScriptSettingsPanel } from './editor/ScriptSettingsPanel';
import { StoragePanel } from './editor/StoragePanel';
import { BrandMark } from '../shared/BrandMark';
import {
  IconEdit, IconTrash, IconPlus, IconChevronLeft,
  IconTags, IconActivity, IconSave, IconX, IconSparkles,
  IconList, IconCheckCircle, IconPauseCircle, IconSliders, IconDatabase,
} from '../shared/icons';
import { t, locale, initLocale, setLocalePreference, localePreference, tDomainCount, type LocalePreference } from '../shared/i18n';
import { showToast } from '../shared/toast';
import { ToastHost } from './Toast';
import { initTheme, setThemePreference, themePreference, type ThemePreference } from '../shared/theme';

const scripts = signal<StoredScript[]>([]);
const error = signal('');
const loading = signal(true);
const route = signal<'scripts' | 'install' | 'settings'>('scripts');
const editingScriptId = signal<string | null>(null);
const searchQuery = signal('');
const filterStatus = signal<'all' | 'enabled' | 'disabled'>('all');
type SortKey = 'name' | 'updated' | 'installed';
const sortBy = signal<SortKey>('name');
const SORT_KEY = 'sf_sort';
const deleteTarget = signal<StoredScript | null>(null);
const confirmDialog = signal<{
  title: string; message: string; danger?: boolean; onConfirm: () => void | Promise<void>;
} | null>(null);

function askConfirm(title: string, message: string, onConfirm: () => void | Promise<void>, danger?: boolean) {
  confirmDialog.value = { title, message, onConfirm, danger };
}

const filteredScripts = computed(() => {
  const q = searchQuery.value.toLowerCase();
  let list = scripts.value;
  if (filterStatus.value === 'enabled') list = list.filter(s => s.enabled);
  if (filterStatus.value === 'disabled') list = list.filter(s => !s.enabled);
  if (q) {
    list = list.filter(s =>
      s.name.toLowerCase().includes(q) || (s.meta.description || '').toLowerCase().includes(q) || s.meta.namespace?.toLowerCase().includes(q)
    );
  }
  const sorted = [...list];
  if (sortBy.value === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name));
  else if (sortBy.value === 'updated') sorted.sort((a, b) => b.updatedAt - a.updatedAt);
  else if (sortBy.value === 'installed') sorted.sort((a, b) => b.installedAt - a.installedAt);
  return sorted;
});

async function initSortPreference() {
  try {
    const stored = (await chrome.storage.local.get(SORT_KEY))[SORT_KEY] as SortKey | undefined;
    if (stored === 'name' || stored === 'updated' || stored === 'installed') sortBy.value = stored;
  } catch {}
}

async function changeSort(next: SortKey) {
  sortBy.value = next;
  try { await chrome.storage.local.set({ [SORT_KEY]: next }); } catch {}
}

async function loadScripts() {
  try {
    const res = await sendMessage<StoredScript[]>({ type: 'get:scripts' });
    if (res.success && res.data) scripts.value = res.data;
    else error.value = res.error || t('scripts.loadFailed');
  } catch (e) { error.value = (e as Error).message; }
  finally { loading.value = false; }
}

function Dashboard() {
  useEffect(() => {
    void initLocale(); void initTheme(); loadScripts();
    void initSortPreference();
    if (location.hash === '#install') route.value = 'install';
    else if (location.hash === '#settings') route.value = 'settings';
    else if (location.hash.startsWith('#edit-')) editingScriptId.value = location.hash.slice(6);
  }, []);
  void locale.value;

  const items: Array<{ key: typeof route.value; labelKey: string; icon: any }> = [
    { key: 'scripts', labelKey: 'nav.scripts', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> },
    { key: 'install', labelKey: 'nav.install', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg> },
    { key: 'settings', labelKey: 'nav.settings', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg> },
  ];

  return (
    <div class="app-shell">
      <aside class="sidebar">
        <div class="sidebar-brand">
          <BrandMark size={26} gradId="sf-sidebar-brand" />
          <span class="sidebar-brand__name">{t('app.name')}</span>
        </div>
        <nav class="sidebar-nav">
          {items.map(item => (
            <button key={item.key} type="button"
              class={`sidebar-nav__item ${route.value === item.key ? 'is-active' : ''}`}
              onClick={() => { route.value = item.key; editingScriptId.value = null; }}>
              {item.icon}{t(item.labelKey)}
            </button>
          ))}
        </nav>
        <div class="sidebar-footer">v{__SF_VERSION__}</div>
      </aside>

      <main class="main-content">
        {route.value === 'scripts' && (
          editingScriptId.value ? (
            <EditorPage key={editingScriptId.value} scriptId={editingScriptId.value} scripts={scripts.value} onClose={() => { editingScriptId.value = null; loadScripts(); }} />
          ) : (
            <ScriptsPage scripts={filteredScripts.value} loading={loading.value} error={error.value} searchQuery={searchQuery.value} filterStatus={filterStatus.value} onSearch={(q) => (searchQuery.value = q)} onFilter={(f) => (filterStatus.value = f)} onEdit={(id) => (editingScriptId.value = id)} onRefresh={loadScripts} onGoToInstall={() => (route.value = 'install')} sortBy={sortBy.value} onSort={(s) => void changeSort(s)} />
          )
        )}
        {route.value === 'install' && <InstallPage key={locale.value} onInstalled={loadScripts} />}
        {route.value === 'settings' && <SettingsPage key={locale.value} />}
      </main>

      <ToastHost />

      <Dialog
        open={deleteTarget.value !== null}
        title={t('dialog.deleteTitle')}
        message={t('dialog.deleteMsg', { name: deleteTarget.value?.name ?? '' })}
        confirmLabel={t('dialog.delete')}
        cancelLabel={t('dialog.cancel')}
        danger
        onConfirm={async () => {
          const s = deleteTarget.value; if (!s) return;
          await sendMessage({ type: 'delete:script', scriptId: s.id });
          deleteTarget.value = null;
          loadScripts();
          showToast(t('toast.scriptDeleted'), 'success');
        }}
        onCancel={() => (deleteTarget.value = null)}
      />

      <Dialog
        open={confirmDialog.value !== null}
        title={confirmDialog.value?.title ?? ''}
        message={confirmDialog.value?.message ?? ''}
        confirmLabel={t('dialog.confirm')}
        cancelLabel={t('dialog.cancel')}
        danger={confirmDialog.value?.danger}
        onConfirm={async () => {
          const c = confirmDialog.value;
          confirmDialog.value = null;
          if (c) await c.onConfirm();
        }}
        onCancel={() => (confirmDialog.value = null)}
      />
    </div>
  );
}


function domainLabel(match: string[]): string {
  if (match.some(m => m === '*://*/*' || m === '<all_urls>' || m === 'http*://*/*')) return t('script.allSites');
  return tDomainCount(match.length);
}

function formatRelativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return t('time.justNow');
  if (min < 60) return t('time.minAgo', { n: min });
  const hr = Math.floor(min / 60);
  if (hr < 24) return t('time.hourAgo', { n: hr });
  return t('time.dayAgo', { n: Math.floor(hr / 24) });
}

/* ── Scripts Page ── */
function ScriptsPage({ scripts: list, loading: ld, error: err, searchQuery: sq, filterStatus: fs, onSearch, onFilter, onEdit, onRefresh, onGoToInstall, sortBy: sb, onSort }: {
  scripts: StoredScript[]; loading: boolean; error: string; searchQuery: string; filterStatus: string;
  onSearch: (q: string) => void; onFilter: (f: 'all' | 'enabled' | 'disabled') => void;
  onEdit: (id: string) => void; onRefresh: () => void; onGoToInstall: () => void;
  sortBy: SortKey; onSort: (s: SortKey) => void;
}) {
  void locale.value;
  return (
    <div class="page page-view">
      <div class="page-header">
        <h1 class="page-title">{t('scripts.title')}</h1>
        <div class="page-header__actions">
          <span class="badge badge-neutral badge-count">{list.length}</span>
          <button type="button" class="btn btn-primary btn-icon" onClick={() => {
            const template = `// ==UserScript==
// @name        New Script
// @namespace   scriptfox
// @version     0.1
// @description Describe your script
// @match       *://*/*
// @grant       none
// ==/UserScript==

(function() {
  'use strict';
  console.log('Hello from ScriptFox!');
})();`;
            sendMessage<StoredScript>({ type: 'install:script', code: template }).then(async (res) => {
              if (res.success && res.data) {
                await loadScripts();
                onEdit(res.data.id);
              } else if (res.success) {
                onRefresh();
              }
            });
          }}
            aria-label={t('scripts.newScript')}
            title={t('scripts.newScript')}>
            <IconPlus size={16} />
          </button>
        </div>
      </div>
      <div class="toolbar">
        <div class="search-field">
          <svg class="search-field__icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          <input type="search" value={sq} onInput={(e) => onSearch((e.target as HTMLInputElement).value)} placeholder={t('scripts.search')} />
        </div>
        <div class="segmented" role="group" aria-label={t('scripts.filterGroup')}>
          {([
            { f: 'all' as const, icon: <IconList size={15} /> },
            { f: 'enabled' as const, icon: <IconCheckCircle size={15} /> },
            { f: 'disabled' as const, icon: <IconPauseCircle size={15} /> },
          ]).map(({ f, icon }) => (
            <button key={f} type="button"
              class={`segmented__btn ${fs === f ? 'is-active' : ''}`}
              aria-label={t(`scripts.${f}`)}
              title={t(`scripts.${f}`)}
              onClick={() => onFilter(f)}>{icon}</button>
          ))}
        </div>
        <select class="sort-select" value={sb} aria-label={t('scripts.sortGroup')} title={t('scripts.sortGroup')}
          onChange={(e) => onSort((e.target as HTMLSelectElement).value as SortKey)}>
          <option value="name">{t('scripts.sortName')}</option>
          <option value="updated">{t('scripts.sortUpdated')}</option>
          <option value="installed">{t('scripts.sortInstalled')}</option>
        </select>
      </div>
      {ld ? <div class="loading-placeholder loading-block">{t('scripts.loading')}</div>
      : err ? <div class="alert alert--danger">{err}</div>
      : list.length === 0 ? (
        <div class="empty-state">
          {sq || fs !== 'all' ? (
            <div>
              <p class="text-secondary section-desc">{t('scripts.nomatch')}</p>
              <button type="button" class="btn btn-secondary" onClick={() => { onSearch(''); onFilter('all'); }}>{t('scripts.clearFilter')}</button>
            </div>
          ) : (
            <div>
              <svg class="empty-state__icon" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>
              <h2 class="empty-state__title">{t('scripts.welcomeTitle')}</h2>
              <p class="text-secondary section-desc welcome-desc">{t('scripts.welcomeDesc')}</p>
              <button type="button" class="btn btn-primary" onClick={onGoToInstall}>{t('scripts.installBtn')}</button>
            </div>
          )}
        </div>
      ) : (
        <div class="script-list">
          {list.map((s) => <ScriptCard key={s.id} script={s} onEdit={() => onEdit(s.id)} onRefresh={onRefresh} />)}
        </div>
      )}
    </div>
  );
}

function ScriptCard({ script: s, onEdit, onRefresh }: { script: StoredScript; onEdit: () => void; onRefresh: () => void }) {
  const apiCount = s.meta.grant.filter(g => g !== 'none').length;
  void locale.value;

  return (
    <div class={`script-card ${s.enabled ? 'is-enabled' : ''}`}>
      <div class={`toggle ${s.enabled ? 'active' : ''}`}
        role="switch"
        aria-checked={s.enabled}
        aria-label={t('script.toggle', { name: s.name })}
        onClick={async (e) => {
          e.stopPropagation();
          await sendMessage({ type: 'toggle:script', scriptId: s.id, enabled: !s.enabled });
          onRefresh();
        }}
      />
      <div class="script-card__body" onClick={onEdit} role="button" tabIndex={0}
        aria-label={t('editor.edit') + ' ' + s.name}
        onKeyDown={(e) => { if (e.key === 'Enter') onEdit(); }}>
        <div class="script-card__line1">
          <span class="script-card__title truncate" title={s.name}>{s.name}</span>
          {s.meta.version && <span class="script-card__ver">v{s.meta.version}</span>}
          {!s.enabled && <span class="badge badge-warning">{t('script.paused')}</span>}
        </div>
        {s.meta.description && (
          <div class="script-card__desc" title={s.meta.description}>{s.meta.description}</div>
        )}
      </div>
      <div class="script-card__meta">
        {s.meta.match.length > 0 && (
          <span class="badge badge-info" title={s.meta.match.join('\n')}>{domainLabel(s.meta.match)}</span>
        )}
        {apiCount > 0 && <span class="badge badge-neutral">{t('script.apiCount', { count: apiCount })}</span>}
        <span class="script-card__time" title={new Date(s.updatedAt).toLocaleString()}>{formatRelativeTime(s.updatedAt)}</span>
      </div>
      <div class="script-card__actions">
        <button type="button" class="btn btn-icon btn-ghost" onClick={onEdit}
          aria-label={t('editor.edit')} title={t('editor.edit')}>
          <IconEdit size={15} />
        </button>
        <button type="button" class="btn btn-icon btn-icon--danger"
          aria-label={t('dialog.delete')} title={t('dialog.delete')}
          onClick={() => { deleteTarget.value = s; }}>
          <IconTrash size={15} />
        </button>
      </div>
    </div>
  );
}

/* ── Editor ── */
const AI_ACTION_KEYS: Record<'safety' | 'explain' | 'fix' | 'gen-meta' | 'convert-tm', string> = {
  safety: 'editor.aiSafety',
  explain: 'editor.aiExplain',
  fix: 'editor.aiFix',
  'gen-meta': 'editor.aiGenMeta',
  'convert-tm': 'editor.aiConvert',
};
function EditorPage({ scriptId, scripts: allScripts, onClose }: { scriptId: string; scripts: StoredScript[]; onClose: () => void }) {
  const script = allScripts.find(s => s.id === scriptId);
  if (!script) { onClose(); return null; }
  const code = useSignal(script.code), saveError = useSignal(''), saveSuccess = useSignal(''), saving = useSignal(false);
  const savedCode = useSignal(script.code);
  const aiResult = useSignal(''), aiLoading = useSignal(false), aiError = useSignal('');
  const aiAction = useSignal<'safety' | 'explain' | 'fix' | 'gen-meta' | 'convert-tm'>('safety');
  const showMeta = useSignal(false);
  const showActivity = useSignal(false);
  const showCfg = useSignal(false);
  const showKv = useSignal(false);
  void locale.value;
  const apiCount = script.meta.grant.filter(g => g !== 'none').length;
  const dirty = code.value !== savedCode.value;

  async function save() {
    if (saving.value || !dirty) return;
    saving.value = true; saveError.value = ''; saveSuccess.value = '';
    const res = await sendMessage({ type: 'update:script', scriptId, code: code.value });
    if (res.success) {
      savedCode.value = code.value;
      saveSuccess.value = t('editor.saved');
      showToast(t('editor.saved'), 'success');
    } else {
      saveError.value = res.error || t('editor.saveFailed');
    }
    saving.value = false;
  }

  async function runAi() {
    aiLoading.value = true; aiResult.value = ''; aiError.value = '';
    try {
      const res = await sendMessage<string>({ type: 'ai:analyze', action: aiAction.value, code: code.value });
      if (res.success && res.data) aiResult.value = res.data;
      else aiError.value = res.error || t('editor.aiFailed');
    } catch (e) { aiError.value = (e as Error).message; }
    aiLoading.value = false;
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <div class="page page-view editor-page">
      <div class="editor-header">
        <button type="button" class="editor-back btn-icon" onClick={onClose}
          aria-label={t('editor.back')} title={t('editor.back')}>
          <IconChevronLeft size={16} />
        </button>
        <h1 class="editor-title">
          {script.name}
          {dirty && <span class="editor-dirty-dot" title={t('editor.unsaved')} aria-label={t('editor.unsaved')} />}
        </h1>
        <div class="editor-toolbar">
          <button type="button"
            class={`btn btn-icon btn-ghost ${showMeta.value ? 'btn-icon--active' : ''}`}
            aria-label={showMeta.value ? t('editor.hideMeta') : t('editor.metadata')}
            title={showMeta.value ? t('editor.hideMeta') : t('editor.metadata')}
            aria-pressed={showMeta.value}
            onClick={() => { showMeta.value = !showMeta.value; showActivity.value = false; showCfg.value = false; showKv.value = false; }}>
            <IconTags size={15} />
          </button>
          <button type="button"
            class={`btn btn-icon btn-ghost ${showActivity.value ? 'btn-icon--active' : ''}`}
            aria-label={showActivity.value ? t('editor.hideActivity') : t('editor.activity')}
            title={showActivity.value ? t('editor.hideActivity') : t('editor.activity')}
            aria-pressed={showActivity.value}
            onClick={() => { showActivity.value = !showActivity.value; showMeta.value = false; showCfg.value = false; showKv.value = false; }}>
            <IconActivity size={15} />
          </button>
          <button type="button"
            class={`btn btn-icon btn-ghost ${showCfg.value ? 'btn-icon--active' : ''}`}
            aria-label={showCfg.value ? t('editor.hideSettings') : t('editor.settings')}
            title={showCfg.value ? t('editor.hideSettings') : t('editor.settings')}
            aria-pressed={showCfg.value}
            onClick={() => { showCfg.value = !showCfg.value; showMeta.value = false; showActivity.value = false; showKv.value = false; }}>
            <IconSliders size={15} />
          </button>
          <button type="button"
            class={`btn btn-icon btn-ghost ${showKv.value ? 'btn-icon--active' : ''}`}
            aria-label={showKv.value ? t('editor.hideStorage') : t('editor.storage')}
            title={showKv.value ? t('editor.hideStorage') : t('editor.storage')}
            aria-pressed={showKv.value}
            onClick={() => { showKv.value = !showKv.value; showMeta.value = false; showActivity.value = false; showCfg.value = false; }}>
            <IconDatabase size={15} />
          </button>
          {script.meta.match.length > 0 && <span class="badge badge-info">{domainLabel(script.meta.match)}</span>}
          {apiCount > 0 && <span class="badge badge-neutral">{t('script.apiCount', { count: apiCount })}</span>}
        </div>
      </div>

      {saveError.value && <div class="alert alert--danger mb-section">{saveError.value}</div>}
      {saveSuccess.value && <div class="alert alert--success mb-section">{saveSuccess.value}</div>}

      <div class="editor-layout">
        <div class="editor-main">
          <CodeEditor value={code.value} onChange={(v) => (code.value = v)} style={{ height: '100%', overflow: 'hidden', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border-subtle)', boxShadow: 'var(--shadow-xs)' }} />
        </div>
        {showMeta.value && (
          <div class="editor-panel">
            <MetadataEditor code={code.value} onCodeChange={(v) => (code.value = v)} />
          </div>
        )}
        {showActivity.value && (
          <div class="editor-panel">
            <ActivityPanel scriptId={scriptId} />
          </div>
        )}
        {showCfg.value && (
          <div class="editor-panel">
            <ScriptSettingsPanel scriptId={scriptId} />
          </div>
        )}
        {showKv.value && (
          <div class="editor-panel">
            <StoragePanel scriptId={scriptId} />
          </div>
        )}
      </div>

      <div class="editor-footer">
        <div class="editor-ai-cluster">
          <IconSparkles size={14} />
          <select value={aiAction.value} onChange={(e) => (aiAction.value = (e.target as HTMLSelectElement).value as typeof aiAction.value)}>
            <option value="safety">{t('editor.aiSafety')}</option>
            <option value="explain">{t('editor.aiExplain')}</option>
            <option value="fix">{t('editor.aiFix')}</option>
            <option value="gen-meta">{t('editor.aiGenMeta')}</option>
            <option value="convert-tm">{t('editor.aiConvert')}</option>
          </select>
          <button type="button" class="btn btn-secondary btn-sm" disabled={aiLoading.value}
            onClick={() => void runAi()}>
            {aiLoading.value ? t('editor.thinking') : t('editor.runAi')}
          </button>
        </div>
        <div class="flex-1" />
        <button type="button" class="btn btn-ghost btn-sm" onClick={onClose}>
          {t('editor.close')}
        </button>
        <button type="button" class="btn btn-primary btn-sm" disabled={saving.value || !dirty}
          title={t('editor.save') + ' (⌘S)'}
          onClick={() => void save()}>
          <IconSave size={14} />
          {saving.value ? t('editor.saving') : t('editor.save')}
          <kbd class="kbd">⌘S</kbd>
        </button>
      </div>

      {aiResult.value && (
        <div class="editor-ai-result">
          <div class="editor-ai-result__header">
            <span class="editor-ai-result__title">
              <IconSparkles size={13} />
              {t(AI_ACTION_KEYS[aiAction.value])}
            </span>
            <div class="editor-ai-result__actions">
              <button type="button" class="btn btn-icon btn-ghost"
                aria-label={t('common.copy')} title={t('common.copy')}
                onClick={() => { navigator.clipboard?.writeText(aiResult.value); showToast(t('common.copied'), 'success'); }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
              </button>
              <button type="button" class="btn btn-icon btn-ghost"
                aria-label={t('editor.close')} title={t('editor.close')}
                onClick={() => (aiResult.value = '')}>
                <IconX size={14} />
              </button>
            </div>
          </div>
          <div class="editor-ai-result__body">{aiResult.value}</div>
        </div>
      )}
      {aiError.value && <div class="alert alert--danger mt-section">{aiError.value}</div>}
    </div>
  );
}

/* ── Settings ── */
function SettingsPage() {
  const importStatus = useSignal(''), importError = useSignal(''), dragOver = useSignal(false);
  void locale.value;

  async function importJsonFile(file: File) {
    importStatus.value = ''; importError.value = '';
    try {
      const text = await file.text();
      JSON.parse(text);
      const res = await sendMessage<{ imported: number; skipped: number }>({ type: 'import:scripts', data: text, strategy: 'merge' });
      if (res.success && res.data) {
        importStatus.value = t('settings.imported', { imported: res.data.imported, skipped: res.data.skipped });
        showToast(importStatus.value, 'success');
        loadScripts();
      } else importError.value = res.error || t('settings.importFailed');
    } catch {
      importError.value = t('settings.invalidJson');
    }
  }

  return (
    <div class="page page-view">
      <div class="page-header">
        <h1 class="page-title">{t('settings.title')}</h1>
      </div>
      <div>
        <div class="settings-section">
          <h3 class="panel-card__title">{t('settings.theme')}</h3>
          <p class="text-muted section-desc">{t('settings.themeDesc')}</p>
          <div class="segmented segmented--labeled" role="group" aria-label={t('settings.theme')}>
            {(['auto', 'light', 'dark'] as const).map((th) => (
              <button key={th} type="button"
                class={`segmented__btn segmented__btn--label ${themePreference.value === th ? 'is-active' : ''}`}
                aria-pressed={themePreference.value === th}
                onClick={async () => { await setThemePreference(th as ThemePreference); }}>
                {t(`settings.theme${th[0].toUpperCase()}${th.slice(1)}`)}
              </button>
            ))}
          </div>
        </div>
        <div class="settings-section">
          <h3 class="panel-card__title">{t('settings.language')}</h3>
          <p class="text-muted section-desc">{t('settings.languageDesc')}</p>
          <select value={localePreference.value} class="input-constrain"
            onChange={async (e) => {
              await setLocalePreference((e.target as HTMLSelectElement).value as LocalePreference);
            }}>
            <option value="auto">{t('settings.languageAuto')}</option>
            <option value="en">{t('settings.languageEn')}</option>
            <option value="zh">{t('settings.languageZh')}</option>
          </select>
        </div>
        <div class="settings-section">
          <h3 class="panel-card__title">{t('settings.backup')}</h3>
          <p class="text-muted section-desc">{t('settings.backupDesc')}</p>
          <button type="button" class="btn btn-primary btn-sm" onClick={async () => {
            const res = await sendMessage<string>({ type: 'export:scripts', format: 'json' });
            if (res.success && res.data) {
              const blob = new Blob([res.data], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `scriptfox-export-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(url);
              showToast(t('settings.export'), 'success');
            }
          }}>{t('settings.export')}</button>
        </div>
        <div class="settings-section">
          <h3 class="panel-card__title">{t('settings.import')}</h3>
          <p class="text-muted section-desc">{t('settings.importDesc')}</p>
          <div class={`drop-zone ${dragOver.value ? 'is-dragover' : ''}`}
            onDragOver={(e) => { e.preventDefault(); dragOver.value = true; }}
            onDragLeave={() => (dragOver.value = false)}
            onDrop={async (e) => { e.preventDefault(); dragOver.value = false; const file = e.dataTransfer?.files?.[0]; if (file) await importJsonFile(file); }}
            onClick={() => document.getElementById('sf-import-file')?.click()}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" stroke-width="1.8" stroke-linecap="round" class="drop-zone__icon"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            <p class="drop-zone__label">{t('settings.importDrop')}</p>
            <input id="sf-import-file" type="file" accept=".json" class="hidden" onChange={async (e) => { const file = (e.target as HTMLInputElement).files?.[0]; if (file) await importJsonFile(file); }} />
          </div>
          {importStatus.value && <p class="alert alert--success mt-section">{importStatus.value}</p>}
          {importError.value && <p class="alert alert--danger mt-section">{importError.value}</p>}
        </div>
        <div class="settings-section">
          <h3 class="panel-card__title">{t('settings.runtime')}</h3>
          <p class="text-muted section-desc">{t('settings.runtimeDesc')}</p>
          <div class="settings-row"><span class="settings-row__label">{t('settings.autoUpdate')}</span><span class="badge badge-success">{t('settings.enabled')}</span></div>
          <div class="settings-row"><span class="settings-row__label">{t('settings.updateInterval')}</span><span class="text-muted">{t('settings.every60m')}</span></div>
        </div>
        <div class="settings-section">
          <h3 class="panel-card__title">{t('settings.data')}</h3>
          <p class="text-muted section-desc">{t('settings.dataDesc')}</p>
          <button type="button" class="btn btn-danger btn-sm"
            onClick={() => {
              askConfirm(t('settings.clearAll'), t('settings.clearConfirm'), async () => {
                for (const s of scripts.value) await sendMessage({ type: 'delete:script', scriptId: s.id });
                loadScripts();
                showToast(t('settings.clearAll'), 'success');
              }, true);
            }}>{t('settings.clearAll')}</button>
        </div>

        <div class="settings-section">
          <h3 class="panel-card__title">{t('settings.gist')}</h3>
          <p class="text-muted section-desc">{t('settings.gistDesc')}</p>
          <div class="stack">
            <input type="password" placeholder={t('settings.gistToken')} id="sf-gist-token" class="w-full" />
            <div class="row">
              <button type="button" class="btn btn-primary btn-sm" onClick={async () => {
                const token = (document.getElementById('sf-gist-token') as HTMLInputElement)?.value;
                if (!token) return;
                const res = await sendMessage<string>({ type: 'export:scripts', format: 'json' });
                if (!res.success || !res.data) return;
                try {
                  const resp = await fetch('https://api.github.com/gists', {
                    method: 'POST', headers: { Authorization: `token ${token}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      description: 'ScriptFox backup ' + new Date().toISOString().slice(0, 10),
                      public: false,
                      files: { 'scriptfox-backup.json': { content: res.data } },
                    }),
                  });
                  const json = await resp.json();
                  if (json.id) {
                    (document.getElementById('sf-gist-id') as HTMLInputElement).value = json.id;
                    showToast(t('settings.gistSaved', { id: json.id }), 'success');
                  } else {
                    showToast(t('settings.gistFailed'), 'error');
                  }
                } catch (e) {
                  showToast(t('settings.gistError', { message: (e as Error).message }), 'error');
                }
              }}>{t('settings.gistBackup')}</button>
              <input type="text" placeholder={t('settings.gistId')} id="sf-gist-id" class="flex-1" />
              <button type="button" class="btn btn-secondary btn-sm" onClick={async () => {
                const gistId = (document.getElementById('sf-gist-id') as HTMLInputElement)?.value;
                const token = (document.getElementById('sf-gist-token') as HTMLInputElement)?.value;
                if (!gistId || !token) return;
                try {
                  const resp = await fetch(`https://api.github.com/gists/${gistId}`, {
                    headers: { Authorization: `token ${token}` },
                  });
                  const json = await resp.json();
                  const file = json.files?.['scriptfox-backup.json'];
                  if (!file?.content) {
                    showToast(t('settings.gistNotFound'), 'error');
                    return;
                  }
                  const importRes = await sendMessage<{ imported: number; skipped: number }>({ type: 'import:scripts', data: file.content, strategy: 'merge' });
                  if (importRes.success) {
                    showToast(t('settings.gistRestored', { count: importRes.data?.imported || 0 }), 'success');
                    loadScripts();
                  } else showToast(importRes.error || t('settings.importFailed'), 'error');
                } catch (e) {
                  showToast(t('settings.gistError', { message: (e as Error).message }), 'error');
                }
              }}>{t('settings.gistRestore')}</button>
            </div>
          </div>
        </div>

        <div class="settings-section">
          <h3 class="panel-card__title">{t('settings.ai')}</h3>
          <p class="text-muted section-desc">{t('settings.aiDesc')}</p>
          <div class="stack">
            <div class="inset-row">
              <span class="ai-provider__name">{t('settings.aiChrome')}</span>
              <span class="badge badge-info">{t('settings.aiAutoDetect')}</span>
            </div>
            <details class="ai-provider" onToggle={async (e) => {
              if ((e.target as HTMLDetailsElement).open) {
                const stored = (await chrome.storage.local.get('sf_ai_config')).sf_ai_config;
                if (stored?.openai) {
                  (document.getElementById('sf-openai-key') as HTMLInputElement).value = stored.openai.apiKey || '';
                  (document.getElementById('sf-openai-endpoint') as HTMLInputElement).value = stored.openai.endpoint || '';
                  (document.getElementById('sf-openai-model') as HTMLInputElement).value = stored.openai.model || '';
                }
              }
            }}>
              <summary class="ai-provider__summary">{t('settings.openai')}</summary>
              <div class="stack mt-section">
                <input type="password" placeholder={t('settings.openaiKey')} id="sf-openai-key" />
                <input type="text" placeholder={t('settings.openaiEndpoint')} id="sf-openai-endpoint" />
                <input type="text" placeholder={t('settings.openaiModel')} id="sf-openai-model" />
                <button type="button" class="btn btn-primary btn-sm btn-self-start"
                  onClick={async () => {
                    const key = (document.getElementById('sf-openai-key') as HTMLInputElement)?.value;
                    if (!key) return;
                    const ep = (document.getElementById('sf-openai-endpoint') as HTMLInputElement)?.value;
                    const model = (document.getElementById('sf-openai-model') as HTMLInputElement)?.value;
                    const prev = (await chrome.storage.local.get('sf_ai_config')).sf_ai_config || {};
                    await chrome.storage.local.set({ sf_ai_config: { ...prev, openai: { apiKey: key, endpoint: ep || undefined, model: model || undefined } } });
                    showToast(t('settings.configSaved'), 'success');
                  }}>{t('common.save')}</button>
              </div>
            </details>
            <details class="ai-provider" onToggle={async (e) => {
              if ((e.target as HTMLDetailsElement).open) {
                const stored = (await chrome.storage.local.get('sf_ai_config')).sf_ai_config;
                if (stored?.anthropic) {
                  (document.getElementById('sf-anthropic-key') as HTMLInputElement).value = stored.anthropic.apiKey || '';
                  (document.getElementById('sf-anthropic-model') as HTMLInputElement).value = stored.anthropic.model || '';
                }
              }
            }}>
              <summary class="ai-provider__summary">{t('settings.anthropic')}</summary>
              <div class="stack mt-section">
                <input type="password" placeholder={t('settings.anthropicKey')} id="sf-anthropic-key" />
                <input type="text" placeholder={t('settings.anthropicModel')} id="sf-anthropic-model" />
                <button type="button" class="btn btn-primary btn-sm btn-self-start"
                  onClick={async () => {
                    const key = (document.getElementById('sf-anthropic-key') as HTMLInputElement)?.value;
                    if (!key) return;
                    const model = (document.getElementById('sf-anthropic-model') as HTMLInputElement)?.value;
                    const prev = (await chrome.storage.local.get('sf_ai_config')).sf_ai_config || {};
                    await chrome.storage.local.set({ sf_ai_config: { ...prev, anthropic: { apiKey: key, model: model || undefined } } });
                    showToast(t('settings.configSaved'), 'success');
                  }}>{t('common.save')}</button>
              </div>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Install Page (URL + sources + paste + test scripts) ── */
function InstallPage({ onInstalled }: { onInstalled: () => void }) {
  const url = useSignal('');
  const urlStatus = useSignal('');
  const urlError = useSignal('');
  const code = useSignal(''), installError = useSignal(''), installSuccess = useSignal('');
  const testStatus = useSignal<Record<string, string>>({});
  const previewData = useSignal<{ meta: ScriptMeta; warnings: ParseWarning[]; hasBlock: boolean; existingScript: { id: string; name: string; version?: string } | null; } | null>(null);
  void locale.value;

  function doPreview() {
    const src = code.value.trim(); if (!src) return;
    const local = parseMetadataDetailed(src);
    previewData.value = { meta: local.meta, warnings: local.warnings, hasBlock: local.hasBlock, existingScript: null };
    sendMessage<typeof previewData.value>({ type: 'preview:script', code: src }).then(res => { if (res.success && res.data) previewData.value = res.data; }).catch(() => { previewData.value = { ...previewData.value!, existingScript: null }; });
  }

  const sources = [
    { nameKey: 'install.greasyFork', descKey: 'install.greasyForkDesc', url: 'https://greasyfork.org' },
    { nameKey: 'install.openUserJS', descKey: 'install.openUserJSDesc', url: 'https://openuserjs.org' },
  ] as const;

  return (
    <div class="page page-view">
      <div class="page-header">
        <h1 class="page-title">{t('install.title')}</h1>
      </div>

      <div class="panel-card">
        <h3 class="panel-card__title">{t('install.fromUrl')}</h3>
        <p class="text-muted panel-card__desc">{t('install.fromUrlDesc')}</p>
        <div class="row">
          <input type="url" value={url.value} onInput={(e) => { url.value = (e.target as HTMLInputElement).value; urlStatus.value = ''; urlError.value = ''; }}
            placeholder={t('install.urlPlaceholder')} class="flex-1" />
          <button type="button" class="btn btn-primary" disabled={!url.value.trim()} onClick={async () => {
            urlStatus.value = t('install.fetching'); urlError.value = '';
            try {
              const resp = await fetch(url.value.trim());
              if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
              const scriptCode = await resp.text();
              const res = await sendMessage({ type: 'install:script', code: scriptCode });
              if (res.success) {
                urlStatus.value = t('install.installed');
                url.value = '';
                onInstalled();
                showToast(t('install.installed'), 'success');
              } else urlError.value = res.error || t('install.installFailed');
            } catch (e: unknown) {
              urlError.value = e instanceof Error ? e.message : t('install.fetchFailed');
              urlStatus.value = '';
            }
          }}>{t('install.fromUrl')}</button>
        </div>
        {urlStatus.value && <p class="alert alert--success mt-section">{urlStatus.value}</p>}
        {urlError.value && <p class="alert alert--danger mt-section">{urlError.value}</p>}
      </div>

      <div class="panel-card">
        <h3 class="panel-card__title">{t('install.find')}</h3>
        <p class="text-muted panel-card__desc">{t('install.findDesc')}</p>
        <div class="link-cards">
          {sources.map((site) => (
            <a key={site.url} href={site.url} target="_blank" rel="noopener" class="link-card">
              <div>
                <div class="link-card__title">{t(site.nameKey)}</div>
                <div class="text-muted">{t(site.descKey)}</div>
              </div>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" stroke-width="2" stroke-linecap="round"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            </a>
          ))}
        </div>
      </div>

      <details class="collapse-panel">
        <summary class="collapse-panel__summary">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          {t('install.testScripts')}
          <span class="badge badge-info ml-auto">{getTestScriptList().length}</span>
        </summary>
        <div class="collapse-panel__body">
          {getTestScriptList().map(ts => (
            <div key={ts.key} class="inset-row">
              <div><div class="test-script__name">{ts.name}</div><div class="text-muted">{ts.description}</div></div>
              <button type="button" class={`btn btn-sm ${testStatus.value[ts.key] === 'installed' ? 'btn-secondary' : 'btn-primary'}`} disabled={testStatus.value[ts.key] === 'installing'}
                onClick={async () => {
                  const s = getTestScript(ts.key); if (!s) return;
                  testStatus.value = { ...testStatus.value, [ts.key]: 'installing' };
                  const res = await sendMessage({ type: 'install:script', code: s.code });
                  testStatus.value = { ...testStatus.value, [ts.key]: res.success ? 'installed' : 'error' };
                  if (res.success) { onInstalled(); showToast(t('install.installed'), 'success'); }
                }}>
                {testStatus.value[ts.key] === 'installing' ? '…' : testStatus.value[ts.key] === 'installed' ? t('install.installed') : testStatus.value[ts.key] === 'error' ? t('install.retry') : t('install.install')}
              </button>
            </div>
          ))}
        </div>
      </details>

      <div class="panel-card">
        <h3 class="panel-card__title">{t('install.manual')}</h3>
        <p class="text-muted panel-card__desc">{t('install.manualDesc')}</p>
        <CodeEditor value={code.value}
          placeholder={"// ==UserScript==\n// @name        My Script\n// @match       https://example.com/*\n// ==/UserScript==\n\n(function() {\n  'use strict';\n})();"}
          onChange={(v) => { code.value = v; installError.value = ''; installSuccess.value = ''; previewData.value = null; }}
          style={{
            height: 240, overflow: 'hidden', borderRadius: 'var(--radius-md)',
            border: `1px solid ${previewData.value ? 'var(--color-accent)' : 'var(--color-border-subtle)'}`,
            boxShadow: 'var(--shadow-xs)',
          }} />
        {installError.value && <div class="alert alert--danger mt-section">{installError.value}</div>}
        {installSuccess.value && <div class="alert alert--success mt-section">{installSuccess.value}</div>}
        <div class="row mt-section">
          <button type="button" class="btn btn-secondary" onClick={doPreview} disabled={!code.value.trim()}>{t('install.preview')}</button>
          <button type="button" class="btn btn-primary" onClick={async () => {
            if (!code.value.trim()) { installError.value = t('install.pasteRequired'); return; }
            installError.value = ''; installSuccess.value = '';
            const res = await sendMessage({ type: 'install:script', code: code.value });
            if (res.success) {
              installSuccess.value = t('install.installed');
              previewData.value = null;
              code.value = '';
              onInstalled();
              showToast(t('install.installed'), 'success');
            } else installError.value = res.error || t('install.installFailed');
          }} disabled={!code.value.trim()}>{t('install.install')}</button>
        </div>
        {previewData.value && <MetadataPreview meta={previewData.value.meta} warnings={previewData.value.warnings} hasBlock={previewData.value.hasBlock} existingScript={previewData.value.existingScript} scriptCode={code.value} />}
      </div>
    </div>
  );
}

render(<Dashboard />, document.getElementById('app')!);
