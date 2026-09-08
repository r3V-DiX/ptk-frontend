// Path: src/app/admin/scheduled-scans/page.tsx
// Authoritative Pentoolkit V2 Scheduled Scan Fleet Oversight & Emergency Control (FE-V2-ADMIN-PARITY-1)

'use client';

import React, { useState, useEffect } from 'react';
import {
  CalendarClock,
  Search,
  RefreshCw,
  Power,
  PowerOff,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Radio,
  Clock3,
  CheckCircle2,
  Layers3,
  Copy,
  Check,
  Zap,
  Play,
  Eye,
  Trash2,
  X,
  Globe,
  Terminal,
  Mail,
  FileText,
  Wrench,
  Activity,
  SlidersHorizontal,
  Gauge,
  Timer,
  BarChart3,
  ShieldAlert,
  ArrowUpRight,
  RotateCcw,
} from 'lucide-react';
import {
  usePlatformScheduledScans,
  usePlatformScheduledScansStats,
  usePlatformSchedulerAnalytics,
  usePlatformSchedulerConfig,
  useUpdateSchedulerConfig,
  useResetSchedulerConfig,
  useToggleEmergencyPause,
  useUpdateScheduledScanStatus,
  useAdminRunNowScheduledScan,
  useAdminDeleteScheduledScan,
  usePlatformScheduledScanHistory,
  usePlatformHealth,
  useAdminForceBeatDispatch,
  useAdminClearSchedulerLocks,
  useAdminFastForwardOverdue,
  useAdminReapStaleScans,
} from '@/features/platform-admin/hooks/use-platform-admin';
import {
  PlatformScheduledScanItem,
  PlatformScheduledScanHistoryItem,
} from '@/features/platform-admin/types';
import { useAdminLiveScheduler } from '@/features/platform-admin/hooks/use-admin-live-stream';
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

function getErrorMessage(err: unknown, fallback: string): string {
  if (typeof err === 'object' && err !== null) {
    const resp = (err as { response?: { data?: { message?: string } } }).response;
    if (resp?.data?.message) return resp.data.message;
    const msg = (err as { message?: string }).message;
    if (msg) return msg;
  }
  return fallback;
}

