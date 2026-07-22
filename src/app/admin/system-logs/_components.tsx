'use client';

import { useState } from 'react';
import { Download, ChevronDown, ChevronRight, CheckCircle2, XCircle, Activity } from 'lucide-react';
import { SystemLog, SystemLogStats } from '@/features/admin/services/admin.service';

// ─── Stat card ────────────────────────────────────────────────────────────────

export function StatCard({ label, value, icon, accentVar }: {
  label: string; value: number; icon: React.ReactNode; accentVar: string;
}) {
  return (
    <div className="admin-card" style={{ padding: '18px 22px', flex: 1, minWidth: 140 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', fontWeight: 'var(--font-semibold)', letterSpacing: '0.03em', textTransform: 'uppercase' }}>
          {label}
        </span>
        <span style={{ color: accentVar, width: 32, height: 32, background: `color-mix(in srgb, ${accentVar} 14%, transparent)`, borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          {icon}
        </span>
      </div>
      <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--admin-text-primary)', lineHeight: 1 }}>
        {value.toLocaleString()}
      </div>
    </div>
  );
}

export function StatCards({ stats }: { stats: SystemLogStats }) {
  return (
    <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap' }}>
      <StatCard label="Total"   value={stats.total}   icon={<Activity size={15} />}     accentVar="var(--admin-info)" />
      <StatCard label="Success" value={stats.success} icon={<CheckCircle2 size={15} />} accentVar="var(--admin-success)" />
      <StatCard label="Failed"  value={stats.failed}  icon={<XCircle size={15} />}      accentVar="var(--admin-error)" />
    </div>
  );
}

// ─── Log detail drawer ────────────────────────────────────────────────────────

export function LogDetailDrawer({ log, onClose }: { log: SystemLog; onClose: () => void }) {
  const successColor = log.success ? 'var(--admin-success)' : 'var(--admin-error)';
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 'var(--z-modal)', display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'var(--admin-overlay)' }} />
      <div className="admin-drawer" style={{ position: 'relative', zIndex: 'var(--z-modal)', width: 420, maxWidth: '100vw', height: '100vh', background: 'var(--admin-bg)', borderLeft: '1px solid var(--admin-border-ui)', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--admin-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div>
            <div style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-primary)' }}>Log Details</div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', marginTop: 3 }}>#{String(log.id).slice(0, 8)}</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--admin-text-faint)', padding: 4, borderRadius: 'var(--radius-sm)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--admin-text-primary)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--admin-text-faint)'; }}>
            <XCircle size={18} />
          </button>
        </div>

        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--admin-border)', flexShrink: 0 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 'var(--radius-pill)', background: `color-mix(in srgb, ${successColor} 14%, transparent)`, color: successColor, fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)', marginBottom: 10 }}>
            {log.success ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
            {log.status}
          </div>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-secondary)', margin: 0, lineHeight: 1.5 }}>{log.description}</p>
        </div>

        <div style={{ padding: '0 24px', flex: 1 }}>
          {[
            { label: 'Event', value: log.event }, { label: 'User', value: log.userName ?? '—' },
            { label: 'Email', value: log.email ?? '—' }, { label: 'IP Address', value: log.ipAddress ?? '—' },
            { label: 'Timestamp', value: new Date(log.createdAt).toLocaleString() },
          ].map(f => (
            <div key={f.label} style={{ padding: '14px 0', borderBottom: '1px solid var(--admin-border)', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-disabled)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>{f.label}</span>
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-secondary)', wordBreak: 'break-all' }}>{f.value}</span>
            </div>
          ))}
          {log.userAgent && (
            <div style={{ padding: '14px 0', borderBottom: '1px solid var(--admin-border)' }}>
              <span style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-disabled)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 4 }}>User Agent</span>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', wordBreak: 'break-all', lineHeight: 1.5 }}>{log.userAgent}</span>
            </div>
          )}
          {log.metadata && Object.keys(log.metadata).length > 0 && (
            <div style={{ padding: '14px 0' }}>
              <span style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-disabled)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 8 }}>Metadata</span>
              <pre style={{ background: 'var(--admin-surface)', border: '1px solid var(--admin-border-ui)', borderRadius: 'var(--radius-md)', padding: '12px 14px', fontSize: 'var(--text-xs)', color: 'var(--admin-text-muted)', overflow: 'auto', margin: 0, lineHeight: 1.6 }}>
                {JSON.stringify(log.metadata, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Log row ──────────────────────────────────────────────────────────────────

export function LogRow({ log, onClick }: { log: SystemLog; onClick: () => void }) {
  const successColor = log.success ? 'var(--admin-success)' : 'var(--admin-error)';
  const formatTime = (d: string) => {
    try { return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }); }
    catch { return d; }
  };
  return (
    <div onClick={onClick} className="admin-logs-grid"
      style={{ padding: '12px var(--space-lg)', borderBottom: '1px solid var(--admin-border)', alignItems: 'center', cursor: 'pointer', fontSize: 'var(--text-sm)', transition: 'background var(--transition-fast)' }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)'; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}>
      <span className="admin-logs-hide-md" style={{ color: 'var(--admin-text-faint)', fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)', letterSpacing: '-0.01em' }}>{formatTime(log.createdAt)}</span>
      <span style={{ color: 'var(--admin-text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: 12, fontWeight: 'var(--font-medium)' }}>{log.description}</span>
      <span className="admin-logs-hide-md" style={{ color: 'var(--admin-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: 12, fontSize: 'var(--text-xs)' }}>{log.userName ?? log.email ?? '—'}</span>
      <span className="admin-logs-hide-sm admin-badge" style={{ background: 'var(--admin-info-subtle)', color: 'var(--admin-info)', border: '1px solid var(--admin-info-subtle)' }}>{log.type}</span>
      <span className="admin-badge" style={{ background: `color-mix(in srgb, ${successColor} 12%, transparent)`, color: successColor, border: `1px solid color-mix(in srgb, ${successColor} 20%, transparent)` }}>{log.status}</span>
      <ChevronRight size={13} style={{ color: 'var(--admin-text-disabled)', flexShrink: 0 }} />
    </div>
  );
}

// ─── Small helpers ────────────────────────────────────────────────────────────

export function FilterSelect({ value, onChange, options, label }: {
  value: string; onChange: (v: string) => void; options: string[]; label: string;
}) {
  return (
    <div style={{ position: 'relative' }}>
      <select value={value} onChange={e => onChange(e.target.value)} className="admin-select" style={{ minWidth: 130 }}>
        {options.map(o => <option key={o} value={o}>{o === 'ALL' ? label : o}</option>)}
      </select>
      <ChevronDown size={12} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-faint)', pointerEvents: 'none' }} />
    </div>
  );
}

export function ExportButton({ onExport }: { onExport: (f: 'csv' | 'json') => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(p => !p)} className="admin-btn admin-btn-ghost">
        <Download size={13} /> Export <ChevronDown size={11} />
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 'var(--z-raised)' }} />
          <div style={{ position: 'absolute', right: 0, top: '100%', marginTop: 4, zIndex: 'var(--z-overlay)', background: 'var(--admin-surface)', border: '1px solid var(--admin-border-ui)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--admin-shadow-dropdown)', overflow: 'hidden', minWidth: 120 }}>
            {(['csv', 'json'] as const).map(fmt => (
              <button key={fmt} onClick={() => { setOpen(false); onExport(fmt); }}
                style={{ display: 'block', width: '100%', padding: '10px 16px', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', fontSize: 'var(--text-sm)', color: 'var(--admin-text-secondary)', textTransform: 'uppercase' as const, fontFamily: 'var(--font-sans)', transition: 'background var(--transition-fast)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'none'; }}>
                {fmt.toUpperCase()}
              </button>
            ))}
          </div>
        </>
      )}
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
