// Path: src/app/admin/scheduled-scans/page.tsx
// Authoritative Pentoolkit V2 Scheduled Scan Fleet Oversight & Emergency Control (FE-V2-ADMIN-PARITY-1)

'use client';

import React, { useState } from 'react';
import {
  CalendarClock,
  Search,
  RefreshCw,
  Power,
  PowerOff,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import {
  usePlatformScheduledScans,
  useUpdateScheduledScanStatus,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformScheduledScanItem } from '@/features/platform-admin/types';
import CountUp from '@/components/ui/CountUp';
import { useToast } from '@/contexts/toast-context';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

export default function AdminScheduledScansPage() {
  const { success: showSuccess, error: showError } = useToast();

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ACTIVE' | 'PAUSED'>('ALL');
  const [page, setPage] = useState(0);
  const limit = 20;

  // Confirm dialog state for emergency toggle
  const [dialogState, setDialogState] = useState<{
    open: boolean;
    scan?: PlatformScheduledScanItem;
  }>({ open: false });

  const { data, isLoading, isError, error, refetch, isFetching } = usePlatformScheduledScans(
    {
      search: search.trim() || undefined,
      is_active: activeFilter === 'ACTIVE' ? true : activeFilter === 'PAUSED' ? false : undefined,
      limit,
      offset: page * limit,
    },
    { refetchInterval: 15_000 }
  );

  const updateStatusMutation = useUpdateScheduledScanStatus();

  const items = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / limit);

  const activeCount = items.filter((s) => s.is_active).length;
  const pausedCount = items.filter((s) => !s.is_active).length;

  const handleToggleActive = (scan: PlatformScheduledScanItem) => {
    setDialogState({
      open: true,
      scan,
    });
  };

  const handleConfirmToggle = () => {
    if (!dialogState.scan) return;
    const scan = dialogState.scan;
    const newStatus = !scan.is_active;

    updateStatusMutation.mutate(
      {
        id: scan.id,
        payload: {
          is_active: newStatus,
          reason: `Platform Admin emergency ${newStatus ? 'resumed' : 'paused'} schedule`,
        },
      },
      {
        onSuccess: () => {
          showSuccess(
            `Scheduled Scan ${newStatus ? 'Resumed' : 'Paused'}`,
            `Schedule for ${scan.target} has been ${newStatus ? 'activated' : 'deactivated'}.`
          );
          setDialogState({ open: false });
        },
        onError: (err: any) => {
          showError('Action Failed', err?.response?.data?.message || err?.message || 'Failed to update schedule status');
        },
      }
    );
  };

  return (
    <div className="flex flex-col gap-6 w-full pb-16">
      {/* ── Header Banner ──────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="size-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shadow-2xs">
              <CalendarClock size={18} strokeWidth={2.2} />
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
              Scheduled Scan Fleet
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/25 shadow-2xs">
              Emergency Fleet Control
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
            Cluster-wide scheduled scan discovery, cron interval monitoring, and platform-level emergency pause/resume controls across all tenants.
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
      <section aria-labelledby="fleet-kpi-title" className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <h2 id="fleet-kpi-title" className="sr-only">Fleet Metrics</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Total Scheduled Scans
            </span>
            <div className="mt-3 font-mono text-3xl font-black text-[var(--text-primary)]">
              <CountUp target={total} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Active recurring jobs across all orgs</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                Active Schedules
              </span>
              <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <div className="mt-3 font-mono text-3xl font-black text-emerald-400">
              <CountUp target={activeCount} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Eligible for Celery Beat dispatch</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              Emergency Paused
            </span>
            <div className="mt-3 font-mono text-3xl font-black text-amber-400">
              <CountUp target={pausedCount} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Disabled or halted jobs</span>
          </div>
        </div>
      </section>

      {/* ── Filters & Controls ──────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          <input
            type="text"
            placeholder="Search target, tool, user ID, or org ID..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-[var(--bg-card)] border border-[var(--border-default)] p-1 rounded-xl shadow-2xs overflow-x-auto">
          {(['ALL', 'ACTIVE', 'PAUSED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setActiveFilter(st);
                setPage(0);
              }}
              className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeFilter === st
                  ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* ── Scheduled Scans Table ───────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <RefreshCw size={24} className="animate-spin text-[var(--accent-primary)]" />
            <span className="text-xs text-[var(--text-muted)] font-medium">Loading scheduled scan fleet...</span>
          </div>
        ) : isError ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-center px-4">
            <ShieldAlert size={28} className="text-rose-400" />
            <span className="text-sm font-bold text-[var(--text-primary)]">Failed to load fleet</span>
            <span className="text-xs text-[var(--text-muted)] max-w-sm">
              {error instanceof Error ? error.message : 'Server returned an error fetching scheduled scan fleet.'}
            </span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center gap-2 text-center px-4">
            <CalendarClock size={32} className="text-[var(--text-muted)]/40" />
            <span className="text-sm font-bold text-[var(--text-primary)]">No scheduled scans</span>
            <span className="text-xs text-[var(--text-muted)]">No recurring scan schedules match the active criteria.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-3 px-4">Target &amp; Tool</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Cron Expression</th>
                  <th className="py-3 px-4">Organization &amp; User</th>
                  <th className="py-3 px-4">Next Dispatch</th>
                  <th className="py-3 px-4 text-right">Emergency Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {items.map((scan: PlatformScheduledScanItem) => (
                  <tr key={scan.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-[var(--text-primary)] max-w-[200px] truncate" title={scan.target}>
                          {scan.target}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          Tool: {scan.tool} • ID: {scan.id.slice(0, 10)}...
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {scan.is_active ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                          <span className="size-1.5 rounded-full bg-emerald-400" />
                          ACTIVE
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                          <span className="size-1.5 rounded-full bg-amber-400" />
                          PAUSED
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <code className="px-2 py-1 rounded text-[11px] font-mono bg-[var(--bg-elevated)] text-[var(--accent-primary-text)] border border-[var(--border-subtle)]">
                        {scan.cron_expression}
                      </code>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col">
                        <span className="font-mono text-[10px] text-[var(--text-secondary)]">Org: {scan.org_id}</span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">User: {scan.user_id?.slice(0, 12)}...</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[11px] text-[var(--text-muted)]">
                      {scan.next_run_at ? new Date(scan.next_run_at).toLocaleString() : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(scan)}
                        disabled={updateStatusMutation.isPending}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border transition-all cursor-pointer shadow-2xs ${
                          scan.is_active
                            ? 'border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'
                            : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                        }`}
                      >
                        {scan.is_active ? (
                          <>
                            <PowerOff size={12} />
                            <span>Emergency Pause</span>
                          </>
                        ) : (
                          <>
                            <Power size={12} />
                            <span>Resume</span>
                          </>
                        )}
                      </button>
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

      {/* ── Confirmation Dialog ────────────────────────────── */}
      <ConfirmDialog
        open={dialogState.open}
        title={dialogState.scan?.is_active ? 'Emergency Pause Schedule?' : 'Resume Scheduled Scan?'}
        message={
          dialogState.scan?.is_active
            ? `Are you sure you want to perform an administrative emergency pause on recurring scan schedule for target "${dialogState.scan?.target}" (${dialogState.scan?.id})? This will immediately prevent automated Celery task dispatches.`
            : `Are you sure you want to resume recurring scan schedule for target "${dialogState.scan?.target}" (${dialogState.scan?.id})? Celery Beat will resume dispatching scans according to the configured cron interval.`
        }
        confirmLabel={dialogState.scan?.is_active ? 'Confirm Emergency Pause' : 'Confirm Resume'}
        variant={dialogState.scan?.is_active ? 'danger' : 'info'}
        loading={updateStatusMutation.isPending}
        onConfirm={handleConfirmToggle}
        onCancel={() => setDialogState({ open: false })}
      />
    </div>
  );
}
