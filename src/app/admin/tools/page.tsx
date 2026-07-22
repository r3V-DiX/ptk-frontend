'use client';

import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Wrench, CheckCircle2, XCircle, ChevronRight, Play, Minus } from 'lucide-react';
import { adminService, AdminToolConfig } from '@/features/admin/services/admin.service';
import { useToast } from '@/contexts/toast-context';

// ─── Sub-components ───────────────────────────────────────────────────────────

function ToggleSwitch({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button disabled={disabled} onClick={() => onChange(!checked)} style={{ width: 36, height: 20, borderRadius: 10, border: 'none', cursor: disabled ? 'not-allowed' : 'pointer', padding: 0, position: 'relative', flexShrink: 0, background: checked ? 'var(--admin-success)' : 'var(--admin-border-ui)', transition: 'background var(--transition-fast)', outline: 'none' }}>
      <span style={{ position: 'absolute', top: 2, left: checked ? 18 : 2, width: 16, height: 16, borderRadius: '50%', background: '#fff', transition: 'left 180ms cubic-bezier(.4,0,.2,1)', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
    </button>
  );
}

function BinaryStatus({ tool }: { tool: AdminToolConfig }) {
  if (!tool.requires_binary) {
    return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 'var(--text-xs)', color: 'var(--admin-text-disabled)' }}><Minus size={12} /> N/A</span>;
  }
  if (tool.binary_present === true) {
    return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 'var(--text-xs)', color: 'var(--admin-success)', fontWeight: 'var(--font-semibold)' }}><CheckCircle2 size={13} /> Found</span>;
  }
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 'var(--text-xs)', color: 'var(--admin-error)', fontWeight: 'var(--font-semibold)' }}><XCircle size={13} /> Missing</span>;
}

// ─── Drawer ───────────────────────────────────────────────────────────────────

