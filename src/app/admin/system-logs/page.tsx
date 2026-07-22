'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, RefreshCw, ShieldAlert } from 'lucide-react';
import { adminService, SystemLog, SystemLogStats } from '@/features/admin/services/admin.service';
import {
  StatCards, LogDetailDrawer, LogRow,
  FilterSelect, ExportButton, PagBtn,
} from './_components';

const EVENT_TYPES = [
  'ALL', 'LOGIN_SUCCESS', 'LOGIN_FAILED', 'LOGOUT', 'LOGOUT_ALL',
  'OTP_REQUESTED', 'OTP_VERIFIED', 'OTP_FAILED',
  'REGISTER_SUCCESS', 'REGISTER_FAILED',
  'OAUTH_INITIATED', 'OAUTH_SUCCESS', 'OAUTH_FAILED',
  'SESSION_CREATED', 'SESSION_EXPIRED', 'SESSION_INVALID',
  'ACCOUNT_LOCKED', 'ACCOUNT_UNLOCKED', 'ACCOUNT_SUSPENDED',
];

const STATUS_OPTS = ['ALL', 'SUCCESS', 'FAILED'];
const PAGE_SIZE   = 50;

export default function SystemLogsPage() {
  const [logs, setLogs]       = useState<SystemLog[]>([]);
  const [stats, setStats]     = useState<SystemLogStats>({ total: 0, success: 0, failed: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [total, setTotal]     = useState(0);
  const [offset, setOffset]   = useState(0);
  const [selected, setSelected] = useState<SystemLog | null>(null);

  const [search, setSearch]       = useState('');
  const [eventType, setEventType] = useState('ALL');
  const [status, setStatus]       = useState('ALL');
  const [dateFrom, setDateFrom]   = useState('');
  const [dateTo, setDateTo]       = useState('');

  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const load = useCallback(async (off = 0) => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getSystemLogs({
        search:     search     || undefined,
        event_type: eventType !== 'ALL' ? eventType : undefined,
        status:     status    !== 'ALL' ? status    : undefined,
        date_from:  dateFrom   || undefined,
        date_to:    dateTo     || undefined,
        limit:      PAGE_SIZE,
        offset:     off,
      });
      setLogs(res.items);
      setTotal(res.total);
      setStats(res.stats);
      setOffset(off);
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string }; message?: string };
      setError(e?.error?.detail ?? e?.message ?? 'Failed to load logs');
    } finally {
      setLoading(false);
    }
  }, [search, eventType, status, dateFrom, dateTo]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => load(0), search ? 400 : 0);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [load]);

  const handleExport = async (format: 'csv' | 'json') => {
    try {
      const blob = await adminService.exportSystemLogs({
        format,
        event_type: eventType !== 'ALL' ? eventType : undefined,
        status:     status    !== 'ALL' ? status    : undefined,
        search:     search     || undefined,
        date_from:  dateFrom   || undefined,
        date_to:    dateTo     || undefined,
      });
      const url = URL.createObjectURL(blob);
      const a   = document.createElement('a');
      a.href     = url;
      a.download = `system-logs.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch { /* silent */ }
  };

  const totalPages  = Math.ceil(total / PAGE_SIZE);
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const hasFilters  = !!(search || eventType !== 'ALL' || status !== 'ALL' || dateFrom || dateTo);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)', maxWidth: 'var(--content-max-width)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
        <div>
          <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--admin-text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
            System Logs
          </h1>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)', margin: '5px 0 0' }}>
            Authentication events — logins, logouts, OAuth, OTP
          </p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
          <button onClick={() => load(offset)} className="admin-btn admin-btn-ghost">
            <RefreshCw size={13} /> Refresh
          </button>
          <ExportButton onExport={handleExport} />
        </div>
      </div>

      <StatCards stats={stats} />

      {/* Filters */}
      <div className="admin-filter-bar">
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search size={13} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-faint)', pointerEvents: 'none' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by email…"
            className="admin-input" style={{ width: '100%', paddingLeft: 32, boxSizing: 'border-box' }} />
        </div>
        <FilterSelect value={eventType} onChange={setEventType} options={EVENT_TYPES} label="Event Type" />
        <FilterSelect value={status}    onChange={setStatus}    options={STATUS_OPTS}  label="Status" />
        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="admin-input" style={{ colorScheme: 'light' }} />
        <span className="admin-filter-date-sep" style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-disabled)' }}>to</span>
        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="admin-input" style={{ colorScheme: 'light' }} />
        {hasFilters && (
          <button onClick={() => { setSearch(''); setEventType('ALL'); setStatus('ALL'); setDateFrom(''); setDateTo(''); }}
            className="admin-btn admin-btn-ghost" style={{ color: 'var(--admin-text-faint)' }}>
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="admin-card" style={{ overflow: 'hidden' }}>
        <div className="admin-logs-grid admin-table-header">
          <span className="admin-logs-hide-md">Time</span>
          <span>Description</span>
          <span className="admin-logs-hide-md">User</span>
          <span className="admin-logs-hide-sm">Type</span>
          <span>Status</span>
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
            <ShieldAlert size={32} style={{ display: 'block', margin: '0 auto 12px', opacity: 0.3 }} />
            No logs found
          </div>
        ) : (
          logs.map(log => <LogRow key={log.id} log={log} onClick={() => setSelected(log)} />)
        )}
      </div>

      {/* Pagination */}
      {!loading && total > PAGE_SIZE && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)' }}>
            {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} of {total.toLocaleString()}
          </span>
          <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
            <PagBtn disabled={currentPage === 1}          onClick={() => load(0)}>First</PagBtn>
            <PagBtn disabled={currentPage === 1}          onClick={() => load(offset - PAGE_SIZE)}>‹ Prev</PagBtn>
            <span style={{ padding: '7px 14px', fontSize: 'var(--text-sm)', color: 'var(--admin-text-muted)', background: 'var(--admin-surface)', border: '1px solid var(--admin-border-ui)', borderRadius: 'var(--radius-md)' }}>
              {currentPage} / {totalPages}
            </span>
            <PagBtn disabled={currentPage === totalPages} onClick={() => load(offset + PAGE_SIZE)}>Next ›</PagBtn>
            <PagBtn disabled={currentPage === totalPages} onClick={() => load((totalPages - 1) * PAGE_SIZE)}>Last</PagBtn>
          </div>
        </div>
      )}

      {selected && <LogDetailDrawer log={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
