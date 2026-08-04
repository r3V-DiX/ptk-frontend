'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, RefreshCw, ClipboardList, Trash2 } from 'lucide-react';
import { adminService, AuditLog } from '@/features/admin/services/admin.service';
import { DetailPanel, AuditRow, FSelect, PagBtn } from './_components';
import { useToast } from '@/contexts/toast-context';

const CATEGORIES = ['ALL', 'auth', 'scan', 'finding', 'target', 'report', 'admin', 'system'];
const LEVELS     = ['ALL', 'info', 'warning', 'error', 'critical'];
const PAGE_SIZE  = 50;

export default function AuditLogsPage() {
  const [logs, setLogs]       = useState<AuditLog[]>([]);
  const [total, setTotal]     = useState(0);
  const [offset, setOffset]   = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [selected, setSelected] = useState<AuditLog | null>(null);
  const [purging, setPurging]   = useState(false);
  const [confirmPurge, setConfirmPurge] = useState(false);
  const { success, error: showError } = useToast();

  const [search, setSearch]     = useState('');
  const [category, setCategory] = useState('ALL');
  const [level, setLevel]       = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo]     = useState('');

  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const load = useCallback(async (off = 0) => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getAuditLogs({
        search:    search    || undefined,
        category:  category !== 'ALL' ? category : undefined,
        level:     level    !== 'ALL' ? level    : undefined,
        date_from: dateFrom  || undefined,
        date_to:   dateTo    || undefined,
        limit:     PAGE_SIZE,
        offset:    off,
      });
      setLogs(res.items);
      setTotal(res.total);
      setOffset(off);
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string }; message?: string };
      setError(e?.error?.detail ?? e?.message ?? 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [search, category, level, dateFrom, dateTo]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => load(0), search ? 400 : 0);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [load]);

  const totalPages   = Math.ceil(total / PAGE_SIZE);
  const currentPage  = Math.floor(offset / PAGE_SIZE) + 1;
  const hasFilters   = !!(search || category !== 'ALL' || level !== 'ALL' || dateFrom || dateTo);

  const handlePurge = async () => {
    setPurging(true);
    try {
      const res = await adminService.purgeAuditLogs(90);
      success(`Purged ${res.deleted_count} logs older than 90 days`);
      setConfirmPurge(false);
      load(0);
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string } };
      showError(e?.error?.detail ?? 'Purge failed');
    } finally {
      setPurging(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
        <div>
          <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--admin-text-primary)', margin: 0, letterSpacing: '-0.025em' }}>
            Audit Logs
          </h1>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)', margin: '8px 0 0' }}>
            Platform actions, API calls, admin operations
          </p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
          <button onClick={() => load(offset)} className="admin-btn admin-btn-ghost">
            <RefreshCw size={13} /> Refresh
          </button>
          {confirmPurge ? (
            <button onClick={handlePurge} disabled={purging} className="admin-btn"
              style={{ background: 'var(--admin-error)', color: '#fff', fontSize: 'var(--text-sm)' }}>
              {purging ? <div className="admin-spinner" style={{ width: 13, height: 13 }} /> : <Trash2 size={13} />}
              Confirm Purge (90 days)
            </button>
          ) : (
            <button onClick={() => setConfirmPurge(true)} className="admin-btn admin-btn-ghost"
              style={{ color: 'var(--admin-error)' }}>
              <Trash2 size={13} /> Purge Old Logs
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="admin-filter-bar">
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search size={13} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-faint)', pointerEvents: 'none' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search messages…"
            className="admin-input" style={{ width: '100%', paddingLeft: 32, boxSizing: 'border-box' }} />
        </div>
        <FSelect value={category} onChange={setCategory} opts={CATEGORIES} label="Category" />
        <FSelect value={level}    onChange={setLevel}    opts={LEVELS}     label="Level"    />
        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="admin-input" style={{ colorScheme: 'light' }} />
        <span className="admin-filter-date-sep" style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-disabled)' }}>to</span>
        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="admin-input" style={{ colorScheme: 'light' }} />
        {hasFilters && (
          <button onClick={() => { setSearch(''); setCategory('ALL'); setLevel('ALL'); setDateFrom(''); setDateTo(''); }}
            className="admin-btn admin-btn-ghost" style={{ color: 'var(--admin-text-faint)' }}>
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="admin-card admin-table-card" style={{ overflow: 'hidden' }}>
        <div className="admin-audit-grid admin-table-header">
          <span className="admin-audit-hide-md">Time</span>
          <span className="admin-audit-hide-sm">Level</span>
          <span>Message</span>
          <span className="admin-audit-hide-md">User</span>
          <span>Category</span>
          <span />
        </div>

        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-sm)', padding: 'var(--space-2xl) 0' }}>
            <div className="admin-spinner" />
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)' }}>Loading…</span>
          </div>
        ) : error ? (
          <div style={{ padding: 'var(--space-md) var(--space-lg)', color: 'var(--admin-error)', fontSize: 'var(--text-sm)' }}>{error}</div>
        ) : logs.length === 0 ? (
          <div style={{ padding: 'var(--space-xl) var(--space-lg)', textAlign: 'center', color: 'var(--admin-text-disabled)', fontSize: 'var(--text-sm)' }}>
            <ClipboardList size={32} style={{ display: 'block', margin: '0 auto 12px', opacity: 0.3 }} />
            No audit logs found
          </div>
        ) : (
          logs.map(log => <AuditRow key={log.id} log={log} onClick={() => setSelected(log)} />)
        )}
      </div>

      {/* Pagination */}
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
            ].map(b => (
              <PagBtn key={b.label} disabled={b.dis} onClick={() => load(b.off)}>{b.label}</PagBtn>
            ))}
          </div>
        </div>
      )}

      {selected && <DetailPanel log={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
