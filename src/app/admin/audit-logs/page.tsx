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

  const logs = auditData?.items ?? [];
  const total = auditData?.total ?? 0;
  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="space-y-6 p-6 max-w-7xl mx-auto">
      {/* ── Header ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Audit & Security Stream
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded bg-surface-2 text-text-secondary border border-border">
              Immutable Log Stream
            </span>
          </div>
          <p className="text-sm text-text-muted mt-1">
            Authoritative, append-only tamper-evident audit record of all authentication, administrative, scanner, and tenant events.
          </p>
        </div>

        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border border-border bg-card hover:bg-surface-2 transition text-text-secondary self-start sm:self-auto"
        >
          <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* ── Filters Bar ───────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              placeholder="Search by action, actor, or message..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="w-full pl-9 pr-4 py-1.5 text-xs bg-card border border-border rounded-md text-text-primary focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {/* Category Filter */}
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(0);
              }}
              className="px-2.5 py-1.5 text-xs bg-card border border-border rounded-md text-text-secondary focus:outline-none focus:border-primary"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  Category: {c}
                </option>
              ))}
            </select>

            {/* Level Filter */}
            <select
              value={level}
              onChange={(e) => {
                setLevel(e.target.value);
                setPage(0);
              }}
              className="px-2.5 py-1.5 text-xs bg-card border border-border rounded-md text-text-secondary focus:outline-none focus:border-primary"
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  Severity: {l}
                </option>
              ))}
            </select>

            {/* Date from */}
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(0);
              }}
              className="px-2.5 py-1.5 text-xs bg-card border border-border rounded-md text-text-secondary focus:outline-none focus:border-primary"
              title="From Date"
            />

            {/* Date to */}
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(0);
              }}
              className="px-2.5 py-1.5 text-xs bg-card border border-border rounded-md text-text-secondary focus:outline-none focus:border-primary"
              title="To Date"
            />
          </div>
        </div>
      </div>

      {/* ── Table Container ───────────────────────────────── */}
      <div className="rounded-lg border border-border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-1 border-b border-border text-text-secondary uppercase text-[10px] tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Category / Action</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Summary</th>
                <th className="py-3 px-4 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-text-muted">
                    <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-primary" />
                    Loading audit stream...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-rose-400">
                    Failed to load audit logs: {(error as any)?.message}
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-text-muted">
                    No audit records found matching criteria.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-surface-1/50 transition-colors">
                    {/* Timestamp */}
                    <td className="py-3 px-4 font-mono text-text-muted whitespace-nowrap text-[11px]">
                      {new Date(log.created_at).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>

                    {/* Severity */}
                    <td className="py-3 px-4">
                      <AuditSeverityBadge level={log.level} />
                    </td>

                    {/* Category & Action */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-text-primary uppercase tracking-wide text-[11px]">
                        {log.action}
                      </div>
                      <div className="text-[10px] text-text-muted font-mono">{log.category}</div>
                    </td>

                    {/* Actor */}
                    <td className="py-3 px-4 text-text-secondary font-medium">
                      <div className="truncate max-w-[140px]">{log.user_email || log.user_id || 'System'}</div>
                      {log.client_ip && <div className="text-[10px] text-text-muted font-mono">{log.client_ip}</div>}
                    </td>

                    {/* Summary */}
                    <td className="py-3 px-4 text-text-primary font-medium max-w-xs truncate">
                      {log.message}
                    </td>

                    {/* Inspect */}
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded bg-surface-2 hover:bg-surface-3 text-text-secondary font-medium transition"
                      >
                        <Eye size={12} /> Detail
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* ── Pagination ──────────────────────────────────── */}
        {total > limit && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-surface-1 text-xs text-text-muted">
            <div>
              Showing <span className="font-medium text-text-primary">{page * limit + 1}</span> to{' '}
              <span className="font-medium text-text-primary">{Math.min((page + 1) * limit, total)}</span> of{' '}
              <span className="font-medium text-text-primary">{total}</span> audit records
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="p-1 rounded border border-border disabled:opacity-40 hover:bg-surface-2 transition"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-[11px]">
                Page {page + 1} of {totalPages}
              </span>
              <button
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1 rounded border border-border disabled:opacity-40 hover:bg-surface-2 transition"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Detail Inspection Drawer ──────────────────────── */}
      {selectedLog && (
        <AuditDetailDrawer log={selectedLog} onClose={() => setSelectedLog(null)} />
      )}
    </div>
  );
}
