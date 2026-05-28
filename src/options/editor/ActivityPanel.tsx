import { useSignal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { sendMessage } from '../../shared/messaging';

interface ScriptRunEvent {
  id: string; scriptId: string; scriptName: string;
  tabId?: number; url: string;
  type: 'inject' | 'error' | 'gm:xhr' | 'gm:storage' | 'menu';
  level: 'info' | 'warn' | 'error';
  message: string; detail?: unknown; createdAt: number;
}

const typeColors: Record<string, string> = {
  'gm:xhr': 'var(--color-info)',
  'gm:storage': 'var(--color-success)',
  'menu': 'var(--color-accent)',
  'error': 'var(--color-danger)',
  'inject': 'var(--color-text-secondary)',
};

const typeIcons: Record<string, string> = {
  'gm:xhr': '🌐',
  'gm:storage': '💾',
  'menu': '📋',
  'error': '❌',
  'inject': '▶️',
};

export function ActivityPanel({ scriptId }: { scriptId: string }) {
  const events = useSignal<ScriptRunEvent[]>([]);
  const loading = useSignal(true);

  async function loadEvents() {
    loading.value = true;
    const res = await sendMessage<ScriptRunEvent[]>({ type: 'debug:get-events', scriptId });
    if (res.success && res.data) events.value = res.data;
    loading.value = false;
  }

  useEffect(() => { loadEvents(); }, []);

  function formatTime(ts: number) {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  return (
    <div style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontWeight: 600, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-secondary)' }}>Activity</span>
        <button class="btn btn-ghost" style={{ fontSize: 10, padding: '2px 8px' }}
          onClick={() => { sendMessage({ type: 'debug:clear-events', scriptId }); events.value = []; }}>
          Clear
        </button>
      </div>

      {loading.value ? (
        <span class="text-muted">Loading...</span>
      ) : events.value.length === 0 ? (
        <span class="text-muted">No events yet. Interact with the script to see activity.</span>
      ) : (
        events.value.map(e => (
          <div key={e.id} style={{
            display: 'flex', gap: 8, padding: '6px 8px',
            borderRadius: 'var(--radius-sm)', background: 'var(--color-surface-3)',
            alignItems: 'flex-start',
          }}>
            <span style={{ fontSize: 14, flexShrink: 0 }}>{typeIcons[e.type] || '•'}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 500, wordBreak: 'break-all' }}>{e.message}</div>
              <div style={{ fontSize: 10, color: 'var(--color-text-muted)', marginTop: 1 }}>{formatTime(e.createdAt)}</div>
            </div>
            <span style={{
              width: 6, height: 6, borderRadius: '50%', flexShrink: 0, marginTop: 4,
              background: e.level === 'error' ? 'var(--color-danger)' : e.level === 'warn' ? 'var(--color-warning)' : 'var(--color-text-muted)',
            }} />
          </div>
        ))
      )}
    </div>
  );
}
