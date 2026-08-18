// Path: src/app/admin/scans/page.tsx
// Authoritative Pentoolkit V2 Cluster Scans & Execution Queue Management (FE-V2-ADMIN-PARITY-1)

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Search,
  RefreshCw,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import { usePlatformScans } from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformScanItem } from '@/features/platform-admin/types';
import CountUp from '@/components/ui/CountUp';

function StatusBadge({ status }: { status: string }) {
  const s = (status || '').toUpperCase();
  if (s === 'COMPLETED') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
        <span className="size-1.5 rounded-full bg-emerald-400" />
        COMPLETED
      </span>
    );
  }
  if (s === 'RUNNING') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
        <span className="size-1.5 rounded-full bg-amber-400 animate-pulse" />
        RUNNING
      </span>
    );
  }
  if (s === 'FAILED' || s === 'CANCELLED' || s === 'ABORTED') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
        <span className="size-1.5 rounded-full bg-rose-400" />
        {s}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
      <span className="size-1.5 rounded-full bg-gray-400" />
      {s || 'QUEUED'}
    </span>
  );
}

export default function AdminScansPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(0);
  const limit = 20;

  const { data, isLoading, isError, error, refetch, isFetching } = usePlatformScans(
    {
      search: search.trim() || undefined,
      status: statusFilter !== 'ALL' ? statusFilter.toLowerCase() : undefined,
      limit,
      offset: page * limit,
    },
    { refetchInterval: 10_000 }
  );

  const items = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / limit);

  const runningCount = items.filter((s) => (s.status || '').toUpperCase() === 'RUNNING').length;
  const completedCount = items.filter((s) => (s.status || '').toUpperCase() === 'COMPLETED').length;

  return (
    <div className="flex flex-col gap-6 w-full pb-16">
      {/* ── Header Banner ──────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="size-8 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] shadow-2xs">
              <Activity size={18} strokeWidth={2.2} />
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
              Cluster Scans &amp; Queue
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] shadow-2xs">
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Telemetry (10s)
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
            Real-time execution queue monitoring, cluster scan dispatching telemetry, tool execution loads, and global target activity.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw size={13} strokeWidth={2.2} className={isFetching ? 'animate-spin text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'} />
          <span>Refresh</span>
        </button>
      </div>

      {/* ── Telemetry KPI Strip ────────────────────────────── */}
      <section aria-labelledby="scans-kpi-title" className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <h2 id="scans-kpi-title" className="sr-only">Scan Metrics</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Total Tracked Scans
            </span>
            <div className="mt-3 font-mono text-3xl font-black text-[var(--text-primary)]">
              <CountUp target={total} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Cluster-wide database records</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                Active in Queue
              </span>
              <span className="size-2 rounded-full bg-amber-400 animate-pulse" />
            </div>
            <div className="mt-3 font-mono text-3xl font-black text-amber-400">
              <CountUp target={runningCount} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Running / executing nodes</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              Page Completed
            </span>
            <div className="mt-3 font-mono text-3xl font-black text-emerald-400">
              <CountUp target={completedCount} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Finished with findings stored</span>
          </div>
        </div>
      </section>

      {/* ── Filters & Controls ──────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          <input
            type="text"
            placeholder="Search target, scan ID, or org ID..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-[var(--bg-card)] border border-[var(--border-default)] p-1 rounded-xl shadow-2xs overflow-x-auto">
          {['ALL', 'RUNNING', 'COMPLETED', 'FAILED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(0);
              }}
              className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* ── Scans Data Table ────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <RefreshCw size={24} className="animate-spin text-[var(--accent-primary)]" />
            <span className="text-xs text-[var(--text-muted)] font-medium">Loading cluster scan queue...</span>
          </div>
        ) : isError ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-center px-4">
            <ShieldAlert size={28} className="text-rose-400" />
            <span className="text-sm font-bold text-[var(--text-primary)]">Failed to load cluster scans</span>
            <span className="text-xs text-[var(--text-muted)] max-w-sm">
              {error instanceof Error ? error.message : 'Server returned an error fetching scan telemetry.'}
            </span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center gap-2 text-center px-4">
            <Activity size={32} className="text-[var(--text-muted)]/40" />
            <span className="text-sm font-bold text-[var(--text-primary)]">No scans found</span>
            <span className="text-xs text-[var(--text-muted)]">No scan executions match the active search or filter criteria.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-3 px-4">Scan Target</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Tools Dispatched</th>
                  <th className="py-3 px-4">Findings</th>
                  <th className="py-3 px-4">User / Org</th>
                  <th className="py-3 px-4">Timing</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {items.map((scan: PlatformScanItem) => (
                  <tr key={scan.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-[var(--text-primary)] max-w-[220px] truncate" title={scan.target}>
                          {scan.target}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)] truncate max-w-[180px]">
                          {scan.id}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={scan.status} />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1 max-w-[200px]">
                        {(scan.tools || []).map((tool: string) => (
                          <span
                            key={tool}
                            className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                          >
                            {tool}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-[var(--text-primary)]">
                      {scan.findings_count}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col">
                        <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                          User: {scan.user_id?.slice(0, 12)}...
                        </span>
                        {scan.org_id && (
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">
                            Org: {scan.org_id}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[11px] text-[var(--text-muted)]">
                      <div>Created: {scan.created_at ? new Date(scan.created_at).toLocaleTimeString() : '—'}</div>
                      {scan.duration_seconds && (
                        <div className="font-mono text-[10px] text-[var(--text-secondary)]">Duration: {scan.duration_seconds}s</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/dashboard/scans/${scan.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all shadow-2xs no-underline"
                      >
                        <span>Inspect</span>
                        <ExternalLink size={11} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination Footer ────────────────────────────── */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
            <span className="text-xs text-[var(--text-muted)]">
              Showing <span className="font-bold text-[var(--text-primary)]">{page * limit + 1}</span> to{' '}
              <span className="font-bold text-[var(--text-primary)]">{Math.min((page + 1) * limit, total)}</span> of{' '}
              <span className="font-bold text-[var(--text-primary)]">{total}</span>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="p-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--text-primary)] transition-all cursor-pointer"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-2 text-xs font-mono font-bold text-[var(--text-primary)]">
                {page + 1} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--text-primary)] transition-all cursor-pointer"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
