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

const scripts = signal<StoredScript[]>([]);
const error = signal('');
const loading = signal(true);
const route = signal<'scripts' | 'discover' | 'install' | 'settings'>('scripts');
const editingScriptId = signal<string | null>(null);
const searchQuery = signal('');
const filterStatus = signal<'all' | 'enabled' | 'disabled'>('all');
const deleteTarget = signal<StoredScript | null>(null);

const filteredScripts = computed(() => {
  const q = searchQuery.value.toLowerCase();
  let list = scripts.value;
  if (filterStatus.value === 'enabled') list = list.filter(s => s.enabled);
  if (filterStatus.value === 'disabled') list = list.filter(s => !s.enabled);
  if (!q) return list;
  return list.filter(s =>
    s.name.toLowerCase().includes(q) || (s.meta.description || '').toLowerCase().includes(q) || s.meta.namespace?.toLowerCase().includes(q)
  );
});

async function loadScripts() {
  try {
    const res = await sendMessage<StoredScript[]>({ type: 'get:scripts' });
    if (res.success && res.data) scripts.value = res.data;
    else error.value = res.error || 'Failed to load scripts';
  } catch (e) { error.value = (e as Error).message; }
  finally { loading.value = false; }
}

function Dashboard() {
  useEffect(() => { loadScripts(); }, []);

  const items: Array<{ key: typeof route.value; label: string; icon: any }> = [
    { key: 'scripts', label: 'Scripts', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> },
    { key: 'discover', label: 'Discover', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg> },
    { key: 'install', label: 'Install', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg> },
    { key: 'settings', label: 'Settings', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg> },
  ];

  return (
    <div style={{ display: 'flex', height: '100vh', background: 'var(--color-surface-1)' }}>
      <aside style={{ width: 200, flexShrink: 0, background: 'var(--color-surface-2)', borderRight: '1px solid var(--color-border-subtle)', display: 'flex', flexDirection: 'column', padding: '20px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px 24px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="6" fill="url(#sg)"/><path d="M7 8l5 4-5 4V8z" fill="#fff"/><path d="M12 8l5 4-5 4V8z" fill="#fff" opacity=".6"/><defs><linearGradient id="sg" x1="0" y1="0" x2="24" y2="24"><stop stop-color="#6366f1"/><stop offset="1" stop-color="#a855f7"/></linearGradient></defs></svg>
          <span style={{ fontWeight: 700, fontSize: 15 }}>ScriptFox</span>
        </div>
        <nav style={{ flex: 1 }}>
          {items.map(item => (
            <button key={item.key} onClick={() => { route.value = item.key; editingScriptId.value = null; }}
              style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '10px 16px', border: 'none', background: 'transparent', cursor: 'pointer', color: route.value === item.key ? 'var(--color-accent)' : 'var(--color-text-secondary)', fontWeight: route.value === item.key ? 600 : 400, fontSize: 14, borderRight: route.value === item.key ? '2px solid var(--color-accent)' : '2px solid transparent', transition: 'all var(--duration-fast)', fontFamily: 'var(--font-sans)' }}>
              {item.icon}{item.label}
            </button>
          ))}
        </nav>
        <div style={{ padding: '16px', borderTop: '1px solid var(--color-border-subtle)', fontSize: 11, color: 'var(--color-text-muted)' }}>v0.1.0</div>
      </aside>

      <main style={{ flex: 1, overflow: 'auto', padding: '32px 40px' }}>
        {route.value === 'scripts' && (
          editingScriptId.value ? (
            <EditorPage key={editingScriptId.value} scriptId={editingScriptId.value} scripts={scripts.value} onClose={() => { editingScriptId.value = null; loadScripts(); }} />
          ) : (
            <ScriptsPage scripts={filteredScripts.value} loading={loading.value} error={error.value} searchQuery={searchQuery.value} filterStatus={filterStatus.value} onSearch={(q) => (searchQuery.value = q)} onFilter={(f) => (filterStatus.value = f)} onEdit={(id) => (editingScriptId.value = id)} onRefresh={loadScripts} onGoToInstall={() => (route.value = 'install')} />
          )
        )}
        {route.value === 'discover' && <DiscoverPage onInstalled={loadScripts} />}
        {route.value === 'install' && <InstallPage onInstalled={loadScripts} />}
        {route.value === 'settings' && <SettingsPage />}
      </main>

      <Dialog
        open={deleteTarget.value !== null}
        title="Delete Script"
        message={`Remove "${deleteTarget.value?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        danger
        onConfirm={async () => {
          const s = deleteTarget.value; if (!s) return;
          await sendMessage({ type: 'delete:script', scriptId: s.id });
          deleteTarget.value = null;
          loadScripts();
        }}
        onCancel={() => (deleteTarget.value = null)}
      />
    </div>
  );
}

/* ── Scripts Page ── */
function ScriptsPage({ scripts: list, loading: ld, error: err, searchQuery: sq, filterStatus: fs, onSearch, onFilter, onEdit, onRefresh, onGoToInstall }: {
  scripts: StoredScript[]; loading: boolean; error: string; searchQuery: string; filterStatus: string;
  onSearch: (q: string) => void; onFilter: (f: 'all' | 'enabled' | 'disabled') => void;
  onEdit: (id: string) => void; onRefresh: () => void; onGoToInstall: () => void;
}) {
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, flex: 1 }}>Scripts</h2>
        <button class="btn btn-primary" style={{ fontSize: 12, padding: '6px 14px' }} onClick={() => {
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
          sendMessage<StoredScript>({ type: 'install:script', code: template }).then(res => {
            if (res.success) {
              onRefresh();
              // Editing will be opened after refresh
            }
          });
        }}>
          + New Script
        </button>
        <span class="badge badge-neutral">{list.length}</span>
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" stroke-width="2" stroke-linecap="round" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          <input type="text" value={sq} onInput={(e) => onSearch((e.target as HTMLInputElement).value)} placeholder="Search scripts..." style={{ width: '100%', padding: '8px 12px 8px 34px', fontSize: 13 }} />
        </div>
        <div style={{ display: 'flex', borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--color-border-subtle)', background: 'var(--color-surface-2)' }}>
          {(['all', 'enabled', 'disabled'] as const).map((f, i) => (
            <button key={f}
              onClick={() => onFilter(f)}
              style={{
                padding: '7px 16px', fontSize: 12, border: 'none', cursor: 'pointer',
                fontFamily: 'var(--font-sans)', fontWeight: 500,
                background: fs === f ? 'var(--color-accent)' : 'transparent',
                color: fs === f ? '#fff' : 'var(--color-text-secondary)',
                transition: 'all var(--duration-fast) var(--ease-out)',
                borderRight: i < 2 ? '1px solid var(--color-border-subtle)' : 'none',
                textTransform: 'capitalize',
              }}
            >{f}</button>
          ))}
        </div>
      </div>
      {ld ? <div style={{ textAlign: 'center', padding: 60, color: 'var(--color-text-muted)' }}>Loading...</div>
      : err ? <div style={{ padding: 14, background: 'var(--color-danger-bg)', borderRadius: 'var(--radius-sm)', color: 'var(--color-danger)', fontSize: 13 }}>{err}</div>
      : list.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 0' }}>
          {sq || fs !== 'all' ? (<div><p style={{ fontSize: 14, color: 'var(--color-text-secondary)', marginBottom: 8 }}>No scripts match.</p><button class="btn btn-secondary" onClick={() => { onSearch(''); onFilter('all'); }}>Clear filters</button></div>)
          : (<div><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" stroke-width="1.5" style={{ marginBottom: 14, opacity: 0.35 }}><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg><h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>Welcome</h2><p style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginBottom: 16 }}>Install your first script to get started.</p><button class="btn btn-primary" onClick={onGoToInstall}>Install Script</button></div>)}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {list.map((s, i) => <ScriptCard key={s.id} script={s} onEdit={() => onEdit(s.id)} onRefresh={onRefresh} index={i} />)}
        </div>
      )}
    </div>
  );
}

function ScriptCard({ script: s, onEdit, onRefresh, index }: { script: StoredScript; onEdit: () => void; onRefresh: () => void; index: number }) {
  const menuOpen = useSignal(false);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', background: 'var(--color-surface-2)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border-subtle)', animation: `fadeIn var(--duration-slow) var(--ease-out)`, animationDelay: `${index * 25}ms`, animationFillMode: 'both' }}>
      <div class={`toggle ${s.enabled ? 'active' : ''}`} onClick={async () => { await sendMessage({ type: 'toggle:script', scriptId: s.id, enabled: !s.enabled }); onRefresh(); }} style={{ flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
          <span style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</span>
          {s.meta.version && <span class="badge badge-neutral">v{s.meta.version}</span>}
          {s.meta.namespace && <span class="text-muted" style={{ fontSize: 11, marginLeft: 4 }}>{s.meta.namespace}</span>}
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          {s.meta.description && <span class="text-muted truncate" style={{ maxWidth: 240 }}>{s.meta.description}</span>}
          {s.meta.match.length > 0 && <span class="badge badge-info">{s.meta.match.length} domains</span>}
          {s.meta.grant.filter(g => g !== 'none').length > 0 && <span class="badge badge-neutral">{s.meta.grant.filter(g => g !== 'none').length} APIs</span>}
          {!s.enabled && <span class="badge badge-warning">Paused</span>}
        </div>
      </div>
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <button class="btn btn-secondary" style={{ fontSize: 12, padding: '5px 10px' }} onClick={onEdit}>Edit</button>
        <button class="btn btn-ghost" style={{ padding: '4px 6px', marginLeft: 2 }} onClick={() => (menuOpen.value = !menuOpen.value)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>
        </button>
        {menuOpen.value && (
          <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: 4, zIndex: 10, background: 'var(--color-surface-2)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border-subtle)', boxShadow: 'var(--shadow-lg)', padding: 4, minWidth: 120 }} onClick={() => (menuOpen.value = false)}>
            <button class="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start', padding: '6px 10px', fontSize: 12, color: 'var(--color-danger)' }}
              onClick={() => { deleteTarget.value = s; }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Editor ── */
function EditorPage({ scriptId, scripts: allScripts, onClose }: { scriptId: string; scripts: StoredScript[]; onClose: () => void }) {
  const script = allScripts.find(s => s.id === scriptId);
  if (!script) { onClose(); return null; }
  const code = useSignal(script.code), saveError = useSignal(''), saveSuccess = useSignal(''), saving = useSignal(false);
  const aiResult = useSignal(''), aiLoading = useSignal(false), aiError = useSignal('');
  const aiAction = useSignal<'safety' | 'explain' | 'fix' | 'gen-meta' | 'convert-tm'>('safety');
  const showMeta = useSignal(false);
  const showActivity = useSignal(false);
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, flex: 1 }}>{script.name}</h2>
        <button class={`btn ${showMeta.value ? 'btn-primary' : 'btn-secondary'}`} style={{ fontSize: 12, padding: '5px 10px' }}
          onClick={() => { showMeta.value = !showMeta.value; showActivity.value = false; }}>
          {showMeta.value ? 'Hide Meta' : 'Metadata'}
        </button>
        <button class={`btn ${showActivity.value ? 'btn-primary' : 'btn-secondary'}`} style={{ fontSize: 12, padding: '5px 10px' }}
          onClick={() => { showActivity.value = !showActivity.value; showMeta.value = false; }}>
          {showActivity.value ? 'Hide Activity' : 'Activity'}
        </button>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {script.meta.match.length > 0 && <span class="badge badge-info">{script.meta.match.length} domains</span>}
          {script.meta.grant.filter(g => g !== 'none').length > 0 && <span class="badge badge-neutral">{script.meta.grant.filter(g => g !== 'none').length} APIs</span>}
        </div>
      </div>
      {saveError.value && <div style={{ padding: '8px 12px', background: 'var(--color-danger-bg)', color: 'var(--color-danger)', borderRadius: 'var(--radius-sm)', marginBottom: 8, fontSize: 12 }}>{saveError}</div>}
      {saveSuccess.value && <div style={{ padding: '8px 12px', background: 'var(--color-success-bg)', color: 'var(--color-success)', borderRadius: 'var(--radius-sm)', marginBottom: 8, fontSize: 12 }}>{saveSuccess}</div>}

      <div style={{ display: 'flex', gap: 16 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <CodeEditor value={code.value} onChange={(v) => (code.value = v)} style={{ height: showMeta.value || showActivity.value ? 400 : 480, overflow: 'auto', borderRadius: 'var(--radius-md)' }} />
        </div>
        {showMeta.value && (
          <div style={{ width: 280, flexShrink: 0, maxHeight: 480, overflow: 'auto', padding: 16, background: 'var(--color-surface-2)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border-subtle)' }}>
            <MetadataEditor code={code.value} onCodeChange={(v) => (code.value = v)} />
          </div>
        )}
        {showActivity.value && (
          <div style={{ width: 280, flexShrink: 0, maxHeight: 480, overflow: 'auto', padding: 16, background: 'var(--color-surface-2)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border-subtle)' }}>
            <ActivityPanel scriptId={scriptId} />
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 12, alignItems: 'center' }}>
        <select
          value={aiAction.value}
          onChange={(e) => (aiAction.value = (e.target as HTMLSelectElement).value as any)}
          style={{ fontSize: 12, padding: '5px 8px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border-subtle)', background: 'var(--color-surface-2)', color: 'var(--color-text)' }}>
          <option value="safety">Safety Check</option>
          <option value="explain">Explain Code</option>
          <option value="fix">Fix Errors</option>
          <option value="gen-meta">Generate Metadata</option>
          <option value="convert-tm">Convert TM Script</option>
        </select>
        <button
          class="btn btn-primary"
          style={{ fontSize: 12, padding: '5px 14px' }}
          disabled={aiLoading.value}
          onClick={async () => {
            aiLoading.value = true; aiResult.value = ''; aiError.value = '';
            try {
              const res = await sendMessage<string>({ type: 'ai:analyze', action: aiAction.value, code: code.value });
              if (res.success && res.data) aiResult.value = res.data;
              else aiError.value = res.error || 'Analysis failed';
            } catch (e) { aiError.value = (e as Error).message; }
            aiLoading.value = false;
          }}>
          {aiLoading.value ? 'Thinking...' : 'Run AI'}
        </button>
        <div style={{ flex: 1 }} />
        <button class="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button class="btn btn-primary" disabled={saving.value} onClick={async () => { saving.value = true; saveError.value = ''; saveSuccess.value = ''; const res = await sendMessage({ type: 'update:script', scriptId, code: code.value }); if (res.success) { saveSuccess.value = 'Saved!'; setTimeout(onClose, 600); } else { saveError.value = res.error || 'Save failed'; } saving.value = false; }}>{saving.value ? 'Saving...' : 'Save Changes'}</button>
      </div>

      {aiResult.value && (
        <div style={{ marginTop: 12, padding: 14, background: 'var(--color-surface-2)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border-subtle)', fontSize: 12, lineHeight: 1.7, whiteSpace: 'pre-wrap', color: 'var(--color-text-secondary)', maxHeight: 240, overflow: 'auto' }}>
          {aiResult.value}
        </div>
      )}
      {aiError.value && <div style={{ fontSize: 12, color: 'var(--color-danger)', marginTop: 4 }}>{aiError}</div>}
    </div>
  );
}

/* ── Discover Page ── */
function DiscoverPage({ onInstalled }: { onInstalled: () => void }) {
  const url = useSignal('');
  const status = useSignal('');
  const err = useSignal('');

  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Discover Scripts</h2>

      <div style={{ padding: 20, background: 'var(--color-surface-2)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border-subtle)', marginBottom: 20 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Install from URL</h3>
        <p class="text-muted" style={{ marginBottom: 12 }}>Paste a link to a .user.js file (from Greasy Fork, OpenUserJS, or any direct script URL).</p>
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="text" value={url.value} onInput={(e) => { url.value = (e.target as HTMLInputElement).value; status.value = ''; err.value = ''; }}
            placeholder="https://greasyfork.org/scripts/12345-example.user.js"
            style={{ flex: 1, padding: '8px 12px', fontSize: 13 }}
          />
          <button class="btn btn-primary" style={{ fontSize: 12 }} disabled={!url.value.trim()} onClick={async () => {
            status.value = 'Fetching...'; err.value = '';
            try {
              const resp = await fetch(url.value.trim());
              if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
              const code = await resp.text();
              const res = await sendMessage({ type: 'install:script', code });
              if (res.success) { status.value = 'Installed!'; url.value = ''; onInstalled(); }
              else err.value = res.error || 'Install failed';
            } catch (e: any) { err.value = e.message || 'Failed to fetch URL'; status.value = ''; }
          }}>Install from URL</button>
        </div>
        {status.value && <p style={{ color: 'var(--color-success)', fontSize: 12, marginTop: 8 }}>{status}</p>}
        {err.value && <p style={{ color: 'var(--color-danger)', fontSize: 12, marginTop: 8 }}>{err}</p>}
      </div>

      <div style={{ padding: 20, background: 'var(--color-surface-2)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border-subtle)' }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Find Scripts</h3>
        <p class="text-muted" style={{ marginBottom: 12 }}>Browse popular userscript sources to discover new scripts.</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[
            { name: 'Greasy Fork', url: 'https://greasyfork.org', desc: 'The largest userscript repository' },
            { name: 'OpenUserJS', url: 'https://openuserjs.org', desc: 'Open-source userscript community' },
          ].map((site) => (
            <a key={site.name} href={site.url} target="_blank" rel="noopener"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: 'var(--color-surface-3)', borderRadius: 'var(--radius-sm)', textDecoration: 'none', color: 'inherit', border: '1px solid var(--color-border-subtle)', transition: 'border-color var(--duration-fast)' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{site.name}</div>
                <div class="text-muted">{site.desc}</div>
              </div>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" stroke-width="2" stroke-linecap="round"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg></a>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Settings ── */
function SettingsPage() {
  const importStatus = useSignal(''), importError = useSignal(''), dragOver = useSignal(false);

  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Settings</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <div style={{ padding: '16px 0', borderBottom: '1px solid var(--color-border-subtle)' }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Backup</h3>
          <p class="text-muted" style={{ marginBottom: 12 }}>Export all scripts as JSON for backup or transfer.</p>
          <button class="btn btn-primary" style={{ fontSize: 12, padding: '6px 14px' }} onClick={async () => {
            const res = await sendMessage<string>({ type: 'export:scripts', format: 'json' });
            if (res.success && res.data) { const blob = new Blob([res.data], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `scriptfox-export-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(url); }
          }}>Export</button>
        </div>
        <div style={{ padding: '16px 0', borderBottom: '1px solid var(--color-border-subtle)' }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Import</h3>
          <p class="text-muted" style={{ marginBottom: 12 }}>Restore scripts from a previously exported JSON file.</p>
          <div style={{ padding: 20, borderRadius: 'var(--radius-sm)', textAlign: 'center', border: `2px dashed ${dragOver.value ? 'var(--color-accent)' : 'var(--color-border-subtle)'}`, background: dragOver.value ? 'var(--color-accent-muted)' : 'var(--color-surface-2)', transition: 'all var(--duration-fast)', cursor: 'pointer' }}
            onDragOver={(e) => { e.preventDefault(); dragOver.value = true; }}
            onDragLeave={() => (dragOver.value = false)}
            onDrop={async (e) => { e.preventDefault(); dragOver.value = false; const file = e.dataTransfer?.files?.[0]; if (!file) return; importStatus.value = ''; importError.value = ''; try { const text = await file.text(); JSON.parse(text); const res = await sendMessage<{ imported: number; skipped: number }>({ type: 'import:scripts', data: text, strategy: 'merge' }); if (res.success && res.data) importStatus.value = `Imported ${res.data.imported} scripts (${res.data.skipped} skipped).`; else importError.value = res.error || 'Import failed'; } catch { importError.value = 'Invalid JSON file'; } }}
            onClick={() => document.getElementById('sf-import-file')?.click()}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" stroke-width="1.8" stroke-linecap="round" style={{ marginBottom: 8, opacity: 0.5 }}><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', fontWeight: 500 }}>Drop JSON file here or click to browse</p>
            <input id="sf-import-file" type="file" accept=".json" style={{ display: 'none' }} onChange={async (e) => { const file = (e.target as HTMLInputElement).files?.[0]; if (!file) return; importStatus.value = ''; importError.value = ''; try { const text = await file.text(); JSON.parse(text); const res = await sendMessage<{ imported: number; skipped: number }>({ type: 'import:scripts', data: text, strategy: 'merge' }); if (res.success && res.data) importStatus.value = `Imported ${res.data.imported} scripts (${res.data.skipped} skipped).`; else importError.value = res.error || 'Import failed'; } catch { importError.value = 'Invalid JSON file'; } }} />
          </div>
          {importStatus.value && <p style={{ color: 'var(--color-success)', fontSize: 12, marginTop: 8 }}>{importStatus}</p>}
          {importError.value && <p style={{ color: 'var(--color-danger)', fontSize: 12, marginTop: 8 }}>{importError}</p>}
        </div>
        <div style={{ padding: '16px 0', borderBottom: '1px solid var(--color-border-subtle)' }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Runtime</h3>
          <p class="text-muted" style={{ marginBottom: 8 }}>Injection method and update settings.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><span class="text-secondary">Automatic updates</span><span class="badge badge-success">Enabled</span></div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><span class="text-secondary">Update interval</span><span class="text-muted">Every 60 minutes</span></div>
          </div>
        </div>
        <div style={{ padding: '16px 0' }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Data</h3>
          <p class="text-muted" style={{ marginBottom: 12 }}>Manage stored scripts and cached data.</p>
          <button class="btn btn-danger" style={{ fontSize: 12, padding: '6px 14px' }}
            onClick={async () => {
              if (!confirm('Remove all scripts? This cannot be undone.')) return;
              const all = scripts.value;
              for (const s of all) await sendMessage({ type: 'delete:script', scriptId: s.id });
              loadScripts();
            }}>Clear All Scripts</button>
        </div>

        <div style={{ padding: '16px 0' }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Cloud Backup (GitHub Gist)</h3>
          <p class="text-muted" style={{ marginBottom: 12 }}>Backup to or restore from a GitHub Gist. No account needed.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input type="text" placeholder="GitHub personal access token" id="sf-gist-token"
              style={{ fontSize: 12, padding: '8px 12px', width: '100%' }}
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <button class="btn btn-primary" style={{ fontSize: 12, padding: '6px 14px' }} onClick={async () => {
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
                    alert('Backup saved! Gist ID: ' + json.id);
                  } else {
                    alert('Gist creation failed: ' + JSON.stringify(json));
                  }
                } catch (e) { alert('Gist error: ' + (e as Error).message); }
              }}>Backup</button>
              <input type="text" placeholder="Gist ID to restore" id="sf-gist-id"
                style={{ flex: 1, fontSize: 12, padding: '8px 12px' }}
              />
              <button class="btn btn-secondary" style={{ fontSize: 12, padding: '6px 14px' }} onClick={async () => {
                const gistId = (document.getElementById('sf-gist-id') as HTMLInputElement)?.value;
                const token = (document.getElementById('sf-gist-token') as HTMLInputElement)?.value;
                if (!gistId || !token) return;
                try {
                  const resp = await fetch(`https://api.github.com/gists/${gistId}`, {
                    headers: token ? { Authorization: `token ${token}` } : {},
                  });
                  const json = await resp.json();
                  const file = json.files?.['scriptfox-backup.json'];
                  if (!file?.content) { alert('Gist not found or no backup file'); return; }
                  const importRes = await sendMessage<{ imported: number; skipped: number }>({ type: 'import:scripts', data: file.content, strategy: 'merge' });
                  if (importRes.success) alert(`Restored ${importRes.data?.imported || 0} scripts`);
                  else alert('Import failed: ' + importRes.error);
                } catch (e) { alert('Gist error: ' + (e as Error).message); }
              }}>Restore</button>
            </div>
          </div>
        </div>

        <div style={{ padding: '16px 0' }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>AI Assistant</h3>
          <p class="text-muted" style={{ marginBottom: 12 }}>
            AI-powered script safety analysis and coding assistance. Chrome 136+ provides free on-device AI via Gemini Nano.
            Or bring your own API key.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--color-surface-3)', borderRadius: 'var(--radius-sm)' }}>
              <span style={{ fontSize: 13, fontWeight: 500 }}>Chrome Built-in AI (Gemini Nano)</span>
              <span class="badge badge-info">Auto-detect</span>
            </div>
            <details style={{ fontSize: 13 }} onToggle={async (e) => {
              if ((e.target as HTMLDetailsElement).open) {
                const stored = (await chrome.storage.local.get('sf_ai_config')).sf_ai_config;
                if (stored?.openai) {
                  (document.getElementById('sf-openai-key') as HTMLInputElement).value = stored.openai.apiKey || '';
                  (document.getElementById('sf-openai-endpoint') as HTMLInputElement).value = stored.openai.endpoint || '';
                  (document.getElementById('sf-openai-model') as HTMLInputElement).value = stored.openai.model || '';
                }
              }
            }}>
              <summary style={{ cursor: 'pointer', fontWeight: 500, padding: '4px 0' }}>OpenAI (or compatible)</summary>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                <input type="password" placeholder="sk-..." id="sf-openai-key" style={{ fontSize: 12, padding: '8px 12px' }} />
                <input type="text" placeholder="Endpoint (default: api.openai.com)" id="sf-openai-endpoint" style={{ fontSize: 12, padding: '8px 12px' }} />
                <input type="text" placeholder="Model (default: gpt-4o-mini)" id="sf-openai-model" style={{ fontSize: 12, padding: '8px 12px' }} />
                <button class="btn btn-primary" style={{ fontSize: 12, padding: '6px 12px', alignSelf: 'flex-start' }}
                  onClick={async () => {
                    const key = (document.getElementById('sf-openai-key') as HTMLInputElement)?.value;
                    if (!key) return;
                    const ep = (document.getElementById('sf-openai-endpoint') as HTMLInputElement)?.value;
                    const model = (document.getElementById('sf-openai-model') as HTMLInputElement)?.value;
                    const prev = (await chrome.storage.local.get('sf_ai_config')).sf_ai_config || {};
                    await chrome.storage.local.set({ sf_ai_config: { ...prev, openai: { apiKey: key, endpoint: ep || undefined, model: model || undefined } } });
                    alert('OpenAI config saved!');
                  }}>Save</button>
              </div>
            </details>
            <details style={{ fontSize: 13 }} onToggle={async (e) => {
              if ((e.target as HTMLDetailsElement).open) {
                const stored = (await chrome.storage.local.get('sf_ai_config')).sf_ai_config;
                if (stored?.anthropic) {
                  (document.getElementById('sf-anthropic-key') as HTMLInputElement).value = stored.anthropic.apiKey || '';
                  (document.getElementById('sf-anthropic-model') as HTMLInputElement).value = stored.anthropic.model || '';
                }
              }
            }}>
            </details>
            <details style={{ fontSize: 13 }} onToggle={async (e) => {
              if ((e.target as HTMLDetailsElement).open) {
                const stored = (await chrome.storage.local.get('sf_ai_config')).sf_ai_config;
                if (stored?.anthropic) {
                  (document.getElementById('sf-anthropic-key') as HTMLInputElement).value = stored.anthropic.apiKey || '';
                  (document.getElementById('sf-anthropic-model') as HTMLInputElement).value = stored.anthropic.model || '';
                }
              }
            }}>
              <summary style={{ cursor: 'pointer', fontWeight: 500, padding: '4px 0' }}>Anthropic Claude</summary>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                <input type="password" placeholder="sk-ant-..." id="sf-anthropic-key" style={{ fontSize: 12, padding: '8px 12px' }} />
                <input type="text" placeholder="Model (default: claude-3-haiku)" id="sf-anthropic-model" style={{ fontSize: 12, padding: '8px 12px' }} />
                <button class="btn btn-primary" style={{ fontSize: 12, padding: '6px 12px', alignSelf: 'flex-start' }}
                  onClick={async () => {
                    const key = (document.getElementById('sf-anthropic-key') as HTMLInputElement)?.value;
                    if (!key) return;
                    const model = (document.getElementById('sf-anthropic-model') as HTMLInputElement)?.value;
                    const prev = (await chrome.storage.local.get('sf_ai_config')).sf_ai_config || {};
                    await chrome.storage.local.set({ sf_ai_config: { ...prev, anthropic: { apiKey: key, model: model || undefined } } });
                    alert('Anthropic config saved!');
                  }}>Save</button>
              </div>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Install Page ── */
function InstallPage({ onInstalled }: { onInstalled: () => void }) {
  const code = useSignal(''), installError = useSignal(''), installSuccess = useSignal('');
  const testStatus = useSignal<Record<string, string>>({});
  const previewData = useSignal<{ meta: ScriptMeta; warnings: ParseWarning[]; hasBlock: boolean; existingScript: { id: string; name: string; version?: string } | null; } | null>(null);

  function doPreview() {
    const src = code.value.trim(); if (!src) return;
    const local = parseMetadataDetailed(src);
    previewData.value = { meta: local.meta, warnings: local.warnings, hasBlock: local.hasBlock, existingScript: null };
    sendMessage<typeof previewData.value>({ type: 'preview:script', code: src }).then(res => { if (res.success && res.data) previewData.value = res.data; }).catch(() => { previewData.value = { ...previewData.value!, existingScript: null }; });
  }

  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Install Script</h2>

      <details style={{ marginBottom: 24, background: 'var(--color-surface-2)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border-subtle)', overflow: 'hidden' }}>
        <summary style={{ padding: '12px 16px', cursor: 'pointer', fontWeight: 600, fontSize: 13, userSelect: 'none', display: 'flex', alignItems: 'center', gap: 8, listStyle: 'none' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          Test Scripts <span class="badge badge-info" style={{ marginLeft: 'auto' }}>{getTestScriptList().length}</span>
        </summary>
        <div style={{ padding: '0 16px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {getTestScriptList().map(ts => (
            <div key={ts.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--color-surface-3)', borderRadius: 'var(--radius-sm)' }}>
              <div><div style={{ fontWeight: 600, fontSize: 12 }}>{ts.name}</div><div class="text-muted">{ts.description}</div></div>
              <button class={`btn ${testStatus.value[ts.key] === 'installed' ? 'btn-secondary' : 'btn-primary'}`} style={{ fontSize: 11, padding: '4px 10px' }} disabled={testStatus.value[ts.key] === 'installing'}
                onClick={async () => { const s = getTestScript(ts.key); if (!s) return; testStatus.value = { ...testStatus.value, [ts.key]: 'installing' }; testStatus.value = { ...testStatus.value }; const res = await sendMessage({ type: 'install:script', code: s.code }); testStatus.value = { ...testStatus.value, [ts.key]: res.success ? 'installed' : 'error' }; testStatus.value = { ...testStatus.value }; if (res.success) onInstalled(); }}>
                {testStatus.value[ts.key] === 'installing' ? '...' : testStatus.value[ts.key] === 'installed' ? 'Installed' : testStatus.value[ts.key] === 'error' ? 'Retry' : 'Install'}
              </button>
            </div>
          ))}
        </div>
      </details>

      <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Manual Install</h3>
      <p class="text-muted" style={{ marginBottom: 12 }}>Paste userscript source code (.user.js format).</p>

      <textarea value={code.value} onInput={(e) => { code.value = (e.target as HTMLTextAreaElement).value; installError.value = ''; installSuccess.value = ''; previewData.value = null; }} rows={10}
        style={{ width: '100%', padding: 14, fontFamily: 'var(--font-mono)', fontSize: 12, borderRadius: 'var(--radius-sm)', border: `1px solid ${previewData.value ? 'var(--color-accent)' : 'var(--color-border-subtle)'}`, background: 'var(--color-surface-2)', color: 'var(--color-text)', resize: 'vertical', lineHeight: 1.7 }}
        placeholder={"// ==UserScript==\n// @name        My Script\n// @match       https://example.com/*\n// ==/UserScript==\n\n(function() {\n  'use strict';\n  console.log('Hello!');\n})();"} />
      {installError.value && <div style={{ padding: '8px 12px', background: 'var(--color-danger-bg)', color: 'var(--color-danger)', borderRadius: 'var(--radius-sm)', marginTop: 8, fontSize: 12 }}>{installError}</div>}
      {installSuccess.value && <div style={{ padding: '8px 12px', background: 'var(--color-success-bg)', color: 'var(--color-success)', borderRadius: 'var(--radius-sm)', marginTop: 8, fontSize: 12 }}>{installSuccess}</div>}

      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button class="btn btn-secondary" onClick={doPreview} disabled={!code.value.trim()}>Preview</button>
        <button class="btn btn-primary" onClick={async () => {
          if (!code.value.trim()) { installError.value = 'Please paste a script source'; return; }
          installError.value = ''; installSuccess.value = '';
          const res = await sendMessage({ type: 'install:script', code: code.value });
          if (res.success) { installSuccess.value = 'Installed!'; previewData.value = null; code.value = ''; onInstalled(); }
          else installError.value = res.error || 'Install failed';
        }} disabled={!code.value.trim()}>Install</button>
      </div>
      {previewData.value && <MetadataPreview meta={previewData.value.meta} warnings={previewData.value.warnings} hasBlock={previewData.value.hasBlock} existingScript={previewData.value.existingScript} scriptCode={code.value} />}
    </div>
  );
}

render(<Dashboard />, document.getElementById('app')!);
