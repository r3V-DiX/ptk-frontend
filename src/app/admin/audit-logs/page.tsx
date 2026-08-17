// Path: src/app/admin/audit-logs/page.tsx
// Authoritative Pentoolkit V2 Immutable Audit & Security Operations (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState } from 'react';
import {
  ClipboardList,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Filter,
  Eye,
  ShieldCheck,
  Calendar,
  ShieldAlert,
  Sliders,
  User,
  Activity,
  Layers,
} from 'lucide-react';
import { usePlatformAuditLogs } from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformAuditLog } from '@/features/platform-admin/types';
import { AuditSeverityBadge, AuditDetailDrawer } from './_components';

const CATEGORIES = ['ALL', 'auth', 'scan', 'finding', 'target', 'report', 'admin', 'system'];
const LEVELS = ['ALL', 'info', 'warning', 'error', 'critical'];

export default function AdminAuditLogsPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [level, setLevel] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [timeFormat, setTimeFormat] = useState<'UTC' | 'LOCAL'>('UTC');
  const [page, setPage] = useState(0);
  const limit = 25;

  const [selectedLog, setSelectedLog] = useState<PlatformAuditLog | null>(null);

  const {
    data: auditData,
    isLoading,
    error,
    refetch,
  } = usePlatformAuditLogs({
    search: search.trim() || undefined,
    category: category !== 'ALL' ? category : undefined,
    level: level !== 'ALL' ? level : undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    limit,
    offset: page * limit,
  });

  const handleClearFilters = () => {
    setSearch('');
    setCategory('ALL');
    setLevel('ALL');
    setDateFrom('');
    setDateTo('');
    setPage(0);
  };

  const isFiltered = search || category !== 'ALL' || level !== 'ALL' || dateFrom || dateTo;

  const formatTimestamp = (dateStr: string) => {
    const d = new Date(dateStr);
    if (timeFormat === 'UTC') {
      return d.toISOString().replace('T', ' ').substring(0, 19) + ' UTC';
    }
    return d.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const logs = auditData?.items ?? [];
  const total = auditData?.total ?? 0;
  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="space-y-6 p-6 max-w-7xl mx-auto pb-16">
      {/* ── 1. Header ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/80 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Audit & Security Stream
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-surface-2 text-text-secondary border border-border shadow-sm">
              {total} Total Audit Records
            </span>
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Tamper Evident Stream
            </span>
          </div>
          <p className="text-sm text-text-muted mt-1.5">
            Authoritative, append-only immutable audit trail recording all authentication, scanner, platform admin, and tenant events.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {/* UTC vs Local Time Toggle */}
          <div className="inline-flex rounded-lg border border-border bg-surface-1 p-0.5 text-xs font-medium shadow-sm">
            <button
              type="button"
              onClick={() => setTimeFormat('UTC')}
              className={`px-2.5 py-1 rounded-md transition ${
                timeFormat === 'UTC'
                  ? 'bg-card text-text-primary font-bold shadow-xs border border-border/80'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              UTC
            </button>
            <button
              type="button"
              onClick={() => setTimeFormat('LOCAL')}
              className={`px-2.5 py-1 rounded-md transition ${
                timeFormat === 'LOCAL'
                  ? 'bg-card text-text-primary font-bold shadow-xs border border-border/80'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              Local
            </button>
          </div>

          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-surface-2 hover:border-border-strong transition-all text-text-primary shadow-sm active:scale-95"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin text-primary' : 'text-text-muted'} />
            <span>Refresh Stream</span>
          </button>
        </div>
      </div>

      {/* ── 2. Filters Bar ───────────────────────────────────── */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              id="admin-audit-search"
              name="search"
              type="text"
              placeholder="Search by action, actor, or log message..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="w-full pl-10 pr-4 py-2 text-xs bg-surface-1 border border-border/80 rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Category Filter */}
            <select
              id="admin-audit-category"
              name="category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(0);
              }}
              aria-label="Filter by event category"
              className="px-3 py-2 text-xs bg-surface-1 border border-border/80 rounded-lg text-text-secondary focus:outline-none focus:border-primary transition font-medium"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  Category: {c}
                </option>
              ))}
            </select>

            {/* Level Filter */}
            <select
              id="admin-audit-level"
              name="level"
              value={level}
              onChange={(e) => {
                setLevel(e.target.value);
                setPage(0);
              }}
              aria-label="Filter by severity level"
              className="px-3 py-2 text-xs bg-surface-1 border border-border/80 rounded-lg text-text-secondary focus:outline-none focus:border-primary transition font-medium"
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  Severity: {l}
                </option>
              ))}
            </select>

            {/* Date from */}
            <input
              id="admin-audit-date-from"
              name="dateFrom"
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(0);
              }}
              className="px-3 py-2 text-xs bg-surface-1 border border-border/80 rounded-lg text-text-secondary focus:outline-none focus:border-primary transition"
              title="From Date"
            />

            {/* Date to */}
            <input
              id="admin-audit-date-to"
              name="dateTo"
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(0);
              }}
              className="px-3 py-2 text-xs bg-surface-1 border border-border/80 rounded-lg text-text-secondary focus:outline-none focus:border-primary transition"
              title="To Date"
            />

            {/* Reset Filters button */}
            {isFiltered && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-3 py-2 text-xs font-semibold rounded-lg bg-surface-2 text-text-secondary hover:text-text-primary border border-border hover:bg-surface-3 transition"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── 3. Table Container ───────────────────────────────── */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-1/90 border-b border-border text-text-secondary uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="py-3.5 px-5">Timestamp</th>
                <th className="py-3.5 px-4">Severity</th>
                <th className="py-3.5 px-4">Action / Category</th>
                <th className="py-3.5 px-4">Actor</th>
                <th className="py-3.5 px-4">Summary</th>
                <th className="py-3.5 px-5 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-text-muted">
                    <RefreshCw size={24} className="animate-spin mx-auto mb-3 text-primary" />
                    <span className="font-medium text-xs">Loading audit stream...</span>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-rose-400">
                    <ShieldAlert size={24} className="mx-auto mb-2 text-rose-400" />
                    Failed to load audit logs: {(error as any)?.message}
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-text-muted">
                    <ClipboardList size={28} className="mx-auto mb-2 text-text-muted/60" />
                    <p className="font-semibold text-xs text-text-primary">No audit records found</p>
                    <p className="text-[11px] text-text-muted mt-0.5">Try adjusting your filters or date range.</p>
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-surface-1/60 transition-colors group">
                    {/* Timestamp */}
                    <td
                      className="py-3.5 px-5 font-mono text-text-muted whitespace-nowrap text-[11px] cursor-help"
                      title={`ISO-8601: ${new Date(log.created_at).toISOString()}`}
                    >
                      {formatTimestamp(log.created_at)}
                    </td>

                    {/* Severity */}
                    <td className="py-3.5 px-4">
                      <AuditSeverityBadge level={log.level} />
                    </td>

                    {/* Category & Action */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-text-primary uppercase tracking-wide text-[11px]">
                        {log.action}
                      </div>
                      <div className="text-[10px] text-text-muted font-mono">{log.category}</div>
                    </td>

                    {/* Actor */}
                    <td className="py-3.5 px-4">
                      <div className="text-text-primary font-mono text-[11px] truncate max-w-[160px]">
                        {log.user_email || log.user_id || 'System'}
                      </div>
                      {log.client_ip && (
                        <div className="text-[10px] text-text-muted font-mono">{log.client_ip}</div>
                      )}
                    </td>

                    {/* Message Summary */}
                    <td className="py-3.5 px-4 text-text-secondary">
                      <span className="truncate max-w-[280px] block font-medium">
                        {log.message || log.action}
                      </span>
                    </td>

                    {/* Inspect Action */}
                    <td className="py-3.5 px-5 text-right">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md bg-surface-2 hover:bg-surface-3 text-text-secondary border border-border font-medium transition shadow-sm"
                        title="Inspect full audit record"
                      >
                        <Eye size={12} /> Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* ── 4. Pagination ───────────────────────────────────── */}
        {total > limit && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-5 py-3.5 border-t border-border bg-surface-1/80 text-xs text-text-muted gap-3">
            <div>
              Showing <span className="font-semibold text-text-primary font-mono">{page * limit + 1}</span> to{' '}
              <span className="font-semibold text-text-primary font-mono">{Math.min((page + 1) * limit, total)}</span> of{' '}
              <span className="font-semibold text-text-primary font-mono">{total}</span> records
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-2.5 py-1.5 rounded-md border border-border bg-card disabled:opacity-40 hover:bg-surface-2 transition flex items-center gap-1 font-medium"
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <span className="text-[11px] font-mono px-2">
                Page {page + 1} of {totalPages}
              </span>
              <button
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-2.5 py-1.5 rounded-md border border-border bg-card disabled:opacity-40 hover:bg-surface-2 transition flex items-center gap-1 font-medium"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── 5. Audit Detail Drawer ──────────────────────────── */}
      {selectedLog && (
        <AuditDetailDrawer log={selectedLog} onClose={() => setSelectedLog(null)} />
      )}
    </div>
  );
}
