// Path: src/app/admin/scans/page.tsx
// Authoritative Pentoolkit V2 Cluster Scans & Execution Queue Management

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  Search,
  RefreshCw,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import CountUp from '@/components/ui/CountUp';

interface AdminScanItem {
  id: string;
  user_id: string;
  target: string;
  status: string;
  tools: string[];
  preset?: string;
  findings_count: number;
  started_at: string | null;
  completed_at: string | null;
  created_at: string | null;
  duration_seconds?: number | null;
}

interface AdminScansResponse {
  total: number;
  items: AdminScanItem[];
}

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

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery<AdminScansResponse>({
    queryKey: ['admin', 'scans', { search, status: statusFilter, page }],
    queryFn: async () => {
      const params: Record<string, string | number> = {
        skip: page * limit,
        limit,
      };
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'ALL') params.status = statusFilter.toLowerCase();

      const res = await ptkClient.get('/api/v1/admin/scans/', { params });
      return res.data;
    },
    refetchInterval: 10_000,
  });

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
                Running in Fleet
              </span>
              <span className="size-2 rounded-full bg-amber-400 animate-ping" />
            </div>
            <div className="mt-3 font-mono text-3xl font-black text-amber-400">
              <CountUp target={runningCount} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Active container workers executing</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              Page Completed
            </span>
            <div className="mt-3 font-mono text-3xl font-black text-emerald-400">
              <CountUp target={completedCount} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Finished with finding artifacts</span>
          </div>
        </div>
      </section>

      {/* ── Filters & Search Toolbar ──────────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search target IP, hostname, or scan ID..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] hidden sm:inline">Status:</span>
          {['ALL', 'RUNNING', 'COMPLETED', 'FAILED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(0);
              }}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border-[var(--accent-border)] shadow-2xs'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* ── Main Scans Table ──────────────────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex flex-col items-center justify-center gap-3">
            <RefreshCw size={24} className="animate-spin text-[var(--accent-primary)]" />
            <span className="text-xs font-mono text-[var(--text-muted)]">Querying cluster execution history...</span>
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-xs text-rose-400">
            Failed to load cluster scan records. {error instanceof Error ? error.message : 'Unknown error'}
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-xs text-[var(--text-muted)]">
            No scans matching the current search &amp; filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-3.5 px-4 font-bold">Target</th>
                  <th className="py-3.5 px-4 font-bold">Status</th>
                  <th className="py-3.5 px-4 font-bold">Tools</th>
                  <th className="py-3.5 px-4 font-bold">Findings</th>
                  <th className="py-3.5 px-4 font-bold">Started At</th>
                  <th className="py-3.5 px-4 font-bold">User / Tenant</th>
                  <th className="py-3.5 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {items.map((scan) => (
                  <tr key={scan.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-[var(--text-primary)] font-mono truncate max-w-xs">{scan.target}</span>
                        <span className="text-[10px] font-mono text-[var(--text-muted)]">{scan.id}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={scan.status} />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {scan.tools && scan.tools.length > 0 ? (
                          scan.tools.slice(0, 3).map((t) => (
                            <span key={t} className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[9px] font-mono font-bold text-[var(--text-secondary)]">
                              {t}
                            </span>
                          ))
                        ) : (
                          <span className="text-[10px] text-[var(--text-muted)]">—</span>
                        )}
                        {scan.tools && scan.tools.length > 3 && (
                          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[9px] font-mono text-[var(--text-muted)]">
                            +{scan.tools.length - 3}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold">
                      <span className={scan.findings_count > 0 ? 'text-amber-400 font-black' : 'text-[var(--text-muted)]'}>
                        {scan.findings_count}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                      {scan.started_at ? new Date(scan.started_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[10px] text-[var(--text-secondary)]">
                      <span className="truncate max-w-[120px] inline-block">{scan.user_id}</span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/dashboard/scans/${scan.id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-[11px] font-bold no-underline transition-colors"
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

        {/* Pagination Footer */}
        <div className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>
            Showing <strong className="text-[var(--text-primary)]">{items.length}</strong> of{' '}
            <strong className="text-[var(--text-primary)]">{total}</strong> total scans
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
              {page + 1} / {Math.max(1, totalPages)}
            </span>
            <button
              type="button"
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => p + 1)}
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
