// Path: src/app/admin/scheduled-scans/page.tsx
// Authoritative Pentoolkit V2 Scheduled Scan Fleet Oversight & Emergency Control (FE-V2-ADMIN-PARITY-1)

'use client';

import React, { useState, useEffect } from 'react';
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
import { PlatformScheduledScanItem } from '@/features/platform-admin/types';
import { useAdminLiveScheduler } from '@/features/platform-admin/hooks/use-admin-live-stream';
import { useToast } from '@/contexts/toast-context';

import { ScheduledScansHeader } from './_components/ScheduledScansHeader';
import { ScheduledScansEmergencyBanner } from './_components/ScheduledScansEmergencyBanner';
import { ScheduledScansKpiStrip } from './_components/ScheduledScansKpiStrip';
import { ScheduledScansConsecutiveFailuresBanner } from './_components/ScheduledScansConsecutiveFailuresBanner';
import { ScheduledScansSlaSection } from './_components/ScheduledScansSlaSection';
import { ScheduledScansCapacityHeatmap } from './_components/ScheduledScansCapacityHeatmap';
import { ScheduledScansFilterBar } from './_components/ScheduledScansFilterBar';
import { ScheduledScansTable } from './_components/ScheduledScansTable';
import { ScheduledScanDetailDrawer } from './_components/ScheduledScanDetailDrawer';
import { ScheduledScansMaintenanceModal } from './_components/ScheduledScansMaintenanceModal';
import { ScheduledScansRuntimeModal } from './_components/ScheduledScansRuntimeModal';
import { ScheduledScansConfirmDialogs } from './_components/ScheduledScansConfirmDialogs';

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
    { refetchInterval: autoRefresh ? (isWsLive ? false : 15_000) : false }
  );

  // 2. Query fleet statistics & telemetry
  const {
    data: fleetStats,
    refetch: refetchStats,
    isFetching: isStatsFetching,
  } = usePlatformScheduledScansStats({
    refetchInterval: autoRefresh ? (isWsLive ? false : 15_000) : false,
  });

  // 3. Query system health
  const {
    data: health,
    refetch: refetchHealth,
    isFetching: isHealthFetching,
  } = usePlatformHealth({
    refetchInterval: autoRefresh ? (isWsLive ? false : 15_000) : false,
  });

  // 3b. Query scheduler SLA, 24h capacity timeline, and failure analytics
  const {
    data: analyticsData,
    refetch: refetchAnalytics,
    isFetching: isAnalyticsFetching,
  } = usePlatformSchedulerAnalytics({
    refetchInterval: autoRefresh ? (isWsLive ? false : 30_000) : false,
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
  const isLoading = isScansLoading || isConfigLoading;

  const handleRefreshAll = () => {
    refetchScans();
    refetchStats();
    refetchHealth();
    refetchAnalytics();
    refetchConfig();
    showSuccess('Refreshed', 'Telemetry and fleet state synchronized.');
  };

  const handleSaveRuntimeConfig = () => {
    updateConfigMutation.mutate(
      {
        jitter_enabled: formJitterEnabled,
        jitter_max_seconds: formJitterMaxSeconds,
        jitter_overdue_threshold_seconds: formJitterOverdueThreshold,
        fair_share_enabled: formFairShareEnabled,
        tier_concurrency_free: formTierFree,
        tier_concurrency_pro: formTierPro,
        tier_concurrency_enterprise: formTierEnterprise,
        dispatch_batch_size: formBatchSize,
        emergency_dispatch_paused: formEmergencyPaused,
        pause_reason: formEmergencyPaused ? formPauseReason : '',
      },
      {
        onSuccess: () => {
          showSuccess('Configuration Applied', 'Scheduler dynamic tuning persisted across all clusters.');
          setRuntimeModalOpen(false);
          refetchConfig();
          refetchStats();
        },
        onError: (err: unknown) => {
          showError('Update Failed', getErrorMessage(err, 'Failed to update runtime configuration'));
        },
      }
    );
  };

  const handleResetRuntimeConfig = () => {
    resetConfigMutation.mutate(undefined, {
      onSuccess: () => {
        showSuccess('Configuration Reset', 'Scheduler dynamic tuning reset to system factory defaults.');
        refetchConfig();
      },
      onError: (err: unknown) => {
        showError('Reset Failed', getErrorMessage(err, 'Failed to reset configuration to defaults'));
      },
    });
  };

  const handleConfirmEmergencyResume = async () => {
    try {
      await emergencyPauseMutation.mutateAsync({
        paused: false,
        reason: 'Emergency dispatch pause lifted by administrator via header alert',
      });
      showSuccess('Dispatch Resumed', 'Cluster-wide scheduler dispatch has been resumed.');
      setConfirmEmergencyResumeOpen(false);
      refetchConfig();
      refetchStats();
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
      <ScheduledScansHeader
        overdueSchedules={overdueSchedules}
        pausedSchedules={pausedSchedules}
        environment={health?.application?.environment ?? 'Production'}
        workerStatus={workerStatus}
        schedulerDepth={schedulerDepth}
        updatedString={updatedString}
        beatStatus={beatStatus}
        beatSecondsAgo={beatSecondsAgo}
        runtimeConfig={runtimeConfig}
        isWsLive={isWsLive}
        lastTickAt={lastTickAt}
        autoRefresh={autoRefresh}
        setAutoRefresh={setAutoRefresh}
        isFetching={isFetching}
        isLoading={isLoading}
        onOpenMaintenanceModal={() => setMaintenanceModalOpen(true)}
        onOpenRuntimeModal={() => setRuntimeModalOpen(true)}
        onRefreshAll={handleRefreshAll}
      />

      {/* ── 1B. Global Emergency Pause Alert Banner ── */}
      <ScheduledScansEmergencyBanner
        emergencyPaused={runtimeConfig?.emergency_dispatch_paused}
        pauseReason={runtimeConfig?.pause_reason}
        onConfigure={() => setRuntimeModalOpen(true)}
        onResume={() => setConfirmEmergencyResumeOpen(true)}
      />

      {/* ── 2. Telemetry KPI Strip (5 System-Health Style Cards) ─────────── */}
      <ScheduledScansKpiStrip
        totalSchedules={totalSchedules}
        bulkSchedules={bulkSchedules}
        activeSchedules={activeSchedules}
        overdueSchedules={overdueSchedules}
        upcomingNextHour={upcomingNextHour}
        upcomingNext24h={upcomingNext24h}
        pausedSchedules={pausedSchedules}
      />

      {/* ── 2B. Consecutive Failure Alert Banner (High-Priority Alert) ── */}
      <ScheduledScansConsecutiveFailuresBanner
        failures={analyticsData?.consecutive_failures}
        items={items}
        onInspect={(scan) => {
          setSelectedScan(scan);
          setDrawerTab('history');
        }}
      />

      {/* ── 2C. SLA & Dispatch Drift Telemetry Strip ── */}
      <ScheduledScansSlaSection sla={analyticsData?.sla} />

      {/* ── 2D. 24-Hour Fleet Capacity Heatmap & Hourly Density ── */}
      <ScheduledScansCapacityHeatmap timeline={analyticsData?.timeline_24h} />

      {/* ── 3. Filter, Search, and Fleet Table ───────────────────────────── */}
      <section aria-labelledby="fleet-table-title" className="space-y-4">
        <ScheduledScansFilterBar
          activeFilter={activeFilter}
          setActiveFilter={(filter) => {
            setActiveFilter(filter);
            setPage(0);
          }}
          search={search}
          setSearch={(val) => {
            setSearch(val);
            setPage(0);
          }}
        />

        <ScheduledScansTable
          isLoading={isLoading}
          isScansError={isScansError}
          scansError={scansError}
          items={items}
          total={total}
          page={page}
          limit={limit}
          copiedId={copiedId}
          onCopy={handleCopy}
          onRetry={refetchScans}
          onSelectScan={(scan) => {
            setSelectedScan(scan);
            setDrawerTab('config');
          }}
          onRunNow={(scan) => setRunNowDialog({ open: true, scan })}
          onToggleStatus={(scan) => setToggleDialog({ open: true, scan })}
          onDelete={(scan) => setDeleteDialog({ open: true, scan })}
          onPageChange={setPage}
          isUpdatingStatus={updateStatusMutation.isPending}
          getErrorMessage={getErrorMessage}
        />
      </section>

      {/* ── 4. Slide-Over Detail & History Drawer ─────────────────────────── */}
      <ScheduledScanDetailDrawer
        selectedScan={selectedScan}
        drawerTab={drawerTab}
        setDrawerTab={setDrawerTab}
        onClose={() => setSelectedScan(null)}
        onCopy={handleCopy}
        historyData={historyData}
        isHistoryLoading={isHistoryLoading}
        onRunNow={(scan) => setRunNowDialog({ open: true, scan })}
        onToggleStatus={(scan) => setToggleDialog({ open: true, scan })}
        onDelete={(scan) => setDeleteDialog({ open: true, scan })}
      />

      {/* ── 5. Confirmation Dialogs (Pause/Resume, Run Now, Delete, Maintenance) ── */}
      <ScheduledScansConfirmDialogs
        toggleDialog={toggleDialog}
        onCloseToggleDialog={() => setToggleDialog({ open: false })}
        onConfirmToggle={handleConfirmToggle}
        isTogglePending={updateStatusMutation.isPending}

        runNowDialog={runNowDialog}
        onCloseRunNowDialog={() => setRunNowDialog({ open: false })}
        onConfirmRunNow={handleConfirmRunNow}
        isRunNowPending={runNowMutation.isPending}

        deleteDialog={deleteDialog}
        onCloseDeleteDialog={() => setDeleteDialog({ open: false })}
        onConfirmDelete={handleConfirmDelete}
        isDeletePending={deleteMutation.isPending}

        confirmFastForwardOpen={confirmFastForwardOpen}
        onCloseConfirmFastForward={() => setConfirmFastForwardOpen(false)}
        onConfirmFastForward={handleConfirmFastForward}
        isFastForwardPending={fastForwardMutation.isPending}

        confirmClearLocksOpen={confirmClearLocksOpen}
        onCloseConfirmClearLocks={() => setConfirmClearLocksOpen(false)}
        onConfirmClearLocks={handleConfirmClearLocks}
        isClearLocksPending={clearLocksMutation.isPending}

        confirmForceDispatchOpen={confirmForceDispatchOpen}
        onCloseConfirmForceDispatch={() => setConfirmForceDispatchOpen(false)}
        onConfirmForceDispatch={handleConfirmForceDispatch}
        isForceDispatchPending={forceBeatDispatchMutation.isPending}

        confirmReapStaleOpen={confirmReapStaleOpen}
        onCloseConfirmReapStale={() => setConfirmReapStaleOpen(false)}
        onConfirmReapStale={handleConfirmReapStale}
        isReapStalePending={reapStaleMutation.isPending}

        confirmEmergencyResumeOpen={confirmEmergencyResumeOpen}
        onCloseConfirmEmergencyResume={() => setConfirmEmergencyResumeOpen(false)}
        onConfirmEmergencyResume={handleConfirmEmergencyResume}
      />

      {/* ── 6. Fleet Maintenance & Reset Controls Modal ────────────────────── */}
      <ScheduledScansMaintenanceModal
        open={maintenanceModalOpen}
        onClose={() => setMaintenanceModalOpen(false)}
        beatStatus={beatStatus}
        beatSecondsAgo={beatSecondsAgo}
        lastTickDurationMs={beatHealth?.last_tick_duration_ms ?? 0}
        rawQueues={rawQueues}
        overdueSchedules={overdueSchedules}
        activeSchedules={activeSchedules}
        pausedSchedules={pausedSchedules}
        bulkSchedules={bulkSchedules}
        workerStatus={workerStatus}
        onConfirmFastForward={() => setConfirmFastForwardOpen(true)}
        onConfirmClearLocks={() => setConfirmClearLocksOpen(true)}
        onConfirmForceDispatch={() => setConfirmForceDispatchOpen(true)}
        onConfirmReapStale={() => setConfirmReapStaleOpen(true)}
      />

      {/* ── 7. Dynamic Scalability Controls Modal ──────────────────────────── */}
      <ScheduledScansRuntimeModal
        open={runtimeModalOpen}
        onClose={() => setRuntimeModalOpen(false)}
        formEmergencyPaused={formEmergencyPaused}
        setFormEmergencyPaused={setFormEmergencyPaused}
        formPauseReason={formPauseReason}
        setFormPauseReason={setFormPauseReason}
        formJitterEnabled={formJitterEnabled}
        setFormJitterEnabled={setFormJitterEnabled}
        formJitterMaxSeconds={formJitterMaxSeconds}
        setFormJitterMaxSeconds={setFormJitterMaxSeconds}
        formJitterOverdueThreshold={formJitterOverdueThreshold}
        setFormJitterOverdueThreshold={setFormJitterOverdueThreshold}
        formFairShareEnabled={formFairShareEnabled}
        setFormFairShareEnabled={setFormFairShareEnabled}
        formTierFree={formTierFree}
        setFormTierFree={setFormTierFree}
        formTierPro={formTierPro}
        setFormTierPro={setFormTierPro}
        formTierEnterprise={formTierEnterprise}
        setFormTierEnterprise={setFormTierEnterprise}
        formBatchSize={formBatchSize}
        setFormBatchSize={setFormBatchSize}
        onReset={handleResetRuntimeConfig}
        onSave={handleSaveRuntimeConfig}
        isResetting={resetConfigMutation.isPending}
        isSaving={updateConfigMutation.isPending}
      />
    </div>
  );
}
