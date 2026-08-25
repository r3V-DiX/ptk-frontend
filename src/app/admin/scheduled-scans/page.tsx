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
  Radio,
  Clock3,
  CheckCircle2,
  Layers3,
  ServerCog,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Activity,
  Zap,
} from 'lucide-react';
import {
  usePlatformScheduledScans,
  useUpdateScheduledScanStatus,
  usePlatformHealth,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformScheduledScanItem } from '@/features/platform-admin/types';
import CountUp from '@/components/ui/CountUp';
import { useToast } from '@/contexts/toast-context';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

function StatusIndicator({
  status,
}: {
  status: 'healthy' | 'warning' | 'critical' | 'offline' | 'active' | 'paused' | string;
}) {
  const s = (status || '').toLowerCase();

  if (s === 'healthy' || s === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
        <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
        {s === 'active' ? 'Fleet Active' : 'Healthy'}
      </span>
    );
  }

  if (s === 'warning' || s === 'paused' || s === 'degraded') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
        <span className="size-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
        {s === 'paused' ? 'Emergency Paused' : 'Warning'}
      </span>
    );
  }

  if (s === 'critical' || s === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs animate-pulse">
        <span className="size-2 rounded-full bg-rose-400 shadow-sm shadow-rose-400/50" />
        Critical
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
      <span className="size-2 rounded-full bg-[var(--text-muted)]" />
      {status ? status.toUpperCase() : 'UNKNOWN'}
    </span>
  );
}

