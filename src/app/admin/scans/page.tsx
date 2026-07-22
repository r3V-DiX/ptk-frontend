'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, RefreshCw, ScanLine, ChevronDown, ChevronRight } from 'lucide-react';
import { adminService, AdminScan, AdminUser } from '@/features/admin/services/admin.service';

const STATUS_CONFIG: Record<string, { label: string; colorVar: string }> = {
  pending:   { label: 'Pending',   colorVar: 'var(--admin-text-muted)' },
  running:   { label: 'Running',   colorVar: 'var(--admin-info)' },
  completed: { label: 'Completed', colorVar: 'var(--admin-success)' },
  failed:    { label: 'Failed',    colorVar: 'var(--admin-error)' },
  cancelled: { label: 'Cancelled', colorVar: 'var(--admin-warning)' },
};

const STATUS_OPTS = ['ALL', 'pending', 'running', 'completed', 'failed', 'cancelled'];
const PAGE_SIZE   = 50;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function userInfo(userId: string, map: Map<string, AdminUser>) {
  const u = map.get(userId);
  const firstName = u?.firstName ?? '';
  const lastName  = u?.lastName  ?? '';
  const fullName  = [firstName, lastName].filter(Boolean).join(' ');
  return {
    displayName: fullName || u?.email || userId.slice(0, 16) + '…',
    email:       u?.email ?? '',
    initials:    fullName
      ? `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase()
      : (u?.email?.[0] ?? '?').toUpperCase(),
  };
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status.toLowerCase()] ?? { label: status, colorVar: 'var(--admin-text-muted)' };
  return (
    <span className="admin-badge" style={{
      background: `color-mix(in srgb, ${cfg.colorVar} 12%, transparent)`,
      color: cfg.colorVar,
      border: `1px solid color-mix(in srgb, ${cfg.colorVar} 20%, transparent)`,
    }}>
      {cfg.label}
    </span>
  );
}

function UserCell({ userId, map }: { userId: string; map: Map<string, AdminUser> }) {
  const { displayName, email, initials } = userInfo(userId, map);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
      <div style={{ width: 26, height: 26, borderRadius: '50%', flexShrink: 0, background: 'var(--admin-accent-subtle)', border: '1px solid color-mix(in srgb, var(--admin-accent) 18%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: 'var(--admin-accent-text)' }}>
        {initials}
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ color: 'var(--admin-text-primary)', fontWeight: 'var(--font-medium)', fontSize: 'var(--text-xs)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{displayName}</div>
        {email && <div style={{ color: 'var(--admin-text-faint)', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{email}</div>}
      </div>
    </div>
  );
}

function ScanDetailDrawer({ scan, map, onClose }: { scan: AdminScan; map: Map<string, AdminUser>; onClose: () => void }) {
  const { displayName, email } = userInfo(scan.user_id, map);
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 'var(--z-modal)', display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'var(--admin-overlay)' }} />
      <div className="admin-drawer" style={{ position: 'relative', zIndex: 'var(--z-modal)', width: 420, maxWidth: '100vw', height: '100vh', background: 'var(--admin-bg)', borderLeft: '1px solid var(--admin-border-ui)', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--admin-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div>
            <div style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-primary)' }}>Scan Detail</div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', marginTop: 3, fontFamily: 'var(--font-mono)' }}>{scan.id}</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--admin-text-faint)', padding: 4, borderRadius: 'var(--radius-sm)', fontSize: 18, fontFamily: 'var(--font-sans)' }}>✕</button>
        </div>
        <div style={{ padding: '0 24px', flex: 1 }}>
          {[
            { label: 'Target',    value: scan.target },
            { label: 'User',      value: displayName + (email ? ` · ${email}` : '') },
            { label: 'Status',    value: scan.status },
            { label: 'Preset',    value: scan.preset ?? '—' },
            { label: 'Findings',  value: String(scan.findings_count) },
            { label: 'Created',   value: scan.created_at  ? new Date(scan.created_at).toLocaleString()  : '—' },
            { label: 'Started',   value: scan.started_at  ? new Date(scan.started_at).toLocaleString()  : '—' },
            { label: 'Completed', value: scan.completed_at ? new Date(scan.completed_at).toLocaleString() : '—' },
            { label: 'Duration',  value: scan.duration_seconds != null ? `${scan.duration_seconds}s` : '—' },
          ].map(f => (
            <div key={f.label} style={{ padding: '13px 0', borderBottom: '1px solid var(--admin-border)', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-disabled)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>{f.label}</span>
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-secondary)', wordBreak: 'break-all' }}>{f.value}</span>
            </div>
          ))}
          {scan.tools?.length > 0 && (
            <div style={{ padding: '13px 0' }}>
              <span style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-disabled)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 8 }}>Tools</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {scan.tools.map(t => <span key={t} className="admin-badge admin-badge-info">{t}</span>)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FSelect({ value, onChange, opts, label }: { value: string; onChange: (v: string) => void; opts: string[]; label: string }) {
  return (
    <div style={{ position: 'relative' }}>
      <select value={value} onChange={e => onChange(e.target.value)} className="admin-select" style={{ minWidth: 130 }}>
        {opts.map(o => <option key={o} value={o}>{o === 'ALL' ? label : o}</option>)}
      </select>
      <ChevronDown size={12} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-faint)', pointerEvents: 'none' }} />
    </div>
  );
}

function PagBtn({ disabled, onClick, children }: { disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button disabled={disabled} onClick={onClick} style={{ padding: '7px 12px', fontSize: 'var(--text-sm)', background: disabled ? 'transparent' : 'var(--admin-surface)', border: '1px solid var(--admin-border-ui)', borderRadius: 'var(--radius-md)', color: disabled ? 'var(--admin-text-disabled)' : 'var(--admin-text-muted)', cursor: disabled ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)' }}>
      {children}
    </button>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminScansPage() {
  const [scans, setScans]       = useState<AdminScan[]>([]);
  const [total, setTotal]       = useState(0);
  const [offset, setOffset]     = useState(0);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminScan | null>(null);
  const [userMap, setUserMap]   = useState<Map<string, AdminUser>>(new Map());

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [userId, setUserId] = useState('');

  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch user list once on mount for name resolution
  useEffect(() => {
    adminService.listUsers(0, 200).then(users => {
      setUserMap(new Map(users.map(u => [u.id, u])));
    }).catch(() => {});
  }, []);

  const load = useCallback(async (off = 0) => {
    setLoading(true); setError(null);
    try {
      const res = await adminService.listScans({
        search:  search  || undefined,
        status:  status !== 'ALL' ? status : undefined,
        user_id: userId  || undefined,
        skip:    off,
        limit:   PAGE_SIZE,
      });
      setScans(res.items);
      setTotal(res.total);
      setOffset(off);
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string }; message?: string };
      setError(e?.error?.detail ?? e?.message ?? 'Failed to load scans');
    } finally { setLoading(false); }
  }, [search, status, userId]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => load(0), search || userId ? 400 : 0);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [load]);

  const fmtDate = (d: string | null) => {
    if (!d) return '—';
    try { return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch { return d; }
  };

  const totalPages  = Math.ceil(total / PAGE_SIZE);
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const hasFilters  = !!(search || status !== 'ALL' || userId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)', maxWidth: 'var(--content-max-width)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
        <div>
          <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--admin-text-primary)', margin: 0, letterSpacing: '-0.02em' }}>All Scans</h1>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)', margin: '5px 0 0' }}>
            Every scan across all users · {total.toLocaleString()} total
          </p>
        </div>
        <button onClick={() => load(offset)} className="admin-btn admin-btn-ghost"><RefreshCw size={13} /> Refresh</button>
      </div>

      <div className="admin-filter-bar">
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search size={13} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-faint)', pointerEvents: 'none' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by target…"
            className="admin-input" style={{ width: '100%', paddingLeft: 32, boxSizing: 'border-box' }} />
        </div>
        <input value={userId} onChange={e => setUserId(e.target.value)} placeholder="Filter by user ID…"
          className="admin-input" style={{ minWidth: 180 }} />
        <FSelect value={status} onChange={setStatus} opts={STATUS_OPTS} label="Status" />
        {hasFilters && (
          <button onClick={() => { setSearch(''); setStatus('ALL'); setUserId(''); }}
            className="admin-btn admin-btn-ghost" style={{ color: 'var(--admin-text-faint)' }}>Clear</button>
        )}
      </div>

      <div className="admin-card" style={{ overflow: 'hidden' }}>
        <div className="admin-scans-grid admin-table-header">
          <span className="admin-scans-hide-md">Target</span>
          <span className="admin-scans-hide-md">User</span>
          <span>Status</span>
          <span className="admin-scans-hide-md">Findings</span>
          <span className="admin-scans-hide-lg">Tools</span>
          <span className="admin-scans-hide-lg">Created</span>
          <span className="admin-scans-hide-lg">Duration</span>
          <span />
        </div>

        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-sm)', padding: 'var(--space-2xl) 0' }}>
            <div className="admin-spinner" /><span style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)' }}>Loading…</span>
          </div>
        ) : error ? (
          <div style={{ padding: 'var(--space-md) var(--space-lg)', color: 'var(--admin-error)', fontSize: 'var(--text-sm)' }}>{error}</div>
        ) : scans.length === 0 ? (
          <div style={{ padding: 'var(--space-xl) var(--space-lg)', textAlign: 'center', color: 'var(--admin-text-disabled)', fontSize: 'var(--text-sm)' }}>
            <ScanLine size={32} style={{ display: 'block', margin: '0 auto 12px', opacity: 0.3 }} />
            No scans found
          </div>
        ) : scans.map(scan => (
          <div key={scan.id} onClick={() => setSelected(scan)} className="admin-scans-grid"
            style={{ padding: '10px var(--space-lg)', borderBottom: '1px solid var(--admin-border)', alignItems: 'center', cursor: 'pointer', fontSize: 'var(--text-sm)', transition: 'background var(--transition-fast)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}>
            <span className="admin-scans-hide-md" style={{ color: 'var(--admin-text-primary)', fontWeight: 'var(--font-medium)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)' }}>{scan.target}</span>
            <div className="admin-scans-hide-md"><UserCell userId={scan.user_id} map={userMap} /></div>
            <div><StatusBadge status={scan.status} /></div>
            <span className="admin-scans-hide-md" style={{ color: scan.findings_count > 0 ? 'var(--admin-error)' : 'var(--admin-text-faint)', fontWeight: scan.findings_count > 0 ? 'var(--font-semibold)' : undefined }}>{scan.findings_count}</span>
            <span className="admin-scans-hide-lg" style={{ color: 'var(--admin-text-faint)', fontSize: 'var(--text-xs)' }}>{(scan.tools ?? []).length}</span>
            <span className="admin-scans-hide-lg" style={{ color: 'var(--admin-text-faint)', fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)' }}>{fmtDate(scan.created_at)}</span>
            <span className="admin-scans-hide-lg" style={{ color: 'var(--admin-text-faint)', fontSize: 'var(--text-xs)' }}>{scan.duration_seconds != null ? `${scan.duration_seconds}s` : '—'}</span>
            <ChevronRight size={13} style={{ color: 'var(--admin-text-disabled)', flexShrink: 0 }} />
          </div>
        ))}
      </div>

      {!loading && total > PAGE_SIZE && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)' }}>
            {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} of {total.toLocaleString()}
          </span>
          <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
            {[
              { label: 'First',  off: 0,                            dis: currentPage === 1 },
              { label: '‹ Prev', off: offset - PAGE_SIZE,           dis: currentPage === 1 },
              { label: 'Next ›', off: offset + PAGE_SIZE,           dis: currentPage === totalPages },
              { label: 'Last',   off: (totalPages - 1) * PAGE_SIZE, dis: currentPage === totalPages },
            ].map(b => <PagBtn key={b.label} disabled={b.dis} onClick={() => load(b.off)}>{b.label}</PagBtn>)}
          </div>
        </div>
      )}

      {selected && <ScanDetailDrawer scan={selected} map={userMap} onClose={() => setSelected(null)} />}
    </div>
  );
}