export default function AdminScheduledScansPage() {
  const { success: showSuccess, error: showError } = useToast();

  const [autoRefresh, setAutoRefresh] = useState(true);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ACTIVE' | 'PAUSED'>('ALL');
  const [page, setPage] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [mountedTime, setMountedTime] = useState<number>(0);
  const [selectedScan, setSelectedScan] = useState<PlatformScheduledScanItem | null>(null);
  const [drawerTab, setDrawerTab] = useState<'config' | 'history'>('config');
  const limit = 20;

  // Dialog states
  const [toggleDialog, setToggleDialog] = useState<{ open: boolean; scan?: PlatformScheduledScanItem }>({ open: false });
  const [runNowDialog, setRunNowDialog] = useState<{ open: boolean; scan?: PlatformScheduledScanItem }>({ open: false });
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; scan?: PlatformScheduledScanItem }>({ open: false });

  // Fleet maintenance & reset states
  const [maintenanceModalOpen, setMaintenanceModalOpen] = useState(false);
  const [confirmFastForwardOpen, setConfirmFastForwardOpen] = useState(false);
  const [confirmClearLocksOpen, setConfirmClearLocksOpen] = useState(false);
  const [confirmForceDispatchOpen, setConfirmForceDispatchOpen] = useState(false);
  const [confirmReapStaleOpen, setConfirmReapStaleOpen] = useState(false);

  // Dynamic runtime controls state
  const [runtimeModalOpen, setRuntimeModalOpen] = useState(false);
  const [formJitterEnabled, setFormJitterEnabled] = useState(true);
  const [formJitterMaxSeconds, setFormJitterMaxSeconds] = useState(180);
  const [formJitterOverdueThreshold, setFormJitterOverdueThreshold] = useState(60);
  const [formFairShareEnabled, setFormFairShareEnabled] = useState(true);
  const [formTierFree, setFormTierFree] = useState(3);
  const [formTierPro, setFormTierPro] = useState(10);
  const [formTierEnterprise, setFormTierEnterprise] = useState(25);
  const [formBatchSize, setFormBatchSize] = useState(500);
  const [formEmergencyPaused, setFormEmergencyPaused] = useState(false);
  const [formPauseReason, setFormPauseReason] = useState('');
  const [confirmEmergencyResumeOpen, setConfirmEmergencyResumeOpen] = useState(false);

  // Live WebSocket Celery Beat Scheduler stream
  const { isLive: isWsLive, lastTickAt } = useAdminLiveScheduler();

  // 1. Query scheduled scans list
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
    { refetchInterval: autoRefresh ? (isWsLive ? 60_000 : 15_000) : false }
  );

  // 2. Query fleet statistics & telemetry
  const {
    data: fleetStats,
    refetch: refetchStats,
    isFetching: isStatsFetching,
  } = usePlatformScheduledScansStats({
    refetchInterval: autoRefresh ? (isWsLive ? 60_000 : 15_000) : false,
  });

  // 3. Query system health
  const {
    data: health,
    refetch: refetchHealth,
    isFetching: isHealthFetching,
  } = usePlatformHealth({
    refetchInterval: autoRefresh ? (isWsLive ? 60_000 : 15_000) : false,
  });

  // 3b. Query scheduler SLA, 24h capacity timeline, and failure analytics
  const {
    data: analyticsData,
    refetch: refetchAnalytics,
    isFetching: isAnalyticsFetching,
  } = usePlatformSchedulerAnalytics({
    refetchInterval: autoRefresh ? (isWsLive ? 90_000 : 30_000) : false,
  });

  // 3c. Query dynamic runtime scheduler configuration
  const {
    data: runtimeConfig,
    isLoading: isConfigLoading,
    refetch: refetchConfig,
  } = usePlatformSchedulerConfig();

  const updateConfigMutation = useUpdateSchedulerConfig();
  const resetConfigMutation = useResetSchedulerConfig();
  const emergencyPauseMutation = useToggleEmergencyPause();

  useEffect(() => {
    if (runtimeConfig) {
      setFormJitterEnabled(runtimeConfig.jitter_enabled);
      setFormJitterMaxSeconds(runtimeConfig.jitter_max_seconds);
      setFormJitterOverdueThreshold(runtimeConfig.jitter_overdue_threshold_seconds);
      setFormFairShareEnabled(runtimeConfig.fair_share_enabled);
      setFormTierFree(runtimeConfig.tier_concurrency_free);
      setFormTierPro(runtimeConfig.tier_concurrency_pro);
      setFormTierEnterprise(runtimeConfig.tier_concurrency_enterprise);
      setFormBatchSize(runtimeConfig.dispatch_batch_size);
      setFormEmergencyPaused(runtimeConfig.emergency_dispatch_paused);
      setFormPauseReason(runtimeConfig.pause_reason || '');
    }
  }, [runtimeConfig, runtimeModalOpen]);

  // 4. Query execution history for selected scan in drawer
  const {
    data: historyData,
    isLoading: isHistoryLoading,
    refetch: refetchHistory,
  } = usePlatformScheduledScanHistory(selectedScan?.id, 20, 0);

  const updateStatusMutation = useUpdateScheduledScanStatus();
  const runNowMutation = useAdminRunNowScheduledScan();
  const deleteMutation = useAdminDeleteScheduledScan();

  const forceBeatDispatchMutation = useAdminForceBeatDispatch();
  const clearLocksMutation = useAdminClearSchedulerLocks();
  const fastForwardMutation = useAdminFastForwardOverdue();
  const reapStaleMutation = useAdminReapStaleScans();

  const isFetching = isScansFetching || isStatsFetching || isHealthFetching || isAnalyticsFetching;
  const isLoading = isScansLoading;

  const handleRefreshAll = () => {
    refetchScans();
    refetchStats();
    refetchHealth();
    refetchAnalytics();
    refetchConfig();
    if (selectedScan) refetchHistory();
  };

  const handleSaveRuntimeConfig = async () => {
    try {
      await updateConfigMutation.mutateAsync({
        jitter_enabled: formJitterEnabled,
        jitter_max_seconds: Number(formJitterMaxSeconds),
        jitter_overdue_threshold_seconds: Number(formJitterOverdueThreshold),
        fair_share_enabled: formFairShareEnabled,
        tier_concurrency_free: Number(formTierFree),
        tier_concurrency_pro: Number(formTierPro),
        tier_concurrency_enterprise: Number(formTierEnterprise),
        dispatch_batch_size: Number(formBatchSize),
        emergency_dispatch_paused: formEmergencyPaused,
        pause_reason: formEmergencyPaused ? (formPauseReason || 'Operator emergency hold') : null,
      });
      showSuccess('Scheduler runtime configuration updated successfully');
      setRuntimeModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update runtime configuration';
      showError(msg);
    }
  };

  const handleResetRuntimeConfig = async () => {
    try {
      await resetConfigMutation.mutateAsync();
      showSuccess('Configuration restored to factory defaults');
      setRuntimeModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reset configuration';
      showError(msg);
    }
  };

  const handleResumeDispatch = async () => {
    try {
      await emergencyPauseMutation.mutateAsync({ paused: false });
      showSuccess('Cluster-wide scheduler dispatch resumed successfully');
      setConfirmEmergencyResumeOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to resume scheduler dispatch';
      showError(msg);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const items = scansData?.items || [];
  const total = scansData?.total || 0;
  const totalPages = Math.ceil(total / limit);

  // Stats derivation
  const totalSchedules = fleetStats?.total_schedules ?? total;
  const activeSchedules = fleetStats?.active_schedules ?? items.filter((s) => s.is_active).length;
  const pausedSchedules = fleetStats?.paused_schedules ?? items.filter((s) => !s.is_active).length;
  const overdueSchedules = fleetStats?.overdue_schedules ?? 0;
  const upcomingNextHour = fleetStats?.upcoming_next_hour ?? 0;
  const upcomingNext24h = fleetStats?.upcoming_next_24h ?? 0;
  const bulkSchedules = fleetStats?.bulk_schedules ?? 0;
  const beatHealth = fleetStats?.beat_health;
  const beatStatus = (beatHealth?.status || 'UNKNOWN').toUpperCase();
  const beatSecondsAgo = beatHealth?.seconds_since_last_heartbeat;

  useEffect(() => {
    const timer = setInterval(() => setMountedTime(Date.now()), 10_000);
    return () => clearInterval(timer);
  }, []);

  // Celery queue telemetry from health
  const rawQueues = health?.celery_queues?.depths ?? health?.queue_depths;
  const schedulerDepth = rawQueues?.scheduler ?? 0;
  const fleet = health?.scanner_fleet;
  const rawWorkerStatus = fleet?.worker_status;
  const workerStatus = rawWorkerStatus
    ? rawWorkerStatus.charAt(0).toUpperCase() + rawWorkerStatus.slice(1)
    : 'Active';

  const secondsAgo = (scansUpdatedAt && mountedTime) ? Math.max(0, Math.floor((mountedTime - scansUpdatedAt) / 1000)) : 0;
  const updatedString = secondsAgo === 0 ? 'just now' : `${secondsAgo}s ago`;

  // ── Action Handlers ─────────────────────────────────────────────────────────

  const handleConfirmToggle = () => {
    if (!toggleDialog.scan) return;
    const scan = toggleDialog.scan;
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
            `Schedule for ${scan.target || `${scan.targets?.length ?? 0} targets`} has been ${newStatus ? 'activated' : 'paused'}.`
          );
          setToggleDialog({ open: false });
          if (selectedScan?.id === scan.id) {
            setSelectedScan((prev) => prev ? { ...prev, is_active: newStatus } : null);
          }
        },
        onError: (err: unknown) => {
          showError('Action Failed', getErrorMessage(err, 'Failed to update schedule status'));
        },
      }
    );
  };

  const handleConfirmRunNow = () => {
    if (!runNowDialog.scan) return;
    const scan = runNowDialog.scan;

    runNowMutation.mutate(scan.id, {
      onSuccess: (res) => {
        showSuccess(
          'Scan Triggered Successfully',
          `Execution ${res.scan_id} has been enqueued for ${scan.target || `${scan.targets?.length ?? 0} targets`}.`
        );
        setRunNowDialog({ open: false });
        if (selectedScan?.id === scan.id) {
          refetchHistory();
        }
      },
      onError: (err: unknown) => {
        showError('Trigger Failed', getErrorMessage(err, 'Failed to trigger scan execution'));
      },
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteDialog.scan) return;
    const scan = deleteDialog.scan;

    deleteMutation.mutate(scan.id, {
      onSuccess: () => {
        showSuccess('Schedule Deleted', `Scheduled scan ${scan.id} was permanently removed.`);
        setDeleteDialog({ open: false });
        if (selectedScan?.id === scan.id) {
          setSelectedScan(null);
        }
      },
      onError: (err: unknown) => {
        showError('Delete Failed', getErrorMessage(err, 'Failed to delete schedule'));
      },
    });
  };

  const handleConfirmForceDispatch = () => {
    forceBeatDispatchMutation.mutate(undefined, {
      onSuccess: (res) => {
        showSuccess('Dispatch Enqueued', `Immediate Celery Beat scan cycle enqueued (Task: ${res.task_id.slice(0, 8)}...).`);
        setConfirmForceDispatchOpen(false);
        refetchStats();
        refetchScans();
      },
      onError: (err: unknown) => {
        showError('Dispatch Failed', getErrorMessage(err, 'Failed to trigger immediate dispatch'));
      },
    });
  };

  const handleConfirmClearLocks = () => {
    clearLocksMutation.mutate(undefined, {
      onSuccess: (res) => {
        showSuccess('Locks Cleared', `Successfully removed ${res.cleared_count} stale Redis schedule execution locks.`);
        setConfirmClearLocksOpen(false);
        refetchStats();
      },
      onError: (err: unknown) => {
        showError('Clear Locks Failed', getErrorMessage(err, 'Failed to clear scheduler locks'));
      },
    });
  };

  const handleConfirmFastForward = () => {
    fastForwardMutation.mutate(undefined, {
      onSuccess: (res) => {
        showSuccess('Schedules Synchronized', `Fast-forwarded ${res.synchronized_count} overdue schedules to future recurrence.`);
        setConfirmFastForwardOpen(false);
        refetchStats();
        refetchScans();
      },
      onError: (err: unknown) => {
        showError('Fast-Forward Failed', getErrorMessage(err, 'Failed to fast-forward overdue schedules'));
      },
    });
  };

  const handleConfirmReapStale = () => {
    reapStaleMutation.mutate(undefined, {
      onSuccess: (res) => {
        showSuccess('Reaper Enqueued', `Background stale scan reaper maintenance enqueued (Task: ${res.task_id.slice(0, 8)}...).`);
        setConfirmReapStaleOpen(false);
        refetchStats();
        refetchHealth();
      },
      onError: (err: unknown) => {
        showError('Reaper Failed', getErrorMessage(err, 'Failed to trigger stale scan reaper'));
      },
    });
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

            <div className="flex items-center pl-1">
              <StatusIndicator status={overdueSchedules > 0 ? 'warning' : pausedSchedules > 0 ? 'warning' : 'healthy'} />
            </div>
          </div>

          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
            <span>{health?.application?.environment ?? 'Production'}</span>
            <span>·</span>
            <span>Celery Beat Scheduler</span>
            <span>·</span>
            <span>Worker: <strong className="text-[var(--text-primary)] font-semibold">{workerStatus}</strong></span>
            <span>·</span>
            <span>Queue Depth: <strong className="text-[var(--text-primary)] font-semibold">{schedulerDepth}</strong></span>
            <span>·</span>
            <span>Updated {updatedString}</span>
          </p>
        </div>

        {/* Polling & Fleet Health Controls */}
        <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
          {/* Beat Daemon Health Badge */}
          {beatStatus === 'HEALTHY' && (
            <button
              type="button"
              onClick={() => setMaintenanceModalOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400 text-xs font-semibold shadow-2xs cursor-pointer hover:bg-emerald-500/15 transition-all"
              title="Celery Beat daemon is active. Click for Fleet Controls & Diagnostics."
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span>Beat: Online {beatSecondsAgo !== null && beatSecondsAgo !== undefined ? `(${beatSecondsAgo}s)` : ''}</span>
            </button>
          )}
          {beatStatus === 'DEGRADED' && (
            <button
              type="button"
              onClick={() => setMaintenanceModalOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400 text-xs font-semibold shadow-2xs cursor-pointer hover:bg-amber-500/15 transition-all"
              title="Heartbeat delayed. Click for Fleet Controls & Diagnostics."
            >
              <AlertTriangle className="size-3.5 text-amber-400" />
              <span>Beat: Delayed ({beatSecondsAgo ?? '?'}s)</span>
            </button>
          )}
          {(beatStatus === 'OFFLINE' || beatStatus === 'UNKNOWN') && (
            <button
              type="button"
              onClick={() => setMaintenanceModalOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 text-xs font-semibold shadow-2xs cursor-pointer hover:bg-rose-500/15 transition-all animate-pulse"
              title="Celery Beat has missed heartbeats. Click for Fleet Controls & Diagnostics."
            >
              <span className="size-2 rounded-full bg-rose-500" />
              <span>Beat: Offline / Stalled</span>
            </button>
          )}

          {/* Fleet Controls Action Button */}
          <button
            type="button"
            onClick={() => setMaintenanceModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/15 text-amber-400 transition-all shadow-2xs cursor-pointer"
          >
            <Wrench size={14} strokeWidth={2.2} />
            <span>Fleet Controls</span>
          </button>

          {/* Scalability Runtime Controls Action Button */}
          <button
            type="button"
            onClick={() => setRuntimeModalOpen(true)}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold rounded-xl border transition-all shadow-2xs cursor-pointer ${
              runtimeConfig?.emergency_dispatch_paused
                ? 'border-rose-500/50 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 animate-pulse'
                : 'border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/15 text-cyan-400'
            }`}
          >
            <SlidersHorizontal size={14} strokeWidth={2.2} />
            <span>Scalability Controls</span>
            {runtimeConfig?.emergency_dispatch_paused && (
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-500/30 text-rose-200">
                PAUSED
              </span>
            )}
          </button>

          {/* Live WebSocket Stream Badge */}
          {isWsLive ? (
            <div
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400 text-xs font-semibold shadow-2xs cursor-default"
              title={lastTickAt ? `Live WebSocket Connected (Last Tick: ${lastTickAt.toLocaleTimeString()})` : 'Live WebSocket Connected'}
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span>Live Stream</span>
            </div>
          ) : (
            <div
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-muted)] text-xs font-semibold shadow-2xs cursor-default"
              title="WebSocket disconnected, polling fallback active"
            >
              <span className="size-2 rounded-full bg-[var(--text-muted)]" />
              <span>Stream Offline</span>
            </div>
          )}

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
              <span>Auto-poll ({isWsLive ? '60s' : '15s'})</span>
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

      {/* ── 1B. Global Emergency Pause Alert Banner ── */}
      {runtimeConfig?.emergency_dispatch_paused && (
        <div className="w-full rounded-2xl border-2 border-rose-500/50 bg-gradient-to-r from-rose-500/20 via-rose-500/10 to-amber-500/10 p-5 sm:p-6 shadow-lg shadow-rose-500/10 space-y-3 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3">
              <div className="size-11 rounded-xl bg-rose-500/25 text-rose-400 border border-rose-500/40 flex items-center justify-center shrink-0 animate-pulse">
                <AlertTriangle size={24} strokeWidth={2.4} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black text-rose-200 m-0">
                    CRITICAL: Cluster-Wide Scheduler Dispatch Is Currently Paused
                  </h3>
                  <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-rose-500/30 text-rose-200 border border-rose-500/40">
                    DISPATCH HALTED
                  </span>
                </div>
                <p className="text-xs text-rose-200/80 font-mono m-0 mt-1">
                  Reason: &ldquo;{runtimeConfig.pause_reason || 'Manual emergency maintenance hold'}&rdquo; • Recurring scans remain safely queued in database and will not fire until resumed.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setRuntimeModalOpen(true)}
                className="px-3.5 py-2 text-xs font-bold rounded-xl border border-rose-500/30 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 transition-all cursor-pointer"
              >
                Configure
              </button>
              <button
                type="button"
                onClick={() => setConfirmEmergencyResumeOpen(true)}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/30 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Play size={13} fill="currentColor" />
                <span>Resume Dispatch</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 2. Telemetry KPI Strip (5 System-Health Style Cards) ─────────── */}
      <section aria-labelledby="fleet-telemetry-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="fleet-telemetry-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-amber-500" />
            Scheduled Fleet Telemetry &amp; Automation Workload
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">Anti-Drift Celery Beat Engine</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Card 1: Total Recurring */}
          <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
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
            </div>
            <div>
              <div className="text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums mb-2">
                <CountUp target={totalSchedules} />
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div className="h-full bg-indigo-500 w-full" />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
              <span>Single: {totalSchedules - bulkSchedules}</span>
              <span className="text-indigo-400 font-bold">Bulk: {bulkSchedules}</span>
            </div>
          </div>

          {/* Card 2: Active Dispatch Fleet */}
          <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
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
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                ACTIVE
              </span>
            </div>
            <div>
              <div className="text-3xl font-black tracking-tight text-emerald-400 tabular-nums mb-2">
                <CountUp target={activeSchedules} />
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${totalSchedules > 0 ? Math.round((activeSchedules / totalSchedules) * 100) : 100}%` }}
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
              <span>Beat Loop</span>
              <span className="text-emerald-500 font-bold">● Operational</span>
            </div>
          </div>

          {/* Card 3: Overdue / Catchup Health */}
          <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-rose-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`size-9 rounded-xl text-white shadow-md flex items-center justify-center ${
                  overdueSchedules > 0
                    ? 'bg-gradient-to-br from-rose-500 to-red-600 shadow-rose-500/25'
                    : 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/25'
                }`}>
                  <Clock3 size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Overdue Lag</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Catchup anti-drift</span>
                </div>
              </div>
              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md border ${
                overdueSchedules > 0
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 animate-pulse'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}>
                {overdueSchedules > 0 ? 'LAG DETECTED' : 'ON TIME'}
              </span>
            </div>
            <div>
              <div className={`text-3xl font-black tracking-tight tabular-nums mb-2 ${
                overdueSchedules > 0 ? 'text-rose-400' : 'text-emerald-400'
              }`}>
                <CountUp target={overdueSchedules} />
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full transition-all duration-300 ${overdueSchedules > 0 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                  style={{ width: `${overdueSchedules > 0 ? 100 : 0}%` }}
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
              <span>Anti-Drift Guard</span>
              <span className={overdueSchedules > 0 ? 'text-rose-400 font-bold' : 'text-emerald-500 font-bold'}>
                {overdueSchedules > 0 ? 'Fast-Forward Active' : '● Synchronized'}
              </span>
            </div>
          </div>

          {/* Card 4: Upcoming Dispatches */}
          <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-cyan-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/25 flex items-center justify-center">
                  <Zap size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Upcoming Runs</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Next 1h / 24h</span>
                </div>
              </div>
            </div>
            <div>
              <div className="text-3xl font-black tracking-tight text-cyan-400 tabular-nums mb-2">
                <CountUp target={upcomingNextHour} />
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div className="h-full bg-cyan-500 w-full" />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
              <span>Next 1h: {upcomingNextHour}</span>
              <span className="text-cyan-400 font-bold">Next 24h: {upcomingNext24h}</span>
            </div>
          </div>

          {/* Card 5: Emergency Paused */}
          <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
                  <AlertTriangle size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Paused Fleet</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Operator held</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
                PAUSED
              </span>
            </div>
            <div>
              <div className="text-3xl font-black tracking-tight text-amber-400 tabular-nums mb-2">
                <CountUp target={pausedSchedules} />
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-amber-500 transition-all duration-300"
                  style={{ width: `${totalSchedules > 0 ? Math.round((pausedSchedules / totalSchedules) * 100) : 0}%` }}
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
              <span>Manual Hold</span>
              <span className={pausedSchedules > 0 ? 'text-amber-400 font-bold' : 'text-[var(--text-muted)]'}>
                {pausedSchedules > 0 ? `${pausedSchedules} Paused` : '0 Paused'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2B. Consecutive Failure Alert Banner (High-Priority Alert) ── */}
      {analyticsData?.consecutive_failures && analyticsData.consecutive_failures.length > 0 && (
        <div className="w-full rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0">
                <ShieldAlert size={20} strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-rose-300 m-0 flex items-center gap-2">
                  <span>Action Required: {analyticsData.consecutive_failures.length} Recurring Scan(s) Failing Consecutively</span>
                </h3>
                <p className="text-xs text-rose-300/80 font-mono m-0 mt-0.5">
                  These schedules have failed 3+ times consecutively due to dead targets, authentication issues, or scanner timeouts.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 self-start sm:self-auto">
              HIGH PRIORITY
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {analyticsData.consecutive_failures.map((f) => (
              <div
                key={f.schedule_id}
                className="p-4 rounded-xl border border-rose-500/25 bg-[var(--bg-card)]/80 hover:bg-[var(--bg-card)] transition-all flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)] truncate max-w-[200px]" title={f.target}>
                      {f.target}
                    </span>
                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30 shrink-0">
                      {f.failure_count}× FAILED
                    </span>
                  </div>
                  <p className="text-xs font-mono text-[var(--text-muted)] line-clamp-2 mt-2 bg-[var(--bg-elevated)] p-2 rounded-lg border border-[var(--border-subtle)]" title={f.last_error}>
                    {f.last_error}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {f.tools.slice(0, 2).map((tool) => (
                      <span key={tool} className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                        {tool}
                      </span>
                    ))}
                    {f.tools.length > 2 && (
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">+{f.tools.length - 2}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const match = items.find((s) => s.id === f.schedule_id);
                      if (match) {
                        setSelectedScan(match);
                        setDrawerTab('history');
                      }
                    }}
                    className="text-xs font-bold text-rose-400 hover:text-rose-300 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <span>Inspect</span>
                    <ArrowUpRight size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 2C. SLA & Dispatch Drift Telemetry Strip ── */}
      <section aria-labelledby="sla-telemetry-title" className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="sla-telemetry-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-cyan-500" />
            Scheduler Dispatch SLA &amp; Queue Lag (Last 24 Hours)
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
            Target: ≤60s Queue Pickup Boundary
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Metric 1: SLA Compliance */}
          <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3 hover:border-cyan-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-8 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 flex items-center justify-center">
                  <Gauge size={17} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-xs font-bold text-[var(--text-primary)] block">SLA Compliance Rate</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Target ≤60s pickup</span>
                </div>
              </div>
              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md border ${
                (analyticsData?.sla.compliance_rate ?? 100) >= 95
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
              }`}>
                {(analyticsData?.sla.compliance_rate ?? 100) >= 95 ? 'ON TARGET' : 'AT RISK'}
              </span>
            </div>
            <div>
              <div className="text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums mb-1">
                {analyticsData?.sla.compliance_rate ?? 100}%
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-cyan-500 transition-all duration-300"
                  style={{ width: `${analyticsData?.sla.compliance_rate ?? 100}%` }}
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
              <span>On-Time: {analyticsData?.sla.on_time_count ?? 0}</span>
              <span className={analyticsData?.sla.lagging_count ? 'text-rose-400 font-bold' : ''}>
                Lagging: {analyticsData?.sla.lagging_count ?? 0}
              </span>
            </div>
          </div>

          {/* Metric 2: Average Drift */}
          <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3 hover:border-cyan-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-8 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 flex items-center justify-center">
                  <Timer size={17} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-xs font-bold text-[var(--text-primary)] block">Average Queue Drift</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Dispatch to worker pickup</span>
                </div>
              </div>
            </div>
            <div>
              <div className="text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums mb-1">
                {analyticsData?.sla.avg_drift_seconds ?? 0}s
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-cyan-500 transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.round(((analyticsData?.sla.avg_drift_seconds ?? 0) / 60) * 100))}%` }}
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
              <span>Evaluated: {analyticsData?.sla.total_evaluated ?? 0} runs</span>
              <span className="text-cyan-400 font-bold">24h Window</span>
            </div>
          </div>

          {/* Metric 3: P95 Queue Lag */}
          <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3 hover:border-cyan-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-8 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 flex items-center justify-center">
                  <Activity size={17} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-xs font-bold text-[var(--text-primary)] block">P95 Queue Latency</span>
                  <span className="text-[11px] text-[var(--text-muted)]">95% of jobs start under</span>
                </div>
              </div>
            </div>
            <div>
              <div className="text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums mb-1">
                {analyticsData?.sla.p95_drift_seconds ?? 0}s
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-cyan-500 transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.round(((analyticsData?.sla.p95_drift_seconds ?? 0) / 60) * 100))}%` }}
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
              <span>Worst 5% boundary</span>
              <span className={(analyticsData?.sla.p95_drift_seconds ?? 0) <= 60 ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                {(analyticsData?.sla.p95_drift_seconds ?? 0) <= 60 ? 'Normal' : 'Elevated'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2D. 24-Hour Fleet Capacity Heatmap & Hourly Density ── */}
      <section aria-labelledby="timeline-title" className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 id="timeline-title" className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2.5">
              <BarChart3 size={18} className="text-amber-500" />
              <span>Upcoming 24-Hour Fleet Capacity &amp; Hourly Density</span>
            </h2>
            <p className="text-xs text-[var(--text-muted)] font-mono m-0">
              Projected execution distribution across next 24 one-hour intervals based on active cron patterns.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
              <span className="size-2.5 rounded bg-emerald-500/80" /> ≤5 Optimal
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
              <span className="size-2.5 rounded bg-amber-500/80" /> 6-15 Moderate
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
              <span className="size-2.5 rounded bg-orange-500/80" /> 16-30 Heavy
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
              <span className="size-2.5 rounded bg-rose-500/80" /> 30+ Critical
            </span>
          </div>
        </div>

        {/* 24-Hour Visual Bar Grid */}
        <div className="grid grid-cols-6 sm:grid-cols-12 lg:grid-cols-24 gap-1.5 sm:gap-2 pt-2">
          {(analyticsData?.timeline_24h || []).map((hour, idx) => {
            const maxVal = Math.max(...(analyticsData?.timeline_24h || []).map((h) => h.scan_count), 1);
            const heightPct = Math.max(12, Math.round((hour.scan_count / maxVal) * 100));

            const barColors: Record<string, string> = {
              optimal: 'bg-emerald-500',
              moderate: 'bg-amber-500',
              heavy: 'bg-orange-500',
              critical: 'bg-rose-500',
            };

            return (
              <div
                key={hour.hour_utc || idx}
                className="group relative flex flex-col items-center justify-end p-2 rounded-xl border border-[var(--border-subtle)] hover:border-[var(--border-default)] bg-[var(--bg-elevated)]/50 hover:bg-[var(--bg-elevated)] transition-all cursor-pointer h-32"
                title={`${hour.hour_label} UTC: ${hour.scan_count} scan(s), ${hour.target_count} target(s)`}
              >
                {/* Count Badge on Top */}
                <span className="text-[11px] font-mono font-bold text-[var(--text-secondary)] mb-1">
                  {hour.scan_count}
                </span>

                {/* Vertical Bar */}
                <div className="w-full flex-1 flex items-end justify-center px-1">
                  <div
                    className={`w-full max-w-[16px] rounded-t-sm transition-all duration-300 ${barColors[hour.density] || 'bg-cyan-500'}`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>

                {/* Hour Label */}
                <span className="text-[10px] font-mono text-[var(--text-muted)] mt-2">
                  {hour.hour_label.split(':')[0]}h
                </span>

                {/* Hover Tooltip Popover */}
                <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col items-center z-50 pointer-events-none">
                  <div className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] shadow-lg text-[11px] font-mono text-[var(--text-primary)] whitespace-nowrap space-y-0.5">
                    <div className="font-bold text-amber-400">{hour.hour_label} UTC</div>
                    <div>{hour.scan_count} scan{hour.scan_count !== 1 ? 's' : ''}</div>
                    <div className="text-[var(--text-muted)]">{hour.target_count} target{hour.target_count !== 1 ? 's' : ''}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── 3. Filter, Search, and Fleet Table ───────────────────────────── */}
      <section aria-labelledby="fleet-table-title" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 id="fleet-table-title" className="text-lg font-bold text-[var(--text-primary)] m-0">
              Fleet Schedules Directory
            </h2>
            <p className="text-xs text-[var(--text-muted)] m-0">
              Cross-organization scan schedules, recurrence intervals, bulk targets, and emergency overrides.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Active / Paused Filter Buttons */}
            <div className="flex items-center bg-[var(--bg-elevated)] p-1 rounded-xl border border-[var(--border-default)] shadow-2xs">
              {(['ALL', 'ACTIVE', 'PAUSED'] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => {
                    setActiveFilter(filter);
                    setPage(0);
                  }}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    activeFilter === filter
                      ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {filter === 'ALL' ? 'All Schedules' : filter === 'ACTIVE' ? 'Active Only' : 'Paused Only'}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative min-w-[240px] sm:min-w-[280px]">
              <Search
                size={14}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                placeholder="Search target, tool, user, or org ID..."
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-amber-500/50 shadow-2xs"
              />
            </div>
          </div>
        </div>

        {/* ── Table Card ──────────────────────────────────────────────── */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
          {isLoading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3">
              <RefreshCw size={24} className="animate-spin text-amber-500" />
              <span className="text-xs font-mono text-[var(--text-muted)]">Loading scheduled scan fleet...</span>
            </div>
          ) : isScansError ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-center px-4">
              <div className="size-12 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center">
                <AlertTriangle size={24} />
              </div>
              <span className="text-sm font-bold text-[var(--text-primary)]">Failed to load fleet schedules</span>
              <span className="text-xs text-[var(--text-muted)] max-w-md">
                {getErrorMessage(scansError, 'An error occurred while fetching scheduled scans from the platform admin API.')}
              </span>
              <button
                type="button"
                onClick={() => refetchScans()}
                className="mt-2 px-4 py-2 text-xs font-bold rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all cursor-pointer"
              >
                Retry
              </button>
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
                    <th className="py-3.5 px-4 sm:px-6">Target &amp; Tools</th>
                    <th className="py-3.5 px-4">Fleet Status</th>
                    <th className="py-3.5 px-4">Cron Expression</th>
                    <th className="py-3.5 px-4">Organization &amp; User</th>
                    <th className="py-3.5 px-4">Next Dispatch</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                  {items.map((scan: PlatformScheduledScanItem) => {
                    const toolsList = (scan.tools && scan.tools.length > 0) ? scan.tools : (scan.tool ? [scan.tool] : []);

                    return (
                      <tr
                        key={scan.id}
                        className="hover:bg-[var(--bg-elevated)]/40 transition-colors cursor-pointer group"
                        onClick={() => {
                          setSelectedScan(scan);
                          setDrawerTab('config');
                        }}
                      >
                        {/* Target & Tools */}
                        <td className="py-3.5 px-4 sm:px-6">
                          <div className="flex flex-col space-y-1">
                            {/* Target label / bulk indicator */}
                            {scan.targets && scan.targets.length > 0 ? (
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/25">
                                  <Layers3 size={11} />
                                  Bulk ({scan.targets.length} targets)
                                </span>
                                <span
                                  className="font-mono text-xs text-[var(--text-secondary)] truncate max-w-[200px]"
                                  title={scan.targets.join(', ')}
                                >
                                  {scan.targets.slice(0, 2).join(', ')}{scan.targets.length > 2 ? ` +${scan.targets.length - 2} more` : ''}
                                </span>
                              </div>
                            ) : scan.target_group_id ? (
                              <div className="flex items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/25">
                                  Group: {scan.target_group_name || scan.target_group_id}
                                </span>
                              </div>
                            ) : (
                              <span
                                className="font-mono font-bold text-sm text-[var(--text-primary)] max-w-[240px] truncate block"
                                title={scan.target || '—'}
                              >
                                {scan.target || '—'}
                              </span>
                            )}

                            {/* Tools list & Schedule ID */}
                            <div className="flex items-center gap-2 flex-wrap">
                              {toolsList.map((t) => (
                                <span
                                  key={t}
                                  className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                                >
                                  {t}
                                </span>
                              ))}
                              <div className="flex items-center gap-1 text-[var(--text-muted)]" onClick={(e) => e.stopPropagation()}>
                                <span className="font-mono text-[10px] truncate max-w-[120px]">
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

                        {/* Fleet Status */}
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
                          <div>
                            Next:{' '}
                            <strong className="text-[var(--text-secondary)] font-mono">
                              {scan.next_run_at ? new Date(scan.next_run_at).toLocaleString() : '—'}
                            </strong>
                          </div>
                          {scan.last_run_at && (
                            <div className="text-[10px] text-[var(--text-muted)]/80 mt-0.5">
                              Last: {new Date(scan.last_run_at).toLocaleDateString()} (Runs: {scan.run_count ?? 0})
                            </div>
                          )}
                        </td>

                        {/* Actions Column */}
                        <td className="py-3.5 px-4 sm:px-6 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Run Now Button */}
                            <button
                              type="button"
                              onClick={() => setRunNowDialog({ open: true, scan })}
                              className="p-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 transition-all cursor-pointer shadow-2xs"
                              title="Run Now (Trigger on-demand execution)"
                            >
                              <Play size={13} />
                            </button>

                            {/* Details Button */}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedScan(scan);
                                setDrawerTab('config');
                              }}
                              className="p-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                              title="View Details & History"
                            >
                              <Eye size={13} />
                            </button>

                            {/* Pause / Resume Button */}
                            <button
                              type="button"
                              onClick={() => setToggleDialog({ open: true, scan })}
                              disabled={updateStatusMutation.isPending}
                              className={`p-1.5 rounded-xl border transition-all cursor-pointer shadow-2xs ${
                                scan.is_active
                                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'
                                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                              }`}
                              title={scan.is_active ? 'Emergency Pause' : 'Resume Schedule'}
                            >
                              {scan.is_active ? <PowerOff size={13} /> : <Power size={13} />}
                            </button>

                            {/* Delete Button */}
                            <button
                              type="button"
                              onClick={() => setDeleteDialog({ open: true, scan })}
                              className="p-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-all cursor-pointer shadow-2xs"
                              title="Delete Schedule"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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

      {/* ── 4. Slide-Over Detail & History Drawer ─────────────────────────── */}
      {selectedScan && (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedScan(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-3xl max-h-[90vh] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden flex flex-col text-left relative z-10 animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-elevated)] shrink-0">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                  <CalendarClock size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
                      {selectedScan.label || selectedScan.target || `Bulk Schedule (${selectedScan.targets?.length ?? 0} targets)`}
                    </h3>
                    <StatusIndicator status={selectedScan.is_active ? 'active' : 'paused'} />
                  </div>
                  <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5 font-mono">
                    ID: {selectedScan.id} · Org: {selectedScan.org_id}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedScan(null)}
                className="size-8 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Navigation Tabs */}
            <div className="flex border-b border-[var(--border-subtle)] px-6 bg-[var(--bg-elevated)]/50 shrink-0">
              <button
                type="button"
                onClick={() => setDrawerTab('config')}
                className={`py-3 px-4 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
                  drawerTab === 'config'
                    ? 'border-amber-500 text-amber-400'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <FileText size={14} />
                <span>Configuration &amp; Targets</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('history')}
                className={`py-3 px-4 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
                  drawerTab === 'history'
                    ? 'border-amber-500 text-amber-400'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Clock3 size={14} />
                <span>Execution History ({historyData?.total ?? 0})</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6 text-sm">
              {drawerTab === 'config' ? (
                <div className="space-y-6">
                  {/* Targets Section */}
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase font-bold text-[var(--text-muted)] flex items-center gap-1.5">
                        <Globe size={13} />
                        Target Configuration
                      </span>
                      {selectedScan.targets && selectedScan.targets.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleCopy('all-targets', selectedScan.targets!.join('\n'))}
                          className="text-[11px] font-mono text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
                        >
                          <Copy size={11} />
                          <span>Copy all {selectedScan.targets.length} targets</span>
                        </button>
                      )}
                    </div>

                    {selectedScan.targets && selectedScan.targets.length > 0 ? (
                      <div className="space-y-2">
                        <div className="text-xs text-[var(--text-secondary)] font-medium">
                          Multi-target bulk schedule ({selectedScan.targets.length} targets):
                        </div>
                        <div className="max-h-36 overflow-y-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5 font-mono text-xs space-y-1">
                          {selectedScan.targets.map((t, idx) => (
                            <div key={idx} className="text-[var(--text-primary)] flex items-center justify-between py-0.5 px-1.5 hover:bg-[var(--bg-elevated)] rounded">
                              <span>{t}</span>
                              <span className="text-[10px] text-[var(--text-muted)]">#{idx + 1}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : selectedScan.target_group_id ? (
                      <div className="text-sm font-mono text-[var(--text-primary)]">
                        Target Group ID: <strong className="text-blue-400">{selectedScan.target_group_id}</strong>
                        {selectedScan.target_group_name && ` (${selectedScan.target_group_name})`}
                      </div>
                    ) : (
                      <div className="text-sm font-mono font-bold text-[var(--text-primary)]">
                        {selectedScan.target || 'None configured'}
                      </div>
                    )}
                  </div>

                  {/* Schedule Recurrence Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-1">
                      <span className="text-[11px] uppercase font-bold text-[var(--text-muted)] block">Cron Expression</span>
                      <code className="text-sm font-mono font-bold text-amber-400 block">{selectedScan.cron_expression}</code>
                      <span className="text-[11px] text-[var(--text-muted)] block">Timezone: {selectedScan.timezone || 'UTC'}</span>
                    </div>

                    <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-1">
                      <span className="text-[11px] uppercase font-bold text-[var(--text-muted)] block">Execution Cadence</span>
                      <div className="text-sm font-bold text-[var(--text-primary)]">
                        Next: {selectedScan.next_run_at ? new Date(selectedScan.next_run_at).toLocaleString() : '—'}
                      </div>
                      <span className="text-[11px] text-[var(--text-muted)] block">
                        Last Run: {selectedScan.last_run_at ? new Date(selectedScan.last_run_at).toLocaleString() : 'Never'} (Total runs: {selectedScan.run_count ?? 0})
                      </span>
                    </div>
                  </div>

                  {/* Scanner Tools Section */}
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
                    <span className="text-xs uppercase font-bold text-[var(--text-muted)] flex items-center gap-1.5">
                      <Terminal size={13} />
                      Configured Tools
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {((selectedScan.tools && selectedScan.tools.length > 0) ? selectedScan.tools : (selectedScan.tool ? [selectedScan.tool] : [])).map((t) => (
                        <span key={t} className="px-2 py-1 rounded-md text-xs font-mono font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Metadata & Notifications */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
                    <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-1 text-[var(--text-muted)]">
                      <div>Organization: <span className="text-[var(--text-primary)]">{selectedScan.org_id}</span></div>
                      <div>User ID: <span className="text-[var(--text-primary)]">{selectedScan.user_id || 'System'}</span></div>
                      <div>Created: <span className="text-[var(--text-primary)]">{selectedScan.created_at ? new Date(selectedScan.created_at).toLocaleDateString() : '—'}</span></div>
                    </div>

                    <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-1 text-[var(--text-muted)]">
                      <div className="flex items-center gap-1.5">
                        <Mail size={12} />
                        <span>Recipients: {selectedScan.recipient_emails?.length ? selectedScan.recipient_emails.join(', ') : 'None'}</span>
                      </div>
                      <div>Notify Complete: <span className="text-[var(--text-primary)]">{selectedScan.notify_on_complete ? 'Yes' : 'No'}</span></div>
                      <div>Notify Failure: <span className="text-[var(--text-primary)]">{selectedScan.notify_on_failure ? 'Yes' : 'No'}</span></div>
                    </div>
                  </div>
                </div>
              ) : (
                /* Execution History Tab */
                <div className="space-y-4">
                  {isHistoryLoading ? (
                    <div className="py-12 flex flex-col items-center justify-center gap-2">
                      <RefreshCw size={20} className="animate-spin text-amber-500" />
                      <span className="text-xs font-mono text-[var(--text-muted)]">Loading execution history...</span>
                    </div>
                  ) : !historyData?.items || historyData.items.length === 0 ? (
                    <div className="py-12 flex flex-col items-center justify-center gap-2 text-center text-[var(--text-muted)]">
                      <Clock3 size={28} className="opacity-40" />
                      <span className="text-sm font-bold text-[var(--text-primary)]">No execution history recorded</span>
                      <span className="text-xs">This schedule has not triggered any scans yet or history was cleared.</span>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[var(--border-subtle)] overflow-hidden">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                            <th className="py-2.5 px-3">Run ID</th>
                            <th className="py-2.5 px-3">Target</th>
                            <th className="py-2.5 px-3">Status</th>
                            <th className="py-2.5 px-3">Started / Duration</th>
                            <th className="py-2.5 px-3">Findings</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                          {historyData.items.map((h: PlatformScheduledScanHistoryItem) => (
                            <tr key={h.scan_id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                              <td className="py-2.5 px-3 font-mono font-bold text-[var(--text-primary)]">
                                {h.scan_id}
                              </td>
                              <td className="py-2.5 px-3 text-[var(--text-secondary)] font-mono">
                                {h.target}
                              </td>
                              <td className="py-2.5 px-3">
                                <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  h.status === 'completed'
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : h.status === 'failed'
                                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                }`}>
                                  {h.status}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-[var(--text-muted)] font-mono">
                                <div>{h.started_at ? new Date(h.started_at).toLocaleTimeString() : '—'}</div>
                                {h.duration_seconds != null && <div>{h.duration_seconds}s duration</div>}
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="font-bold text-[var(--text-primary)]">{h.findings_count}</span>
                                {h.severity_summary?.critical > 0 && (
                                  <span className="ml-1 text-[10px] text-rose-400 font-bold">({h.severity_summary.critical} crit)</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer Actions */}
            <div className="px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setDeleteDialog({ open: true, scan: selectedScan })}
                className="px-3 py-2 text-xs font-bold rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 size={13} />
                <span>Delete Schedule</span>
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setToggleDialog({ open: true, scan: selectedScan })}
                  className={`px-3 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer flex items-center gap-1.5 ${
                    selectedScan.is_active
                      ? 'border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'
                      : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                  }`}
                >
                  {selectedScan.is_active ? <PowerOff size={13} /> : <Power size={13} />}
                  <span>{selectedScan.is_active ? 'Emergency Pause' : 'Resume'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRunNowDialog({ open: true, scan: selectedScan })}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-all cursor-pointer shadow-sm shadow-indigo-500/30 flex items-center gap-1.5"
                >
                  <Play size={13} />
                  <span>Run Now</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 5. Confirmation Dialog: Emergency Pause / Resume ───────────────── */}
      <ConfirmDialog
        open={toggleDialog.open}
        title={toggleDialog.scan?.is_active ? 'Emergency Pause Schedule?' : 'Resume Scheduled Scan?'}
        badgeLabel={toggleDialog.scan?.is_active ? 'EMERGENCY ACTION' : 'RESUME SCHEDULE'}
        message={
          toggleDialog.scan?.is_active
            ? `Are you sure you want to perform an administrative emergency pause on recurring scan schedule (${toggleDialog.scan?.id})?`
            : `Are you sure you want to resume recurring scan schedule (${toggleDialog.scan?.id})?`
        }
        detail={
          toggleDialog.scan?.is_active
            ? 'This action will prevent all future executions and stop Celery Beat from scheduling runs.'
            : 'Celery Beat will resume automated dispatches based on the configured cron frequency.'
        }
        structuredDetails={
          toggleDialog.scan
            ? {
                warningTitle: toggleDialog.scan.is_active
                  ? 'This will immediately pause automated runs'
                  : 'This will activate automated scan dispatches',
                warningText: `Are you sure you want to update active state on schedule (${toggleDialog.scan.id})?`,
                warningSubtext: toggleDialog.scan.is_active
                  ? 'This action will prevent all future executions.'
                  : 'Automated tasks will be scheduled and queued according to the cron cadence.',
                sectionTitle: 'Schedule Details',
                scheduleName: toggleDialog.scan.label || 'Scheduled Scan',
                scheduleSubname: toggleDialog.scan.id,
                target: toggleDialog.scan.target || `${toggleDialog.scan.targets?.length ?? 0} bulk targets`,
                targetCount: toggleDialog.scan.targets?.length ? `${toggleDialog.scan.targets.length} targets` : '1 target',
                nextRun: toggleDialog.scan.next_run_at ? new Date(toggleDialog.scan.next_run_at).toLocaleString() : 'Cron Dispatcher',
                nextRunRelative: toggleDialog.scan.cron_expression ? `Cron: ${toggleDialog.scan.cron_expression}` : undefined,
                whatHappensNext: toggleDialog.scan.is_active
                  ? [
                      'All future executions will be paused',
                      'Running scans will be allowed to complete',
                      'You can resume anytime',
                    ]
                  : [
                      'Celery Beat will compute next future run',
                      'Anti-drift fast-forward prevents duplicate storms',
                      'You can pause anytime',
                    ],
                auditLogged: true,
              }
            : undefined
        }
        confirmLabel={toggleDialog.scan?.is_active ? 'Confirm Emergency Pause' : 'Confirm Resume'}
        variant={toggleDialog.scan?.is_active ? 'danger' : 'info'}
        loading={updateStatusMutation.isPending}
        onConfirm={handleConfirmToggle}
        onCancel={() => setToggleDialog({ open: false })}
      />

      {/* ── 6. Confirmation Dialog: Run Now ─────────────────────────────────── */}
      <ConfirmDialog
        open={runNowDialog.open}
        title="Trigger On-Demand Execution?"
        badgeLabel="MANUAL EXECUTION"
        message={`Are you sure you want to trigger an immediate execution of schedule "${runNowDialog.scan?.label || runNowDialog.scan?.target || runNowDialog.scan?.id}"?`}
        detail="This will enqueue a scan immediately without altering the recurring cron schedule cadence."
        confirmLabel="Trigger Scan Now"
        variant="info"
        loading={runNowMutation.isPending}
        onConfirm={handleConfirmRunNow}
        onCancel={() => setRunNowDialog({ open: false })}
      />

      {/* ── 7. Confirmation Dialog: Delete Schedule ─────────────────────────── */}
      <ConfirmDialog
        open={deleteDialog.open}
        title="Permanently Delete Scheduled Scan?"
        badgeLabel="DELETE SCHEDULE"
        message={`Are you sure you want to permanently delete schedule "${deleteDialog.scan?.label || deleteDialog.scan?.target || deleteDialog.scan?.id}"?`}
        detail="This schedule will be permanently removed from the system. Past completed scan results will be retained in history."
        confirmLabel="Delete Permanently"
        variant="danger"
        loading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteDialog({ open: false })}
      />

      {/* ── 8. Fleet Maintenance & Reset Controls Modal ────────────────────── */}
      {maintenanceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-3xl rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-6 border-b border-[var(--border-default)] flex items-center justify-between bg-[var(--bg-elevated)]/50">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shadow-xs">
                  <Wrench size={20} strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[var(--text-primary)] m-0">
                    Fleet Controls &amp; Scheduler Diagnostics
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] font-mono m-0 mt-0.5">
                    Real-time Celery Beat health telemetry, lock flushing, and anti-drift synchronization
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMaintenanceModalOpen(false)}
                className="size-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Telemetry Status Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Beat Daemon Health */}
                <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/40 space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center justify-between">
                    <span>Beat Cron Engine</span>
                    <StatusIndicator status={beatStatus === 'HEALTHY' ? 'healthy' : beatStatus === 'DEGRADED' ? 'warning' : 'critical'} />
                  </span>
                  <div className="pt-1">
                    <span className="text-xl font-black text-[var(--text-primary)] block">
                      {beatStatus === 'HEALTHY' ? 'Online' : beatStatus === 'DEGRADED' ? 'Degraded' : 'Offline'}
                    </span>
                    <span className="text-[11px] font-mono text-[var(--text-muted)] block mt-0.5">
                      Last tick: {beatSecondsAgo !== null && beatSecondsAgo !== undefined ? `${beatSecondsAgo}s ago` : 'None'}
                    </span>
                    <span className="text-[11px] font-mono text-[var(--text-muted)] block">
                      Tick duration: {beatHealth?.last_tick_duration_ms ?? 0}ms
                    </span>
                  </div>
                </div>

                {/* Queue Backlogs */}
                <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/40 space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center justify-between">
                    <span>Celery Queues</span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                      REDIS DB 1
                    </span>
                  </span>
                  <div className="pt-1 space-y-0.5 text-xs font-mono">
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>scheduler:</span>
                      <strong className="text-[var(--text-primary)]">{rawQueues?.scheduler ?? 0}</strong>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>scans.bulk:</span>
                      <strong className="text-[var(--text-primary)]">{rawQueues?.scans_bulk ?? 0}</strong>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>scans.slow:</span>
                      <strong className="text-[var(--text-primary)]">{rawQueues?.scans_slow ?? 0}</strong>
                    </div>
                  </div>
                </div>

                {/* Scheduler Fleet State */}
                <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/40 space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center justify-between">
                    <span>Fleet Alignment</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${overdueSchedules > 0 ? 'bg-amber-500/15 text-amber-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                      {overdueSchedules > 0 ? `${overdueSchedules} Lagging` : 'In Sync'}
                    </span>
                  </span>
                  <div className="pt-1 space-y-0.5 text-xs font-mono">
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Active / Paused:</span>
                      <strong className="text-[var(--text-primary)]">{activeSchedules} / {pausedSchedules}</strong>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Bulk Multi-Target:</span>
                      <strong className="text-[var(--text-primary)]">{bulkSchedules}</strong>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Worker Pool:</span>
                      <strong className="text-[var(--text-primary)]">{workerStatus}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Maintenance & Reset Actions Section */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
                  <SlidersHorizontal size={14} className="text-amber-500" />
                  <span>Corrective Operations &amp; Reset Actions</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Action 1: Synchronize Overdue */}
                  <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-amber-500/30 transition-all flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <CalendarClock size={16} className="text-amber-400" />
                        <span className="text-sm font-bold text-[var(--text-primary)]">Fast-Forward Overdue Schedules</span>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                        Recalculates <code className="text-amber-400">next_run_at</code> to strictly future occurrences for all lagging schedules. Prevents multi-hour catchup loops and task flood after scheduler restarts.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmFastForwardOpen(true)}
                      className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 transition-all cursor-pointer"
                    >
                      <RefreshCw size={13} />
                      <span>Synchronize Schedules ({overdueSchedules})</span>
                    </button>
                  </div>

                  {/* Action 2: Clear Redis Stale Locks */}
                  <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-sky-500/30 transition-all flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Zap size={16} className="text-sky-400" />
                        <span className="text-sm font-bold text-[var(--text-primary)]">Flush Stale Redis Locks</span>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                        Clears orphaned <code className="text-sky-400">sched_lock:*</code> keys from Redis DB 1. Use when worker or beat containers crashed while holding schedule locks, unblocking frozen dispatches.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmClearLocksOpen(true)}
                      className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-lg border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 transition-all cursor-pointer"
                    >
                      <Zap size={13} />
                      <span>Clear Stale Locks</span>
                    </button>
                  </div>

                  {/* Action 3: Force Immediate Beat Dispatch */}
                  <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-emerald-500/30 transition-all flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Play size={16} className="text-emerald-400" />
                        <span className="text-sm font-bold text-[var(--text-primary)]">Force Beat Dispatch Cycle</span>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                        Triggers an immediate out-of-band execution of <code className="text-emerald-400">check_due_scans</code> via Celery. Instantly scans and fires all due schedules without waiting for the 60s cron interval.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmForceDispatchOpen(true)}
                      className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 transition-all cursor-pointer"
                    >
                      <Play size={13} />
                      <span>Dispatch Due Now</span>
                    </button>
                  </div>

                  {/* Action 4: Run Stale Scan Reaper */}
                  <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-violet-500/30 transition-all flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Activity size={16} className="text-violet-400" />
                        <span className="text-sm font-bold text-[var(--text-primary)]">Trigger Stale Scan Reaper</span>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                        Enqueues <code className="text-violet-400">reap_stale_scans</code> to detect and fail hanging non-bulk tasks older than 30 minutes. Frees scanner worker pool capacity across all clusters.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmReapStaleOpen(true)}
                      className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-lg border border-violet-500/30 bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 transition-all cursor-pointer"
                    >
                      <Activity size={13} />
                      <span>Run Reaper Maintenance</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-[var(--border-default)] bg-[var(--bg-elevated)]/30 flex items-center justify-between">
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                All maintenance and reset actions are logged to Platform Audit Logs.
              </span>
              <button
                type="button"
                onClick={() => setMaintenanceModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 8B. Dynamic Scalability Controls Modal ──────────────────────────── */}
      {runtimeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-6 border-b border-[var(--border-default)] flex items-center justify-between bg-[var(--bg-elevated)]/50">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 flex items-center justify-center shadow-xs">
                  <SlidersHorizontal size={20} strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[var(--text-primary)] m-0">
                    Dynamic Runtime Scalability Controls
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] font-mono m-0 mt-0.5">
                    Live tuning for execution jitter, multi-tenant fair share, and cluster-wide emergency switches
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRuntimeModalOpen(false)}
                className="size-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Section 1: Global Emergency Dispatch Pause Switch */}
              <div className={`p-4 rounded-xl border transition-all ${
                formEmergencyPaused
                  ? 'border-rose-500/50 bg-rose-500/10'
                  : 'border-[var(--border-default)] bg-[var(--bg-elevated)]/30'
              }`}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[var(--text-primary)]">
                        Global Emergency Dispatch Pause
                      </span>
                      {formEmergencyPaused ? (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                          HALTED
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] m-0 mt-1 leading-relaxed">
                      Halts recurring scan dispatches cluster-wide during worker maintenance or incident response without deleting schedules. Celery Beat continues heartbeat monitoring.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                    <input
                      type="checkbox"
                      checked={formEmergencyPaused}
                      onChange={(e) => setFormEmergencyPaused(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-500"></div>
                  </label>
                </div>

                {formEmergencyPaused && (
                  <div className="mt-4 pt-3 border-t border-rose-500/20">
                    <label className="block text-xs font-semibold text-rose-200 mb-1">
                      Maintenance Hold Reason (Displayed to cluster admins):
                    </label>
                    <input
                      type="text"
                      value={formPauseReason}
                      onChange={(e) => setFormPauseReason(e.target.value)}
                      placeholder="e.g. Worker node scaling maintenance or upstream API outage..."
                      className="w-full text-xs font-mono px-3 py-2 rounded-lg border border-rose-500/30 bg-[var(--bg-card)] text-[var(--text-primary)] focus:outline-none focus:border-rose-500"
                    />
                  </div>
                )}
              </div>

              {/* Section 2: Top-of-the-Hour Anti-Thundering Herd & Jitter Engine */}
              <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/30 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Timer size={16} className="text-amber-400" />
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      Top-of-the-Hour Anti-Thundering Herd Jitter
                    </span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={formJitterEnabled}
                      onChange={(e) => setFormJitterEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
                  </label>
                </div>
                <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                  Smooths execution spikes by distributing batch tasks deterministically across a countdown window.
                </p>

                {formJitterEnabled && (
                  <div className="space-y-4 pt-2">
                    {/* Jitter Window Slider */}
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                        <span className="text-[var(--text-secondary)] font-semibold">Max Jitter Window:</span>
                        <span className="font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                          {formJitterMaxSeconds} seconds ({Math.round((formJitterMaxSeconds / 60) * 10) / 10} min)
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="300"
                        step="15"
                        value={formJitterMaxSeconds}
                        onChange={(e) => setFormJitterMaxSeconds(Number(e.target.value))}
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] font-mono text-[var(--text-muted)] mt-1">
                        <span>0s (Instant)</span>
                        <span>60s</span>
                        <span>180s (Default)</span>
                        <span>300s (Max)</span>
                      </div>
                    </div>

                    {/* Overdue Threshold Slider */}
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                        <span className="text-[var(--text-secondary)] font-semibold">Overdue Lag Bypass Threshold:</span>
                        <span className="font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                          {formJitterOverdueThreshold} seconds
                        </span>
                      </div>
                      <input
                        type="range"
                        min="15"
                        max="180"
                        step="15"
                        value={formJitterOverdueThreshold}
                        onChange={(e) => setFormJitterOverdueThreshold(Number(e.target.value))}
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                      <span className="text-[10px] text-[var(--text-muted)] block mt-1">
                        Schedules lagging by more than this duration skip jitter and fire immediately.
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Section 3: Multi-Tenant Fair-Share Concurrency Limiter */}
              <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/30 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Gauge size={16} className="text-emerald-400" />
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      Multi-Tenant Fair-Share Concurrency Limiter
                    </span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={formFairShareEnabled}
                      onChange={(e) => setFormFairShareEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                  </label>
                </div>
                <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                  Prevents noisy neighbors from exhausting scanner worker capacity by limiting concurrent running scheduled scans per organization tier.
                </p>

                {formFairShareEnabled && (
                  <div className="space-y-4 pt-2">
                    {/* Free Tier */}
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                        <span className="text-[var(--text-secondary)] font-semibold">Free Tier Limit:</span>
                        <span className="font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          {formTierFree} concurrent scans
                        </span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="15"
                        step="1"
                        value={formTierFree}
                        onChange={(e) => setFormTierFree(Number(e.target.value))}
                        className="w-full accent-emerald-500 cursor-pointer"
                      />
                    </div>

                    {/* Pro Tier */}
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                        <span className="text-[var(--text-secondary)] font-semibold">Pro Tier Limit:</span>
                        <span className="font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          {formTierPro} concurrent scans
                        </span>
                      </div>
                      <input
                        type="range"
                        min="3"
                        max="30"
                        step="1"
                        value={formTierPro}
                        onChange={(e) => setFormTierPro(Number(e.target.value))}
                        className="w-full accent-emerald-500 cursor-pointer"
                      />
                    </div>

                    {/* Enterprise Tier */}
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                        <span className="text-[var(--text-secondary)] font-semibold">Enterprise Tier Limit:</span>
                        <span className="font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          {formTierEnterprise} concurrent scans
                        </span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="100"
                        step="5"
                        value={formTierEnterprise}
                        onChange={(e) => setFormTierEnterprise(Number(e.target.value))}
                        className="w-full accent-emerald-500 cursor-pointer"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Section 4: Dispatch Keyset Batch Limit */}
              <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers3 size={16} className="text-cyan-400" />
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      Beat Keyset Query Limit
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                    {formBatchSize} schedules / tick
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                  Maximum schedules claimed in a single Beat tick before enqueuing background drain workers.
                </p>
                <input
                  type="range"
                  min="50"
                  max="1000"
                  step="50"
                  value={formBatchSize}
                  onChange={(e) => setFormBatchSize(Number(e.target.value))}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-[var(--border-default)] bg-[var(--bg-elevated)]/30 flex items-center justify-between">
              <button
                type="button"
                onClick={handleResetRuntimeConfig}
                disabled={resetConfigMutation.isPending}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
              >
                <RotateCcw size={13} />
                <span>Reset to Defaults</span>
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setRuntimeModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveRuntimeConfig}
                  disabled={updateConfigMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-600/30 transition-all cursor-pointer disabled:opacity-50"
                >
                  {updateConfigMutation.isPending ? (
                    <RefreshCw size={13} className="animate-spin" />
                  ) : (
                    <Check size={13} />
                  )}
                  <span>Apply Changes</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 9. Confirmation Dialog: Fast Forward Overdue ─────────────────────── */}
      <ConfirmDialog
        open={confirmFastForwardOpen}
        title="Synchronize & Fast-Forward Overdue Schedules?"
        badgeLabel="ANTI-DRIFT RESET"
        message={`Are you sure you want to fast-forward all ${overdueSchedules} overdue recurring schedules into the future?`}
        detail="This will recompute next_run_at strictly to future recurring times without firing past missed intervals, preventing queue congestion."
        confirmLabel="Fast-Forward Overdue Schedules"
        variant="info"
        loading={fastForwardMutation.isPending}
        onConfirm={handleConfirmFastForward}
        onCancel={() => setConfirmFastForwardOpen(false)}
      />

      {/* ── 10. Confirmation Dialog: Clear Locks ────────────────────────────── */}
      <ConfirmDialog
        open={confirmClearLocksOpen}
        title="Clear Stale Scheduler Locks?"
        badgeLabel="REDIS LOCK RESET"
        message="Are you sure you want to delete all sched_lock:* keys in Redis?"
        detail="Only perform this operation if you suspect scheduler workers crashed and left locks held. This will immediately unblock all schedules."
        confirmLabel="Clear Redis Locks"
        variant="danger"
        loading={clearLocksMutation.isPending}
        onConfirm={handleConfirmClearLocks}
        onCancel={() => setConfirmClearLocksOpen(false)}
      />

      {/* ── 11. Confirmation Dialog: Force Dispatch ─────────────────────────── */}
      <ConfirmDialog
        open={confirmForceDispatchOpen}
        title="Force Immediate Beat Dispatch Cycle?"
        badgeLabel="MANUAL DISPATCH"
        message="Trigger an immediate Celery Beat check_due_scans evaluation?"
        detail="This will evaluate all active schedules and fire any due scans immediately without waiting for the next cron interval."
        confirmLabel="Force Dispatch Now"
        variant="info"
        loading={forceBeatDispatchMutation.isPending}
        onConfirm={handleConfirmForceDispatch}
        onCancel={() => setConfirmForceDispatchOpen(false)}
      />

      {/* ── 12. Confirmation Dialog: Reap Stale Scans ───────────────────────── */}
      <ConfirmDialog
        open={confirmReapStaleOpen}
        title="Run Stale Scan Reaper Maintenance?"
        badgeLabel="SYSTEM MAINTENANCE"
        message="Trigger asynchronous reap_stale_scans job across all organizations?"
        detail="This task identifies scans stuck in RUNNING state beyond timeout thresholds and transitions them to TIMEOUT/FAILED, freeing worker slots."
        confirmLabel="Run Stale Reaper"
        variant="info"
        loading={reapStaleMutation.isPending}
        onConfirm={handleConfirmReapStale}
        onCancel={() => setConfirmReapStaleOpen(false)}
      />

      {/* ── 13. Confirmation Dialog: Resume Emergency Dispatch ──────────────── */}
      <ConfirmDialog
        open={confirmEmergencyResumeOpen}
        title="Resume Cluster-Wide Scheduler Dispatch?"
        badgeLabel="EMERGENCY CONTROLS"
        message="Are you sure you want to lift the emergency dispatch pause and resume automated scans?"
        detail="Celery Beat will immediately resume fan-out dispatching for all due schedules according to their normal recurrence and jitter distribution."
        confirmLabel="Resume Dispatch Now"
        variant="info"
        loading={emergencyPauseMutation.isPending}
        onConfirm={handleResumeDispatch}
        onCancel={() => setConfirmEmergencyResumeOpen(false)}
      />
    </div>
  );
}
