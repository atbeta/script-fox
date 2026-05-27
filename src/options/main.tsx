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

const scripts = signal<StoredScript[]>([]);
const error = signal('');
const loading = signal(true);
const activeTab = signal<'scripts' | 'install' | 'settings'>('scripts');
const editingScriptId = signal<string | null>(null);
const searchQuery = signal('');

const filteredScripts = computed(() => {
  const q = searchQuery.value.toLowerCase();
  if (!q) return scripts.value;
  return scripts.value.filter(
    (s) =>
      s.name.toLowerCase().includes(q) ||
      (s.meta.description || '').toLowerCase().includes(q) ||
      s.meta.namespace?.toLowerCase().includes(q)
  );
});

async function loadScripts() {
  try {
    const res = await sendMessage<StoredScript[]>({ type: 'get:scripts' });
    if (res.success && res.data) scripts.value = res.data;
    else error.value = res.error || 'Failed to load scripts';
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
}

function Dashboard() {
  useEffect(() => { loadScripts(); }, []);

  const tabs = ['scripts', 'install', 'settings'] as const;
  const labels: Record<string, string> = { scripts: 'Scripts', install: 'Install', settings: 'Settings' };

  return (
    <div style={{ maxWidth: 840, margin: '0 auto', padding: '32px 24px' }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
            <rect width="24" height="24" rx="6" fill="url(#hdg)" />
            <path d="M7 8l5 4-5 4V8z" fill="#fff" />
            <path d="M12 8l5 4-5 4V8z" fill="#fff" opacity=".6" />
            <defs>
              <linearGradient id="hdg" x1="0" y1="0" x2="24" y2="24">
                <stop stop-color="#6366f1" /><stop offset="1" stop-color="#a855f7" />
              </linearGradient>
            </defs>
          </svg>
          <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>ScriptFox</h1>
        </div>
      </header>

      <nav style={{ display: 'flex', gap: 4, marginBottom: 28, padding: 4, background: 'var(--color-bg-subtle)', borderRadius: 'var(--radius-md)' }}>
        {tabs.map((tab) => (
          <button
            key={tab}
            class={activeTab.value === tab ? 'btn-primary' : 'btn-ghost'}
            onClick={() => { activeTab.value = tab; editingScriptId.value = null; }}
            style={{
              flex: 1, padding: '8px 16px', fontSize: 13, fontWeight: 600,
              borderRadius: 'var(--radius-sm)',
              ...(activeTab.value === tab ? {} : { boxShadow: 'none' }),
            }}
          >
            {labels[tab]}
          </button>
        ))}
      </nav>

      {activeTab.value === 'scripts' &&
        (editingScriptId.value ? (
          <EditorPage
            key={editingScriptId.value}
            scriptId={editingScriptId.value}
            scripts={scripts.value}
            onClose={() => { editingScriptId.value = null; loadScripts(); }}
          />
        ) : (
          <ScriptsList
            scripts={filteredScripts.value}
            loading={loading.value}
            error={error.value}
            searchQuery={searchQuery.value}
            onSearch={(q) => (searchQuery.value = q)}
            onEdit={(id) => (editingScriptId.value = id)}
            onRefresh={loadScripts}
            onGoToInstall={() => (activeTab.value = 'install')}
          />
        ))}

      {activeTab.value === 'install' && <InstallPage onInstalled={loadScripts} />}
      {activeTab.value === 'settings' && <SettingsTab />}
    </div>
  );
}

function ScriptsList({
  scripts: list, loading: ld, error: err, searchQuery: sq,
  onSearch, onEdit, onRefresh, onGoToInstall,
}: {
  scripts: StoredScript[]; loading: boolean; error: string; searchQuery: string;
  onSearch: (q: string) => void; onEdit: (id: string) => void;
  onRefresh: () => void; onGoToInstall: () => void;
}) {
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, flex: 1 }}>Scripts</h2>
        {list.length > 0 && (
          <span class="badge badge-neutral" style={{ fontWeight: 500 }}>
            {list.length} script{list.length !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      <div style={{ position: 'relative', marginBottom: 16 }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" stroke-width="2" stroke-linecap="round"
          style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
          <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
        </svg>
        <input
          type="text"
          value={sq}
          onInput={(e) => onSearch((e.target as HTMLInputElement).value)}
          placeholder="Search scripts..."
          style={{ width: '100%', padding: '9px 12px 9px 36px', fontSize: 13 }}
        />
      </div>

      {ld ? (
        <div style={{ textAlign: 'center', padding: 48, color: 'var(--color-text-muted)' }}>Loading...</div>
      ) : err ? (
        <div style={{ padding: 16, background: 'var(--color-danger-bg)', borderRadius: 'var(--radius-md)', color: 'var(--color-danger)', fontSize: 13 }}>{err}</div>
      ) : list.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '64px 0', color: 'var(--color-text-secondary)' }}>
          {sq ? (
            <p>No scripts match your search.</p>
          ) : (
            <div>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" stroke-width="1.5" style={{ marginBottom: 16, opacity: 0.4 }}>
                <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/>
              </svg>
              <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8, color: 'var(--color-text)' }}>Welcome to ScriptFox</h2>
              <p style={{ marginBottom: 4, fontSize: 14 }}>Your modern userscript manager.</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 400, margin: '20px auto', textAlign: 'left' }}>
                {[
                  ['1', 'Install a script', 'Go to the Install tab and paste a script from Greasy Fork.'],
                  ['2', 'Visit a matching site', 'Open any website matching the script\'s rules. It runs automatically.'],
                  ['3', 'Manage from popup', 'Click the extension icon to toggle scripts on the current page.'],
                ].map(([step, title, desc]) => (
                  <div key={step} style={{ display: 'flex', gap: 12, padding: 14, background: 'var(--color-bg-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }}>
                    <span style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--color-primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0 }}>{step}</span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 2 }}>{title}</div>
                      <div class="text-muted">{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
              <button class="btn btn-primary" style={{ marginTop: 8, padding: '8px 20px', fontSize: 13 }} onClick={onGoToInstall}>
                Install First Script
              </button>
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {list.map((s, i) => (
            <div
              key={s.id}
              class="animate-fade-in"
              style={{
                display: 'flex', alignItems: 'center', gap: 14,
                padding: '14px 18px',
                background: 'var(--color-bg-elevated)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--color-border)',
                boxShadow: 'var(--shadow-sm)',
                transition: 'border-color var(--duration-fast), box-shadow var(--duration-fast)',
                animationDelay: `${i * 30}ms`,
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: s.enabled ? 'var(--color-success)' : 'var(--color-text-muted)', flexShrink: 0 }} />
                  <span style={{ fontWeight: 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {s.name}
                  </span>
                  {s.meta.version && <span class="badge badge-neutral">v{s.meta.version}</span>}
                </div>
                <div class="text-muted truncate" style={{ marginLeft: 15, marginBottom: 4 }}>
                  {s.meta.description || 'No description'}
                </div>
                <div style={{ marginLeft: 15, display: 'flex', gap: 6 }}>
                  {s.meta.match.length > 0 && (
                    <span class="badge badge-info">{s.meta.match.length} match{s.meta.match.length > 1 ? 'es' : ''}</span>
                  )}
                  {s.meta.grant.filter(g => g !== 'none').length > 0 && (
                    <span class="badge badge-neutral">{s.meta.grant.filter(g => g !== 'none').length} API{s.meta.grant.length > 1 ? 's' : ''}</span>
                  )}
                  {!s.enabled && <span class="badge badge-warning">Disabled</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                <button class="btn btn-secondary" style={{ fontSize: 12, padding: '5px 10px' }} onClick={() => onEdit(s.id)}>Edit</button>
                <button class={`btn ${s.enabled ? 'btn-secondary' : 'btn-primary'}`}
                  style={{ fontSize: 12, padding: '5px 10px' }}
                  onClick={async () => {
                    await sendMessage({ type: 'toggle:script', scriptId: s.id, enabled: !s.enabled });
                    onRefresh();
                  }}>
                  {s.enabled ? 'Disable' : 'Enable'}
                </button>
                <button class="btn btn-ghost" style={{ fontSize: 12, padding: '5px 8px', color: 'var(--color-danger)' }}
                  onClick={async () => {
                    if (!confirm(`Delete "${s.name}"?`)) return;
                    await sendMessage({ type: 'delete:script', scriptId: s.id });
                    onRefresh();
                  }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EditorPage({
  scriptId, scripts: allScripts, onClose,
}: {
  scriptId: string; scripts: StoredScript[]; onClose: () => void;
}) {
  const script = allScripts.find((s) => s.id === scriptId);
  if (!script) { onClose(); return null; }

  const code = useSignal(script.code);
  const saveError = useSignal('');
  const saveSuccess = useSignal('');
  const saving = useSignal(false);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, flex: 1 }}>{script.name}</h2>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {script.meta.match.length > 0 && <span class="badge badge-info">{script.meta.match.length} matches</span>}
          {script.meta.grant.filter(g => g !== 'none').length > 0 && <span class="badge badge-neutral">{script.meta.grant.filter(g => g !== 'none').length} APIs</span>}
        </div>
      </div>

      {saveError.value && <div style={{ padding: '8px 12px', background: 'var(--color-danger-bg)', color: 'var(--color-danger)', borderRadius: 'var(--radius-sm)', marginBottom: 8, fontSize: 12 }}>{saveError}</div>}
      {saveSuccess.value && <div style={{ padding: '8px 12px', background: 'var(--color-success-bg)', color: 'var(--color-success)', borderRadius: 'var(--radius-sm)', marginBottom: 8, fontSize: 12 }}>{saveSuccess}</div>}

      <CodeEditor value={code.value} onChange={(v) => (code.value = v)} style={{ height: 460, overflow: 'auto', borderRadius: 'var(--radius-md)' }} />

      <div style={{ display: 'flex', gap: 8, marginTop: 12, justifyContent: 'flex-end' }}>
        <button class="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button class="btn btn-primary" disabled={saving.value} onClick={async () => {
          saving.value = true;
          saveError.value = '';
          saveSuccess.value = '';
          const res = await sendMessage({ type: 'update:script', scriptId, code: code.value });
          if (res.success) { saveSuccess.value = 'Saved!'; setTimeout(onClose, 600); }
          else { saveError.value = res.error || 'Save failed'; }
          saving.value = false;
        }}>{saving.value ? 'Saving...' : 'Save Changes'}</button>
      </div>
    </div>
  );
}

function SettingsTab() {
  const importStatus = useSignal('');
  const importError = useSignal('');

  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 24 }}>Settings</h2>

      <section style={{ padding: 20, background: 'var(--color-bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)', marginBottom: 16 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>Export Scripts</h3>
        <p class="text-muted" style={{ marginBottom: 14 }}>Download all scripts as a JSON file for backup or transfer.</p>
        <button class="btn btn-primary" onClick={async () => {
          const res = await sendMessage<string>({ type: 'export:scripts', format: 'json' });
          if (res.success && res.data) {
            const blob = new Blob([res.data], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `scriptfox-export-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
          }
        }}>Export All</button>
      </section>

      <section style={{ padding: 20, background: 'var(--color-bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>Import Scripts</h3>
        <p class="text-muted" style={{ marginBottom: 14 }}>Import scripts from a previously exported JSON file.</p>
        <input type="file" accept=".json"
          onChange={async (e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (!file) return;
            importStatus.value = ''; importError.value = '';
            try {
              const text = await file.text();
              JSON.parse(text);
              const res = await sendMessage<{ imported: number; skipped: number }>({ type: 'import:scripts', data: text, strategy: 'merge' });
              if (res.success && res.data) importStatus.value = `Imported ${res.data.imported} scripts (${res.data.skipped} skipped).`;
              else importError.value = res.error || 'Import failed';
            } catch { importError.value = 'Invalid JSON file'; }
          }}
          style={{ padding: '8px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', background: 'var(--color-bg)', color: 'var(--color-text)', fontSize: 13, width: '100%', cursor: 'pointer' }}
        />
        {importStatus.value && <p style={{ color: 'var(--color-success)', fontSize: 12, marginTop: 8 }}>{importStatus}</p>}
        {importError.value && <p style={{ color: 'var(--color-danger)', fontSize: 12, marginTop: 8 }}>{importError}</p>}
      </section>
    </div>
  );
}

function InstallPage({ onInstalled }: { onInstalled: () => void }) {
  const code = useSignal('');
  const installError = useSignal('');
  const installSuccess = useSignal('');
  const testStatus = useSignal<Record<string, string>>({});
  const previewData = useSignal<{
    meta: ScriptMeta; warnings: ParseWarning[]; hasBlock: boolean;
    existingScript: { id: string; name: string; version?: string } | null;
  } | null>(null);

  function doPreview() {
    const src = code.value.trim();
    if (!src) return;
    const local = parseMetadataDetailed(src);
    previewData.value = { meta: local.meta, warnings: local.warnings, hasBlock: local.hasBlock, existingScript: null };
    sendMessage<typeof previewData.value>({ type: 'preview:script', code: src })
      .then((res) => { if (res.success && res.data) previewData.value = res.data; })
      .catch(() => { previewData.value = { ...previewData.value!, existingScript: null }; });
  }

  async function doInstall() {
    if (!code.value.trim()) { installError.value = 'Please paste a script source'; return; }
    installError.value = ''; installSuccess.value = '';
    const res = await sendMessage({ type: 'install:script', code: code.value });
    if (res.success) {
      installSuccess.value = 'Script installed!';
      previewData.value = null; code.value = ''; onInstalled();
    } else { installError.value = res.error || 'Install failed'; }
  }

  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Install Script</h2>

      <details style={{ marginBottom: 24, background: 'var(--color-bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)', overflow: 'hidden' }}>
        <summary style={{ padding: '14px 18px', cursor: 'pointer', fontWeight: 600, fontSize: 14, userSelect: 'none', display: 'flex', alignItems: 'center', gap: 8, listStyle: 'none' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          Test Scripts
          <span class="badge badge-info" style={{ marginLeft: 'auto' }}>{getTestScriptList().length}</span>
        </summary>
        <div style={{ padding: '0 18px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {getTestScriptList().map((ts) => (
            <div key={ts.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: 'var(--color-bg-subtle)', borderRadius: 'var(--radius-sm)' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{ts.name}</div>
                <div class="text-muted">{ts.description}</div>
              </div>
              <button class={`btn ${testStatus.value[ts.key] === 'installed' ? 'btn-secondary' : 'btn-primary'}`}
                style={{ fontSize: 12, padding: '5px 10px' }}
                disabled={testStatus.value[ts.key] === 'installing'}
                onClick={async () => {
                  const s = getTestScript(ts.key); if (!s) return;
                  testStatus.value = { ...testStatus.value, [ts.key]: 'installing' };
                  testStatus.value = { ...testStatus.value };
                  const res = await sendMessage({ type: 'install:script', code: s.code });
                  testStatus.value = { ...testStatus.value, [ts.key]: res.success ? 'installed' : 'error' };
                  testStatus.value = { ...testStatus.value };
                  if (res.success) onInstalled();
                }}>
                {testStatus.value[ts.key] === 'installing' ? '...' : testStatus.value[ts.key] === 'installed' ? 'Installed' : testStatus.value[ts.key] === 'error' ? 'Retry' : 'Install'}
              </button>
            </div>
          ))}
        </div>
      </details>

      <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 10 }}>Manual Install</h3>
      <p class="text-muted" style={{ marginBottom: 12 }}>Paste a userscript source code (.user.js format).</p>

      <textarea value={code.value}
        onInput={(e) => { code.value = (e.target as HTMLTextAreaElement).value; installError.value = ''; installSuccess.value = ''; previewData.value = null; }}
        rows={12}
        style={{ width: '100%', padding: 14, fontFamily: 'var(--font-mono)', fontSize: 13, borderRadius: 'var(--radius-sm)', border: `1px solid ${previewData.value ? 'var(--color-primary)' : 'var(--color-border)'}`, background: 'var(--color-bg-elevated)', color: 'var(--color-text)', resize: 'vertical', lineHeight: 1.7, transition: 'border-color var(--duration-fast)' }}
        placeholder={"// ==UserScript==\n// @name        My Script\n// @match       https://example.com/*\n// ==/UserScript==\n\n(function() {\n  'use strict';\n  console.log('Hello from ScriptFox!');\n})();"}
      />

      {installError.value && <div style={{ padding: '8px 12px', background: 'var(--color-danger-bg)', color: 'var(--color-danger)', borderRadius: 'var(--radius-sm)', marginTop: 8, fontSize: 12 }}>{installError}</div>}
      {installSuccess.value && <div style={{ padding: '8px 12px', background: 'var(--color-success-bg)', color: 'var(--color-success)', borderRadius: 'var(--radius-sm)', marginTop: 8, fontSize: 12 }}>{installSuccess}</div>}

      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button class="btn btn-secondary" onClick={doPreview} disabled={!code.value.trim()}>Preview</button>
        <button class="btn btn-primary" onClick={doInstall} disabled={!code.value.trim()}>Install Script</button>
      </div>

      {previewData.value && (
        <MetadataPreview meta={previewData.value.meta} warnings={previewData.value.warnings} hasBlock={previewData.value.hasBlock} existingScript={previewData.value.existingScript} />
      )}
    </div>
  );
}

render(<Dashboard />, document.getElementById('app')!);
