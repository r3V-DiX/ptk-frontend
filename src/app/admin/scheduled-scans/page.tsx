'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, RefreshCw, CalendarClock, ChevronDown, ChevronRight, ToggleLeft, ToggleRight } from 'lucide-react';
import { adminService, AdminScheduledScan, AdminUser } from '@/features/admin/services/admin.service';
import { useToast } from '@/contexts/toast-context';

const ACTIVE_OPTS = ['ALL', 'active', 'paused'];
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

function FSelect({ value, onChange, opts, label }: { value: string; onChange: (v: string) => void; opts: string[]; label: string }) {
  return (
    <div style={{ position: 'relative' }}>
      <select value={value} onChange={e => onChange(e.target.value)} className="admin-select" style={{ minWidth: 110 }}>
        {opts.map(o => <option key={o} value={o}>{o === 'ALL' ? label : o.charAt(0).toUpperCase() + o.slice(1)}</option>)}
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

function DetailDrawer({ scan, map, onClose, onToggle }: {
  scan: AdminScheduledScan;
  map: Map<string, AdminUser>;
  onClose: () => void;
  onToggle: (id: string) => Promise<void>;
}) {
  const [toggling, setToggling] = useState(false);
  const { displayName, email }  = userInfo(scan.user_id, map);

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 'var(--z-modal)', display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'var(--admin-overlay)' }} />
      <div className="admin-drawer" style={{ position: 'relative', zIndex: 'var(--z-modal)', width: 420, maxWidth: '100vw', height: '100vh', background: 'var(--admin-bg)', borderLeft: '1px solid var(--admin-border-ui)', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--admin-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div>
            <div style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-primary)' }}>Scheduled Scan</div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', marginTop: 3 }}>
              {displayName}{email ? ` · ${email}` : ''}
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--admin-text-faint)', padding: 4, borderRadius: 'var(--radius-sm)', fontSize: 18, fontFamily: 'var(--font-sans)' }}>✕</button>
        </div>
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--admin-border)', flexShrink: 0 }}>
          <button
            disabled={toggling}
            onClick={async () => { setToggling(true); await onToggle(scan.id); setToggling(false); onClose(); }}
            className="admin-btn admin-btn-accent"
            style={{ width: '100%', justifyContent: 'center', gap: 8 }}
          >
            {toggling
              ? <div className="admin-spinner" style={{ width: 14, height: 14 }} />
              : (scan.is_active ? <ToggleRight size={15} /> : <ToggleLeft size={15} />)}
            {scan.is_active ? 'Pause Schedule' : 'Resume Schedule'}
          </button>
        </div>
        <div style={{ padding: '0 24px', flex: 1 }}>
          {[
            { label: 'Label',     value: scan.label ?? '—' },
            { label: 'Target',    value: scan.target ?? '—' },
            { label: 'User',      value: displayName + (email ? ` · ${email}` : '') },
            { label: 'Cron',      value: scan.cron_expression, mono: true },
            { label: 'Preset',    value: scan.preset_key ?? '—' },
            { label: 'Run Count', value: String(scan.run_count) },
            { label: 'Next Run',  value: scan.next_run_at  ? new Date(scan.next_run_at).toLocaleString()  : '—' },
            { label: 'Last Run',  value: scan.last_run_at  ? new Date(scan.last_run_at).toLocaleString()  : '—' },
            { label: 'Created',   value: scan.created_at   ? new Date(scan.created_at).toLocaleString()   : '—' },
          ].map(f => (
            <div key={f.label} style={{ padding: '13px 0', borderBottom: '1px solid var(--admin-border)', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-disabled)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>{f.label}</span>
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-secondary)', wordBreak: 'break-all', fontFamily: f.mono ? 'var(--font-mono)' : undefined }}>{f.value}</span>
            </div>
          ))}
          {(scan.tools ?? []).length > 0 && (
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

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminScheduledScansPage() {
  const [scans, setScans]       = useState<AdminScheduledScan[]>([]);
  const [total, setTotal]       = useState(0);
  const [offset, setOffset]     = useState(0);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminScheduledScan | null>(null);
  const [userMap, setUserMap]   = useState<Map<string, AdminUser>>(new Map());
  const { success, error: showError } = useToast();

  const [search, setSearch] = useState('');
  const [active, setActive] = useState('ALL');
  const [userId, setUserId] = useState('');

  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch user list once for name resolution
  useEffect(() => {
    adminService.listUsers(0, 200).then(users => {
      setUserMap(new Map(users.map(u => [u.id, u])));
    }).catch(() => {});
  }, []);

  const load = useCallback(async (off = 0) => {
    setLoading(true); setError(null);
    try {
      const res = await adminService.listScheduledScans({
        search:  search  || undefined,
        active:  active === 'active' ? true : active === 'paused' ? false : undefined,
        user_id: userId  || undefined,
        skip:    off,
        limit:   PAGE_SIZE,
      });
      setScans(res.items); setTotal(res.total); setOffset(off);
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string }; message?: string };
      setError(e?.error?.detail ?? e?.message ?? 'Failed to load');
    } finally { setLoading(false); }
  }, [search, active, userId]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => load(0), search || userId ? 400 : 0);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [load]);

  const handleToggle = async (id: string) => {
    try {
      const updated = await adminService.toggleScheduledScan(id);
      setScans(prev => prev.map(s => s.id === id ? updated : s));
      success(`Schedule ${updated.is_active ? 'resumed' : 'paused'}`);
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string } };
      showError(e?.error?.detail ?? 'Toggle failed');
    }
  };

  const fmtDate = (d: string | null) => {
    if (!d) return '—';
    try { return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch { return d; }
  };

  const totalPages  = Math.ceil(total / PAGE_SIZE);
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const hasFilters  = !!(search || active !== 'ALL' || userId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)', maxWidth: 'var(--content-max-width)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
        <div>
          <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--admin-text-primary)', margin: 0, letterSpacing: '-0.02em' }}>Scheduled Scans</h1>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)', margin: '5px 0 0' }}>All recurring scan schedules · {total.toLocaleString()} total</p>
        </div>
        <button onClick={() => load(offset)} className="admin-btn admin-btn-ghost"><RefreshCw size={13} /> Refresh</button>
      </div>

      <div className="admin-filter-bar">
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search size={13} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-faint)', pointerEvents: 'none' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by target…"
            className="admin-input" style={{ width: '100%', paddingLeft: 32, boxSizing: 'border-box' }} />
        </div>
        <input value={userId} onChange={e => setUserId(e.target.value)} placeholder="Filter by user ID…" className="admin-input" style={{ minWidth: 180 }} />
        <FSelect value={active} onChange={setActive} opts={ACTIVE_OPTS} label="Status" />
        {hasFilters && (
          <button onClick={() => { setSearch(''); setActive('ALL'); setUserId(''); }}
            className="admin-btn admin-btn-ghost" style={{ color: 'var(--admin-text-faint)' }}>Clear</button>
        )}
      </div>

      <div className="admin-card" style={{ overflow: 'hidden' }}>
        <div className="admin-sched-grid admin-table-header">
          <span className="admin-sched-hide-md">Target</span>
          <span className="admin-sched-hide-md">User</span>
          <span>Cron</span>
          <span>Status</span>
          <span className="admin-sched-hide-lg">Runs</span>
          <span className="admin-sched-hide-lg">Next Run</span>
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
            <CalendarClock size={32} style={{ display: 'block', margin: '0 auto 12px', opacity: 0.3 }} />
            No scheduled scans
          </div>
        ) : scans.map(scan => (
          <div key={scan.id} onClick={() => setSelected(scan)} className="admin-sched-grid"
            style={{ padding: '10px var(--space-lg)', borderBottom: '1px solid var(--admin-border)', alignItems: 'center', cursor: 'pointer', fontSize: 'var(--text-sm)', transition: 'background var(--transition-fast)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}>
            <span className="admin-sched-hide-md" style={{ color: 'var(--admin-text-primary)', fontWeight: 'var(--font-medium)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)' }}>{scan.target ?? scan.label ?? '—'}</span>
            <div className="admin-sched-hide-md"><UserCell userId={scan.user_id} map={userMap} /></div>
            <span style={{ color: 'var(--admin-text-muted)', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)' }}>{scan.cron_expression}</span>
            <div>
              <span className="admin-badge" style={{
                background: scan.is_active ? 'color-mix(in srgb, var(--admin-success) 12%, transparent)' : 'color-mix(in srgb, var(--admin-text-muted) 12%, transparent)',
                color: scan.is_active ? 'var(--admin-success)' : 'var(--admin-text-muted)',
                border: `1px solid color-mix(in srgb, ${scan.is_active ? 'var(--admin-success)' : 'var(--admin-text-muted)'} 20%, transparent)`,
              }}>{scan.is_active ? 'Active' : 'Paused'}</span>
            </div>
            <span className="admin-sched-hide-lg" style={{ color: 'var(--admin-text-faint)', fontSize: 'var(--text-xs)' }}>{scan.run_count}</span>
            <span className="admin-sched-hide-lg" style={{ color: 'var(--admin-text-faint)', fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)' }}>{fmtDate(scan.next_run_at)}</span>
            <ChevronRight size={13} style={{ color: 'var(--admin-text-disabled)', flexShrink: 0 }} />
          </div>
        ))}
      </div>

      {!loading && total > PAGE_SIZE && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)' }}>{offset + 1}–{Math.min(offset + PAGE_SIZE, total)} of {total.toLocaleString()}</span>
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

      {selected && <DetailDrawer scan={selected} map={userMap} onClose={() => setSelected(null)} onToggle={handleToggle} />}

    </div>
  );
}
