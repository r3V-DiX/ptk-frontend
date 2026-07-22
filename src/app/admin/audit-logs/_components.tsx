'use client';

import { ChevronRight, ChevronDown } from 'lucide-react';
import { AuditLog } from '@/features/admin/services/admin.service';

const LEVEL_VARS: Record<string, string> = {
  info:     'var(--admin-info)',
  warning:  'var(--admin-warning)',
  error:    'var(--admin-error)',
  critical: 'var(--admin-accent)',
};

// ─── Detail panel ─────────────────────────────────────────────────────────────

export function DetailPanel({ log, onClose }: { log: AuditLog; onClose: () => void }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 'var(--z-modal)', display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'var(--admin-overlay)' }} />
      <div className="admin-drawer" style={{ position: 'relative', zIndex: 'var(--z-modal)', width: 400, maxWidth: '100vw', height: '100vh', background: 'var(--admin-bg)', borderLeft: '1px solid var(--admin-border-ui)', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--admin-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div>
            <div style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-primary)' }}>Audit Log Detail</div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', marginTop: 3 }}>#{String(log.id).slice(0, 8)}</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--admin-text-faint)', padding: 4, borderRadius: 'var(--radius-sm)', fontSize: 18, fontFamily: 'var(--font-sans)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--admin-text-primary)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--admin-text-faint)'; }}>
            ✕
          </button>
        </div>

        <div style={{ padding: '0 24px', flex: 1 }}>
          {[
            { label: 'Category', value: log.category }, { label: 'Action', value: log.action },
            { label: 'Level', value: log.level }, { label: 'Message', value: log.message },
            { label: 'User', value: log.user_email ?? log.user_id ?? '—' },
            { label: 'Path', value: log.path ?? '—' }, { label: 'Method', value: log.method ?? '—' },
            { label: 'Status Code', value: log.status_code?.toString() ?? '—' },
            { label: 'Timestamp', value: new Date(log.created_at).toLocaleString() },
          ].map(f => (
            <div key={f.label} style={{ padding: '13px 0', borderBottom: '1px solid var(--admin-border)', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-disabled)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>{f.label}</span>
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-secondary)', wordBreak: 'break-all' }}>{f.value}</span>
            </div>
          ))}
          {log.detail && Object.keys(log.detail).length > 0 && (
            <div style={{ padding: '14px 0' }}>
              <span style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-disabled)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 8 }}>Detail</span>
              <pre style={{ background: 'var(--admin-surface)', border: '1px solid var(--admin-border-ui)', borderRadius: 'var(--radius-md)', padding: '12px 14px', fontSize: 'var(--text-xs)', color: 'var(--admin-text-muted)', overflow: 'auto', margin: 0, lineHeight: 1.6 }}>
                {JSON.stringify(log.detail, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Row ──────────────────────────────────────────────────────────────────────

export function AuditRow({ log, onClick }: { log: AuditLog; onClick: () => void }) {
  const lvlColor = LEVEL_VARS[log.level] ?? 'var(--admin-text-muted)';
  const fmt = (d: string) => {
    try { return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch { return d; }
  };
  return (
    <div onClick={onClick} className="admin-audit-grid"
      style={{ padding: '12px var(--space-lg)', borderBottom: '1px solid var(--admin-border)', alignItems: 'center', cursor: 'pointer', fontSize: 'var(--text-sm)', transition: 'background var(--transition-fast)' }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)'; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}>
      <span className="admin-audit-hide-md" style={{ color: 'var(--admin-text-faint)', fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)', letterSpacing: '-0.01em' }}>{fmt(log.created_at)}</span>
      <span className="admin-badge admin-audit-hide-sm" style={{ background: `color-mix(in srgb, ${lvlColor} 12%, transparent)`, color: lvlColor, textTransform: 'uppercase', border: `1px solid color-mix(in srgb, ${lvlColor} 20%, transparent)` }}>{log.level}</span>
      <span style={{ color: 'var(--admin-text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: 12, fontWeight: 'var(--font-medium)' }}>{log.message}</span>
      <span className="admin-audit-hide-md" style={{ color: 'var(--admin-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 'var(--text-xs)' }}>{log.user_email ?? log.user_id ?? '—'}</span>
      <span className="admin-badge" style={{ background: 'var(--admin-info-subtle)', color: 'var(--admin-info)', textTransform: 'uppercase', border: '1px solid var(--admin-info-subtle)' }}>{log.category}</span>
      <ChevronRight size={13} style={{ color: 'var(--admin-text-disabled)', flexShrink: 0 }} />
    </div>
  );
}

// ─── Small helpers ────────────────────────────────────────────────────────────

export function FSelect({ value, onChange, opts, label }: { value: string; onChange: (v: string) => void; opts: string[]; label: string }) {
  return (
    <div style={{ position: 'relative' }}>
      <select value={value} onChange={e => onChange(e.target.value)} className="admin-select" style={{ minWidth: 110 }}>
        {opts.map(o => <option key={o} value={o}>{o === 'ALL' ? label : o}</option>)}
      </select>
      <ChevronDown size={12} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-faint)', pointerEvents: 'none' }} />
    </div>
  );
}

export function PagBtn({ disabled, onClick, children }: { disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button disabled={disabled} onClick={onClick} style={{ padding: '7px 12px', fontSize: 'var(--text-sm)', background: disabled ? 'transparent' : 'var(--admin-surface)', border: '1px solid var(--admin-border-ui)', borderRadius: 'var(--radius-md)', color: disabled ? 'var(--admin-text-disabled)' : 'var(--admin-text-muted)', cursor: disabled ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)' }}>
      {children}
    </button>
  );
}