export default function AdminScheduledScansPage() {
  const { success: showSuccess, error: showError } = useToast();

  const [autoRefresh, setAutoRefresh] = useState(true);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ACTIVE' | 'PAUSED'>('ALL');
  const [page, setPage] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showSchedulerDetails, setShowSchedulerDetails] = useState(true);
  const limit = 20;

  // Confirm dialog state for emergency toggle
  const [dialogState, setDialogState] = useState<{
    open: boolean;
    scan?: PlatformScheduledScanItem;
  }>({ open: false });

  // 1. Query scheduled scans
  const {
    data: scansData,
    isLoading: isScansLoading,
    isError: isScansError,
    error: scansError,
    refetch: refetchScans,
    isFetching: isScansFetching,
    dataUpdatedAt: scansUpdatedAt,
  } = usePlatformScheduledScans(
    {
      search: search.trim() || undefined,
      is_active: activeFilter === 'ACTIVE' ? true : activeFilter === 'PAUSED' ? false : undefined,
      limit,
      offset: page * limit,
    },
    { refetchInterval: autoRefresh ? 15_000 : false }
  );

  // 2. Query health & scheduler telemetry
  const {
    data: health,
    refetch: refetchHealth,
    isFetching: isHealthFetching,
  } = usePlatformHealth({
    refetchInterval: autoRefresh ? 15_000 : false,
  });

  const updateStatusMutation = useUpdateScheduledScanStatus();

  const isFetching = isScansFetching || isHealthFetching;
  const isLoading = isScansLoading;

  const handleRefreshAll = () => {
    refetchScans();
    refetchHealth();
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const items = scansData?.items || [];
  const total = scansData?.total || 0;
  const totalPages = Math.ceil(total / limit);

  const activeCount = items.filter((s) => s.is_active).length;
  const pausedCount = items.filter((s) => !s.is_active).length;

  // Celery queue telemetry from health
  const rawQueues = health?.celery_queues?.depths ?? health?.queue_depths;
  const schedulerDepth = rawQueues?.scheduler ?? 0;
  const totalQueueDepth = health?.celery_queues?.total_depth ?? 0;
  const fleet = health?.scanner_fleet;
  const activeScheduledScans = fleet?.active_scheduled_scans ?? activeCount;
  const rawWorkerStatus = fleet?.worker_status;
  const workerStatus = rawWorkerStatus
    ? rawWorkerStatus.charAt(0).toUpperCase() + rawWorkerStatus.slice(1)
    : 'Active';

  const secondsAgo = scansUpdatedAt ? Math.max(0, Math.floor((Date.now() - scansUpdatedAt) / 1000)) : 0;
  const updatedString = secondsAgo === 0 ? 'just now' : `${secondsAgo}s ago`;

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
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── 1. Top Summary & Action Header ───────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
              <CalendarClock size={20} strokeWidth={2.4} />
            </div>
            <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
              Scheduled Scan Fleet &amp; Cron Dispatcher
            </h1>

            {/* Standardized header status badge */}
            <div className="flex items-center pl-1">
              <StatusIndicator status={pausedCount > 0 ? 'warning' : 'healthy'} />
            </div>
          </div>

          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
            <span>{health?.application?.environment ?? 'Production'}</span>
            <span>·</span>
            <span>Celery Beat Scheduler</span>
            <span>·</span>
            <span>Worker: <strong className="text-[var(--text-primary)] font-semibold">{workerStatus}</strong></span>
            <span>·</span>
            <span>Updated {updatedString}</span>
          </p>
        </div>

        {/* Polling & Refresh Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-elevated)] px-3 py-2.5 border border-[var(--border-default)] rounded-xl shadow-2xs hover:bg-[var(--bg-hover)] transition-colors">
            <input
              id="admin-scheduled-autopoll"
              name="autopoll"
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-[var(--border-default)] text-amber-500 focus:ring-0 cursor-pointer"
            />
            <span className="flex items-center gap-1.5">
              <Radio size={13} className={autoRefresh ? 'text-emerald-500 animate-pulse' : 'text-[var(--text-muted)]'} />
              <span>Auto-poll (15s)</span>
            </span>
          </label>

          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={isFetching}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              strokeWidth={2.4}
              className={isFetching || isLoading ? 'animate-spin text-amber-500' : 'text-[var(--text-muted)]'}
            />
            <span>Poll Now</span>
          </button>
        </div>
      </div>

      {/* ── 2. Telemetry KPI Strip (4 System-Health Style Cards) ─────────── */}
      <section aria-labelledby="fleet-telemetry-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="fleet-telemetry-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-amber-500" />
            Scheduled Fleet Telemetry &amp; Automation Workload
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">Celery Beat Dispatch Engine</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
          {/* Card 1: Total Scheduled Scans */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                  <CalendarClock size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Total Recurring</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Database schedules</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                All Tenancies
              </span>
            </div>

            <div>
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums mb-2">
                <CountUp target={total} />
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 shadow-sm shadow-indigo-500/50 w-full" />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Cluster Jobs</span>
              <span className="text-emerald-500 font-bold">● Synchronized</span>
            </div>
          </div>

          {/* Card 2: Active Dispatch Fleet */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                  <CheckCircle2 size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Active Fleet</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Automated dispatch</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                ACTIVE
              </span>
            </div>

            <div>
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-emerald-400 tabular-nums mb-2">
                <CountUp target={activeCount} />
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50 transition-all duration-300"
                  style={{
                    width: `${items.length > 0 ? Math.min(100, Math.max(10, Math.round((activeCount / items.length) * 100))) : 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Beat Queue</span>
              <span className="text-emerald-500 font-bold">● Operational</span>
            </div>
          </div>

          {/* Card 3: Emergency Paused */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
                  <AlertTriangle size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Emergency Paused</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Halted schedules</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
                {pausedCount > 0 ? `${pausedCount} Halted` : '0 Paused'}
              </span>
            </div>

            <div>
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-amber-400 tabular-nums mb-2">
                <CountUp target={pausedCount} />
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-orange-500 shadow-sm shadow-amber-500/50 transition-all duration-300"
                  style={{
                    width: `${items.length > 0 ? Math.min(100, Math.max(10, Math.round((pausedCount / items.length) * 100))) : 0}%`,
                  }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Admin Override</span>
              <span className={pausedCount > 0 ? 'text-amber-400 font-bold' : 'text-[var(--text-muted)]'}>
                {pausedCount > 0 ? 'Intervention Active' : 'None Halted'}
              </span>
            </div>
          </div>

          {/* Card 4: Scheduler Queue & Celery Beat */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center">
                  <Clock3 size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Scheduler Queue</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Pending dispatch</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
                {activeScheduledScans} Live
              </span>
            </div>

            <div>
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums mb-2">
                <CountUp target={schedulerDepth} />
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    schedulerDepth > 10
                      ? 'bg-rose-500'
                      : schedulerDepth > 3
                      ? 'bg-amber-500'
                      : 'bg-gradient-to-r from-blue-500 to-cyan-400 shadow-sm shadow-blue-500/50'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(10, schedulerDepth * 20 || 10))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Celery Beat Broker</span>
              <span className="text-emerald-500 font-bold">● Connected</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Scheduler Fleet Subsystem Pipeline (Collapsible) ─────────── */}
      <section aria-labelledby="scheduler-pipeline-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="scheduler-pipeline-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-blue-500" />
            Scheduler Engine &amp; Cron Dispatch Pipeline
          </h2>
          <button
            type="button"
            onClick={() => setShowSchedulerDetails(!showSchedulerDetails)}
            className="text-[11px] font-mono text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>{showSchedulerDetails ? 'Collapse Engine' : 'Expand Engine'}</span>
            {showSchedulerDetails ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>

        {showSchedulerDetails && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: Dispatch Engine Health (5 Cols) */}
            <div className="lg:col-span-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <div className="flex items-center gap-3">
                  <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-red-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
                    <Zap size={18} strokeWidth={2.2} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Beat Engine Health</h3>
                    <span className="text-xs text-[var(--text-muted)]">Autonomous triggers</span>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                  Worker: <strong className="text-[var(--text-primary)]">{workerStatus}</strong>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                    <span>Active Cron</span>
                    <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                    {activeCount}
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] block truncate">Dispatch eligible</span>
                </div>

                <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                    <span>Paused</span>
                    <span className={`size-2 rounded-full ${pausedCount > 0 ? 'bg-amber-400' : 'bg-[var(--text-muted)]'}`} />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                    {pausedCount}
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] block truncate">Intervention locked</span>
                </div>

                <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
                  <div className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Queue Depth</div>
                  <div className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                    {schedulerDepth}
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] block truncate">Pending beat ticks</span>
                </div>

                <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
                  <div className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Total Backlog</div>
                  <div className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                    {totalQueueDepth}
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] block truncate">All celery queues</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between text-xs">
                <span className="text-xs text-amber-400 font-semibold">Emergency Intervention</span>
                <span className="text-xs font-bold text-amber-300">Cluster-wide instant pause/resume</span>
              </div>
            </div>

            {/* Right: Scheduler Broker Pipeline Details (7 Cols) */}
            <div className="lg:col-span-7 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <div className="flex items-center gap-3">
                  <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                    <Layers3 size={18} strokeWidth={2.2} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Celery Beat Scheduler Routing</h3>
                    <span className="text-xs text-[var(--text-muted)] font-mono">
                      Queue channel: <strong className="text-[var(--text-primary)]">celery:scheduler</strong>
                    </span>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-500">
                  {schedulerDepth === 0 ? '● Nominal (0 Queued)' : `${schedulerDepth} pending`}
                </span>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    id: 'beat.dispatcher',
                    name: 'celery.beat',
                    title: 'Cron Scheduler Beat Loop',
                    desc: 'Evaluates standard 5-part cron expressions every 60 seconds',
                    status: 'Active Tick',
                  },
                  {
                    id: 'queue.scheduler',
                    name: 'queue:scheduler',
                    title: 'Scheduled Task Ingestion Queue',
                    desc: 'Dispatches recurring jobs to respective scan tool workers',
                    status: `${schedulerDepth} Pending Tasks`,
                  },
                  {
                    id: 'broker.redis',
                    name: 'redis:celery',
                    title: 'Celery Broker Storage (DB 1)',
                    desc: 'High-throughput in-memory Redis task queue broker',
                    status: 'Online & Stable',
                  },
                ].map((item) => (
                  <div
                    key={item.id}
                    className="p-3 sm:px-4 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-subtle)] flex items-center justify-between gap-3 text-xs hover:bg-[var(--bg-elevated)] transition-colors"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <strong className="font-mono text-xs text-[var(--text-primary)]">{item.name}</strong>
                        <span className="text-xs text-[var(--text-secondary)] font-medium hidden sm:inline">
                          — {item.title}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] m-0 truncate">{item.desc}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                        {item.status}
                      </span>
                      <span className="size-2 rounded-full bg-emerald-500" />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>Scheduler heartbeat</span>
                <span className="text-emerald-500 font-bold flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
                  Live Sync
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ── 4. Scheduled Scans Table & Fleet Control Section ────────────── */}
      <section aria-labelledby="fleet-table-title" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-0.5">
          <h2 id="fleet-table-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-amber-500" />
            Scheduled Fleet Schedules &amp; Emergency Override
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">
            Showing <strong className="text-[var(--text-primary)]">{items.length}</strong> of{' '}
            <strong className="text-[var(--text-primary)]">{total}</strong> schedules
          </span>
        </div>

        {/* Search & Filter Bar */}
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
              className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-amber-500 transition-colors shadow-2xs"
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
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                  activeFilter === st
                    ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Data Table Card */}
        <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
          {isLoading ? (
            <div className="py-24 flex flex-col items-center justify-center gap-3">
              <RefreshCw size={28} className="animate-spin text-amber-500" />
              <span className="text-xs text-[var(--text-muted)] font-medium">Loading scheduled scan fleet...</span>
            </div>
          ) : isScansError ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-center px-4">
              <ShieldAlert size={32} className="text-rose-400" />
              <span className="text-sm font-bold text-[var(--text-primary)]">Failed to load fleet</span>
              <span className="text-xs text-[var(--text-muted)] max-w-sm">
                {scansError instanceof Error ? scansError.message : 'Server returned an error fetching scheduled scan fleet.'}
              </span>
            </div>
          ) : items.length === 0 ? (
            <div className="py-20 flex flex-col items-center justify-center gap-2 text-center px-4">
              <CalendarClock size={36} className="text-[var(--text-muted)]/40" />
              <span className="text-sm font-bold text-[var(--text-primary)]">No scheduled scans found</span>
              <span className="text-xs text-[var(--text-muted)]">No recurring scan schedules match the active search or filter criteria.</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="py-3.5 px-4 sm:px-6">Target &amp; Tool</th>
                    <th className="py-3.5 px-4">Fleet Status</th>
                    <th className="py-3.5 px-4">Cron Expression</th>
                    <th className="py-3.5 px-4">Organization &amp; User</th>
                    <th className="py-3.5 px-4">Next Dispatch</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">Emergency Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                  {items.map((scan: PlatformScheduledScanItem) => (
                    <tr key={scan.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                      {/* Target & Tool */}
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="flex flex-col space-y-0.5">
                          <span className="font-mono font-bold text-sm text-[var(--text-primary)] max-w-[220px] truncate" title={scan.target}>
                            {scan.target}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                              {scan.tool}
                            </span>
                            <div className="flex items-center gap-1">
                              <span className="font-mono text-[10px] text-[var(--text-muted)] truncate max-w-[120px]">
                                {scan.id}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopy(scan.id, scan.id)}
                                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors p-0.5 cursor-pointer"
                                title="Copy schedule ID"
                              >
                                {copiedId === scan.id ? <Check size={10} className="text-emerald-500" /> : <Copy size={10} />}
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {scan.is_active ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
                            <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
                            <span className="size-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
                            Paused
                          </span>
                        )}
                      </td>

                      {/* Cron Expression */}
                      <td className="py-3.5 px-4">
                        <code className="px-2.5 py-1 rounded-lg text-xs font-mono font-semibold bg-[var(--bg-elevated)] text-[var(--accent-primary-text)] border border-[var(--border-subtle)] shadow-2xs">
                          {scan.cron_expression}
                        </code>
                      </td>

                      {/* Organization & User */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col space-y-0.5 font-mono text-[11px]">
                          <span className="text-[var(--text-secondary)] truncate max-w-[140px]" title={scan.org_id}>
                            Org: {scan.org_id}
                          </span>
                          <span className="text-[10px] text-[var(--text-muted)] truncate max-w-[140px]" title={scan.user_id}>
                            User: {scan.user_id ? `${scan.user_id.slice(0, 10)}...` : 'System'}
                          </span>
                        </div>
                      </td>

                      {/* Next Dispatch */}
                      <td className="py-3.5 px-4 text-[11px] text-[var(--text-muted)]">
                        <div>Next: <strong className="text-[var(--text-secondary)] font-mono">{scan.next_run_at ? new Date(scan.next_run_at).toLocaleString() : '—'}</strong></div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 sm:px-6 text-right">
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
            <div className="p-4 sm:px-6 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
              <span className="text-xs text-[var(--text-muted)]">
                Showing <span className="font-bold text-[var(--text-primary)]">{page * limit + 1}</span> to{' '}
                <span className="font-bold text-[var(--text-primary)]">{Math.min((page + 1) * limit, total)}</span> of{' '}
                <span className="font-bold text-[var(--text-primary)]">{total}</span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="p-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                  aria-label="Previous Page"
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
                  className="p-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                  aria-label="Next Page"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── Confirmation Dialog ────────────────────────────── */}
      <ConfirmDialog
        open={dialogState.open}
        title={dialogState.scan?.is_active ? 'Emergency Pause Schedule?' : 'Resume Scheduled Scan?'}
        badgeLabel={dialogState.scan?.is_active ? 'EMERGENCY ACTION' : 'RESUME SCHEDULE'}
        message={
          dialogState.scan?.is_active
            ? `Are you sure you want to perform an administrative emergency pause on recurring scan schedule for target "${dialogState.scan?.target}" (${dialogState.scan?.id})?`
            : `Are you sure you want to resume recurring scan schedule for target "${dialogState.scan?.target}" (${dialogState.scan?.id})?`
        }
        detail={
          dialogState.scan?.is_active
            ? 'This action will prevent all future executions and stop any pending tasks.'
            : 'Celery Beat will resume automated dispatches based on the configured cron frequency.'
        }
        structuredDetails={
          dialogState.scan
            ? {
                warningTitle: dialogState.scan.is_active
                  ? 'This will immediately pause the schedule'
                  : 'This will activate automated scan dispatches',
                warningText: `Are you sure you want to perform an administrative emergency pause on recurring scan schedule for target "${dialogState.scan.target}" (${dialogState.scan.id})?`,
                warningSubtext: dialogState.scan.is_active
                  ? 'This action will prevent all future executions and stop any pending tasks.'
                  : 'Automated tasks will be scheduled and queued according to the cron cadence.',
                sectionTitle: 'Schedule Details',
                scheduleName: dialogState.scan.tool ? `${dialogState.scan.tool.toUpperCase()} - Recurring Scan` : 'Scheduled Scan',
                scheduleSubname: dialogState.scan.id,
                target: dialogState.scan.target,
                targetCount: '1 target',
                nextRun: dialogState.scan.next_run_at ? new Date(dialogState.scan.next_run_at).toLocaleString() : 'Cron Dispatcher',
                nextRunRelative: dialogState.scan.cron_expression ? `Cron: ${dialogState.scan.cron_expression}` : undefined,
                whatHappensNext: dialogState.scan.is_active
                  ? [
                      'All future executions will be paused',
                      'Running scans will be allowed to complete',
                      'You can resume anytime',
                    ]
                  : [
                      'Celery Beat will queue next run',
                      'Target will be monitored per cron expression',
                      'You can pause anytime',
                    ],
                auditLogged: true,
              }
            : undefined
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