function ToolDetailDrawer({ tool, onClose, onSave, onTest }: {
  tool: AdminToolConfig;
  onClose: () => void;
  onSave: (id: string, data: { is_enabled?: boolean; binary_path_override?: string }) => Promise<void>;
  onTest: (id: string) => Promise<{ healthy: boolean; path: string; error: string | null }>;
}) {
  const [enabled,    setEnabled]    = useState(tool.is_enabled);
  const [binaryPath, setBinaryPath] = useState(tool.binary_path_override ?? '');
  const [saving,     setSaving]     = useState(false);
  const [testing,    setTesting]    = useState(false);
  const [testResult, setTestResult] = useState<{ healthy: boolean; path: string; error: string | null } | null>(null);

  const handleSave = async () => {
    setSaving(true);
    try { await onSave(tool.tool_id, { is_enabled: enabled, binary_path_override: binaryPath }); onClose(); }
    finally { setSaving(false); }
  };

  const handleTest = async () => {
    setTesting(true); setTestResult(null);
    try { setTestResult(await onTest(tool.tool_id)); }
    catch { setTestResult({ healthy: false, path: '', error: 'Test request failed' }); }
    finally { setTesting(false); }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 'var(--z-modal)', display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'var(--admin-overlay)' }} />
      <div className="admin-drawer" style={{ position: 'relative', zIndex: 'var(--z-modal)', width: 440, maxWidth: '100vw', height: '100vh', background: 'var(--admin-bg)', borderLeft: '1px solid var(--admin-border-ui)', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--admin-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div>
            <div style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-primary)', fontFamily: 'var(--font-mono)' }}>{tool.tool_id}</div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', marginTop: 3 }}>
              {tool.requires_binary ? 'Requires binary' : 'Pure Python — no binary needed'}
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--admin-text-faint)', padding: 4, fontSize: 18, fontFamily: 'var(--font-sans)' }}>✕</button>
        </div>

        <div style={{ padding: '20px 24px', flex: 1 }}>
          {/* Enable toggle */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--admin-border)', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-primary)' }}>Enabled</div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', marginTop: 2 }}>Allow this tool to run in scans</div>
            </div>
            <ToggleSwitch checked={enabled} onChange={setEnabled} />
          </div>

          {/* Binary status card */}
          {tool.requires_binary && (
            <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-md)', marginBottom: 16, background: tool.binary_present ? 'color-mix(in srgb, var(--admin-success) 8%, var(--admin-surface))' : 'color-mix(in srgb, var(--admin-error) 8%, var(--admin-surface))', border: `1px solid color-mix(in srgb, ${tool.binary_present ? 'var(--admin-success)' : 'var(--admin-error)'} 20%, transparent)` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: tool.resolved_path ? 6 : 0 }}>
                {tool.binary_present
                  ? <CheckCircle2 size={14} style={{ color: 'var(--admin-success)', flexShrink: 0 }} />
                  : <XCircle      size={14} style={{ color: 'var(--admin-error)',   flexShrink: 0 }} />}
                <span style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-semibold)', color: tool.binary_present ? 'var(--admin-success)' : 'var(--admin-error)' }}>
                  {tool.binary_present ? 'Binary found' : 'Binary not found on server'}
                </span>
              </div>
              {tool.resolved_path && (
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-muted)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>{tool.resolved_path}</div>
              )}
              {!tool.binary_present && (
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', marginTop: 6, lineHeight: 1.5 }}>
                  Install <code style={{ fontFamily: 'var(--font-mono)', background: 'var(--admin-surface-2)', padding: '1px 5px', borderRadius: 3 }}>{tool.binary_path_override || tool.tool_id}</code> on the server and restart, or set a binary path override below.
                </div>
              )}
            </div>
          )}

          {/* Binary path override */}
          {tool.requires_binary && (
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 6 }}>Binary Path Override</label>
              <input value={binaryPath} onChange={e => setBinaryPath(e.target.value)}
                placeholder={`Leave empty to use "${tool.tool_id}" from PATH`}
                className="admin-input" style={{ width: '100%', boxSizing: 'border-box', fontFamily: 'var(--font-mono)' }} />
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', marginTop: 4 }}>Absolute path or command name resolvable from PATH</div>
            </div>
          )}

          {/* Live test result */}
          {testResult && (
            <div style={{ marginBottom: 20, padding: '12px 14px', borderRadius: 'var(--radius-md)', background: testResult.healthy ? 'color-mix(in srgb, var(--admin-success) 8%, var(--admin-surface))' : 'color-mix(in srgb, var(--admin-error) 8%, var(--admin-surface))', border: `1px solid color-mix(in srgb, ${testResult.healthy ? 'var(--admin-success)' : 'var(--admin-error)'} 25%, transparent)` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--text-sm)', fontWeight: 'var(--font-semibold)', color: testResult.healthy ? 'var(--admin-success)' : 'var(--admin-error)' }}>
                {testResult.healthy ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                {testResult.healthy ? 'Test passed — binary found' : 'Test failed — binary not found'}
              </div>
              {testResult.path && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-muted)', fontFamily: 'var(--font-mono)', marginTop: 4 }}>{testResult.path}</div>}
              {testResult.error && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-error)', marginTop: 4 }}>{testResult.error}</div>}
            </div>
          )}

          {/* Stats */}
          <div style={{ borderTop: '1px solid var(--admin-border)' }}>
            {[
              { label: 'Run Count',  value: String(tool.run_count) },
              { label: 'Last Run',   value: tool.last_run_at ? new Date(tool.last_run_at).toLocaleString() : '—' },
              { label: 'Last Error', value: tool.last_error ?? '—', error: !!tool.last_error },
              { label: 'Updated',    value: tool.updated_at ? new Date(tool.updated_at).toLocaleString() : '—' },
            ].map(f => (
              <div key={f.label} style={{ padding: '10px 0', borderBottom: '1px solid var(--admin-border)', display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-disabled)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>{f.label}</span>
                <span style={{ fontSize: 'var(--text-sm)', color: f.error ? 'var(--admin-error)' : 'var(--admin-text-secondary)', wordBreak: 'break-all' }}>{f.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ padding: '16px 24px', borderTop: '1px solid var(--admin-border)', display: 'flex', gap: 'var(--space-sm)', flexShrink: 0 }}>
          {tool.requires_binary && (
            <button onClick={handleTest} disabled={testing} className="admin-btn admin-btn-ghost" style={{ flex: 1, justifyContent: 'center' }}>
              {testing ? <div className="admin-spinner" style={{ width: 14, height: 14 }} /> : <Play size={13} />}
              Test Binary
            </button>
          )}
          <button onClick={handleSave} disabled={saving} className="admin-btn admin-btn-accent" style={{ flex: 2, justifyContent: 'center' }}>
            {saving ? <div className="admin-spinner" style={{ width: 14, height: 14, borderTopColor: '#fff' }} /> : null}
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminToolsPage() {
  const [tools,    setTools]    = useState<AdminToolConfig[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminToolConfig | null>(null);
  const { success } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { setTools(await adminService.listTools()); }
    catch (err: unknown) { const e = err as { error?: { detail?: string }; message?: string }; setError(e?.error?.detail ?? e?.message ?? 'Failed to load tools'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (id: string, data: { is_enabled?: boolean; binary_path_override?: string }) => {
    const updated = await adminService.updateTool(id, data);
    setTools(prev => prev.map(t => t.tool_id === id ? updated : t));
    success('Tool config saved');
  };

  const handleTest = async (id: string) => {
    const result = await adminService.testTool(id);
    setTools(prev => prev.map(t => t.tool_id === id ? { ...t, is_healthy: result.healthy, binary_present: result.healthy, resolved_path: result.path || null } : t));
    return result;
  };

  const fmtDate = (d: string | null) => {
    if (!d) return '—';
    try { return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }
    catch { return d; }
  };

  const enabled = tools.filter(t => t.is_enabled).length;
  const needBinary = tools.filter(t => t.requires_binary);
  const binaryOk   = needBinary.filter(t => t.binary_present).length;
  const binaryMiss = needBinary.filter(t => t.binary_present === false).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)', maxWidth: 'var(--content-max-width)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
        <div>
          <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--admin-text-primary)', margin: 0, letterSpacing: '-0.02em' }}>Tools</h1>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)', margin: '5px 0 0' }}>Scan tool health and binary status</p>
        </div>
        <button onClick={load} className="admin-btn admin-btn-ghost"><RefreshCw size={13} /> Refresh</button>
      </div>

      {!loading && tools.length > 0 && (
        <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap' }}>
          {[
            { label: 'Total',          value: tools.length,  color: 'var(--admin-info)' },
            { label: 'Enabled',        value: enabled,       color: 'var(--admin-success)' },
            { label: 'Binaries OK',    value: binaryOk,      color: 'var(--admin-success)' },
            { label: 'Binaries Missing', value: binaryMiss,  color: binaryMiss > 0 ? 'var(--admin-error)' : 'var(--admin-text-muted)' },
          ].map(s => (
            <div key={s.label} className="admin-card" style={{ padding: '14px 18px', flex: 1, minWidth: 110 }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', fontWeight: 'var(--font-semibold)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>{s.label}</div>
              <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: s.color, lineHeight: 1 }}>{s.value}</div>
            </div>
          ))}
        </div>
      )}

      <div className="admin-card" style={{ overflow: 'hidden' }}>
        {/* Grid: tool | enabled | binary | last run | runs | chevron */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 64px 110px 90px 50px 28px', columnGap: 'var(--space-md)', padding: 'var(--space-sm) var(--space-lg)', alignItems: 'center' }} className="admin-table-header">
          <span>Tool</span>
          <span>Enabled</span>
          <span>Binary</span>
          <span>Last Run</span>
          <span>Runs</span>
          <span />
        </div>

        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-sm)', padding: 'var(--space-2xl) 0' }}>
            <div className="admin-spinner" /><span style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)' }}>Loading…</span>
          </div>
        ) : error ? (
          <div style={{ padding: 'var(--space-md) var(--space-lg)', color: 'var(--admin-error)', fontSize: 'var(--text-sm)' }}>{error}</div>
        ) : tools.length === 0 ? (
          <div style={{ padding: 'var(--space-xl) var(--space-lg)', textAlign: 'center', color: 'var(--admin-text-disabled)', fontSize: 'var(--text-sm)' }}>
            <Wrench size={32} style={{ display: 'block', margin: '0 auto 12px', opacity: 0.3 }} />No tools found
          </div>
        ) : tools.map(tool => (
          <div key={tool.tool_id} onClick={() => setSelected(tool)}
            style={{ display: 'grid', gridTemplateColumns: '1fr 64px 110px 90px 50px 28px', columnGap: 'var(--space-md)', padding: '10px var(--space-lg)', borderBottom: '1px solid var(--admin-border)', alignItems: 'center', cursor: 'pointer', fontSize: 'var(--text-sm)', transition: 'background var(--transition-fast)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}>
            <span style={{ color: 'var(--admin-text-primary)', fontWeight: 'var(--font-semibold)', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)' }}>{tool.tool_id}</span>
            <div>{tool.is_enabled
              ? <span className="admin-badge admin-badge-success">On</span>
              : <span className="admin-badge admin-badge-neutral">Off</span>}
            </div>
            <div><BinaryStatus tool={tool} /></div>
            <span style={{ color: 'var(--admin-text-faint)', fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)' }}>{fmtDate(tool.last_run_at)}</span>
            <span style={{ color: 'var(--admin-text-faint)', fontSize: 'var(--text-xs)' }}>{tool.run_count}</span>
            <ChevronRight size={13} style={{ color: 'var(--admin-text-disabled)', flexShrink: 0 }} />
          </div>
        ))}
      </div>

      {selected && (
        <ToolDetailDrawer tool={selected} onClose={() => setSelected(null)} onSave={handleSave} onTest={handleTest} />
      )}

    </div>
  );
}
