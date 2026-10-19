'use client';

import React from 'react';
import { Pause, Play, Zap, Trash2, Cpu, Lock, ArrowDown, AlertTriangle, RefreshCw } from 'lucide-react';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import { PlatformScheduledScanItem } from '@/features/platform-admin/types';

export interface ScheduledScansConfirmDialogsProps {
  // Toggle Status Dialog
  toggleDialog: { open: boolean; scan?: PlatformScheduledScanItem };
  onCloseToggleDialog: () => void;
  onConfirmToggle: () => void;
  isTogglePending: boolean;

  // Run Now Dialog
  runNowDialog: { open: boolean; scan?: PlatformScheduledScanItem };
  onCloseRunNowDialog: () => void;
  onConfirmRunNow: () => void;
  isRunNowPending: boolean;

  // Delete Dialog
  deleteDialog: { open: boolean; scan?: PlatformScheduledScanItem };
  onCloseDeleteDialog: () => void;
  onConfirmDelete: () => void;
  isDeletePending: boolean;

  // Maintenance Dialogs
  confirmFastForwardOpen: boolean;
  onCloseConfirmFastForward: () => void;
  onConfirmFastForward: () => void;
  isFastForwardPending: boolean;

  confirmClearLocksOpen: boolean;
  onCloseConfirmClearLocks: () => void;
  onConfirmClearLocks: () => void;
  isClearLocksPending: boolean;

  confirmForceDispatchOpen: boolean;
  onCloseConfirmForceDispatch: () => void;
  onConfirmForceDispatch: () => void;
  isForceDispatchPending: boolean;

  confirmReapStaleOpen: boolean;
  onCloseConfirmReapStale: () => void;
  onConfirmReapStale: () => void;
  isReapStalePending: boolean;

  // Emergency Resume Dialog
  confirmEmergencyResumeOpen: boolean;
  onCloseConfirmEmergencyResume: () => void;
  onConfirmEmergencyResume: () => void;
}

export function ScheduledScansConfirmDialogs({
  toggleDialog,
  onCloseToggleDialog,
  onConfirmToggle,
  isTogglePending,

  runNowDialog,
  onCloseRunNowDialog,
  onConfirmRunNow,
  isRunNowPending,

  deleteDialog,
  onCloseDeleteDialog,
  onConfirmDelete,
  isDeletePending,

  confirmFastForwardOpen,
  onCloseConfirmFastForward,
  onConfirmFastForward,
  isFastForwardPending,

  confirmClearLocksOpen,
  onCloseConfirmClearLocks,
  onConfirmClearLocks,
  isClearLocksPending,

  confirmForceDispatchOpen,
  onCloseConfirmForceDispatch,
  onConfirmForceDispatch,
  isForceDispatchPending,

  confirmReapStaleOpen,
  onCloseConfirmReapStale,
  onConfirmReapStale,
  isReapStalePending,

  confirmEmergencyResumeOpen,
  onCloseConfirmEmergencyResume,
  onConfirmEmergencyResume,
}: ScheduledScansConfirmDialogsProps) {
  return (
    <>
      {/* 1. Emergency Pause / Resume Single Schedule */}
      <ActionConfirmModal
        open={toggleDialog.open}
        icon={toggleDialog.scan?.is_active ? <Pause size={20} strokeWidth={1.5} /> : <Play size={20} strokeWidth={1.5} />}
        title={toggleDialog.scan?.is_active ? 'Pause Schedule?' : 'Resume Scheduled Scan?'}
        description={
          toggleDialog.scan?.is_active
            ? `Pause automated executions for schedule "${toggleDialog.scan?.label || toggleDialog.scan?.id}". No new runs will be dispatched.`
            : `Resume automated executions for schedule "${toggleDialog.scan?.label || toggleDialog.scan?.id}". Celery Beat will compute and fire due scans.`
        }
        consequences={
          toggleDialog.scan?.is_active
            ? [
                { icon: 'lose' as const, text: 'All future automated executions will be paused' },
                { icon: 'lose' as const, text: 'Celery Beat will not schedule new runs' },
                { icon: 'neutral' as const, text: 'Running scans will be allowed to complete' },
                { icon: 'neutral' as const, text: 'Schedule can be resumed at any time' },
              ]
            : [
                { icon: 'gain' as const, text: 'Automated executions will resume' },
                { icon: 'gain' as const, text: 'Celery Beat will compute and dispatch due scans' },
                { icon: 'neutral' as const, text: 'Anti-drift fast-forward prevents duplicate runs' },
                { icon: 'neutral' as const, text: 'Schedule can be paused anytime' },
              ]
        }
        confirmLabel={toggleDialog.scan?.is_active ? 'Confirm Pause' : 'Confirm Resume'}
        cancelLabel="Cancel"
        loading={isTogglePending}
        onConfirm={onConfirmToggle}
        onCancel={onCloseToggleDialog}
        onOpenChange={(open) => !open && onCloseToggleDialog()}
      />

      {/* 2. Manual On-Demand Execution */}
      <ActionConfirmModal
        open={runNowDialog.open}
        icon={<Zap size={20} strokeWidth={1.5} />}
        title="Trigger On-Demand Execution?"
        description={`Trigger an immediate execution of schedule "${runNowDialog.scan?.label || runNowDialog.scan?.target || runNowDialog.scan?.id}" right now without altering the recurring schedule.`}
        consequences={[
          { icon: 'gain' as const, text: 'Scan will be enqueued and executed immediately' },
          { icon: 'neutral' as const, text: 'Recurring cron schedule cadence remains unchanged' },
          { icon: 'neutral' as const, text: 'Does not affect next scheduled execution time' },
        ]}
        confirmLabel="Trigger Scan Now"
        cancelLabel="Cancel"
        loading={isRunNowPending}
        onConfirm={onConfirmRunNow}
        onCancel={onCloseRunNowDialog}
        onOpenChange={(open) => !open && onCloseRunNowDialog()}
      />

      {/* 3. Delete Schedule */}
      <ActionConfirmModal
        open={deleteDialog.open}
        icon={<Trash2 size={20} strokeWidth={1.5} />}
        title="Permanently Delete Scheduled Scan?"
        description={`Delete schedule "${deleteDialog.scan?.label || deleteDialog.scan?.target || deleteDialog.scan?.id}" and remove it from the system permanently.`}
        consequences={[
          { icon: 'lose' as const, text: 'Schedule will be permanently removed from the system' },
          { icon: 'lose' as const, text: 'No future scans will be executed' },
          { icon: 'neutral' as const, text: 'Past completed scan results will be retained in history' },
        ]}
        confirmLabel="Delete Permanently"
        cancelLabel="Cancel"
        loading={isDeletePending}
        onConfirm={onConfirmDelete}
        onCancel={onCloseDeleteDialog}
        onOpenChange={(open) => !open && onCloseDeleteDialog()}
      />

      {/* 4. Maintenance: Fast Forward Overdue */}
      <ActionConfirmModal
        open={confirmFastForwardOpen}
        icon={<ArrowDown size={20} strokeWidth={1.5} />}
        title="Synchronize Overdue Schedules?"
        description="Advance overdue schedule pointers forward to their next legitimate cron recurrence to prevent historical catchup runs from overwhelming workers."
        consequences={[
          { icon: 'gain' as const, text: 'Overdue schedules will be fast-forwarded' },
          { icon: 'neutral' as const, text: 'Prevents massive catchup storms after downtime' },
          { icon: 'neutral' as const, text: 'Schedules resume on next normal cron cycle' },
        ]}
        confirmLabel="Synchronize Fleet"
        cancelLabel="Cancel"
        loading={isFastForwardPending}
        onConfirm={onConfirmFastForward}
        onCancel={onCloseConfirmFastForward}
        onOpenChange={(open) => !open && onCloseConfirmFastForward()}
      />

      {/* 5. Maintenance: Clear Stale Locks */}
      <ActionConfirmModal
        open={confirmClearLocksOpen}
        icon={<Lock size={20} strokeWidth={1.5} />}
        title="Flush Stale Redis Schedule Locks?"
        description="Clear orphaned schedule locks from Redis DB 1. Only run this if scheduler processes crashed and left dead locks blocking new scans."
        consequences={[
          { icon: 'lose' as const, text: 'Orphaned locks will be removed from Redis' },
          { icon: 'neutral' as const, text: 'Only necessary if scheduler processes crashed' },
          { icon: 'neutral' as const, text: 'Allows blocked schedules to resume operations' },
        ]}
        confirmLabel="Clear All Locks"
        cancelLabel="Cancel"
        loading={isClearLocksPending}
        onConfirm={onConfirmClearLocks}
        onCancel={onCloseConfirmClearLocks}
        onOpenChange={(open) => !open && onCloseConfirmClearLocks()}
      />

      {/* 6. Maintenance: Force Immediate Dispatch */}
      <ActionConfirmModal
        open={confirmForceDispatchOpen}
        icon={<Cpu size={20} strokeWidth={1.5} />}
        title="Force Immediate Beat Dispatch Cycle?"
        description="Trigger an out-of-band execution of Celery Beat check_due_scans to immediately process all currently due schedules without waiting for the 60-second cron loop."
        consequences={[
          { icon: 'gain' as const, text: 'All currently due schedules will be enqueued immediately' },
          { icon: 'neutral' as const, text: 'Does not wait for normal 60s cron loop' },
          { icon: 'neutral' as const, text: 'Useful for manual scheduler synchronization' },
        ]}
        confirmLabel="Force Dispatch Now"
        cancelLabel="Cancel"
        loading={isForceDispatchPending}
        onConfirm={onConfirmForceDispatch}
        onCancel={onCloseConfirmForceDispatch}
        onOpenChange={(open) => !open && onCloseConfirmForceDispatch()}
      />

      {/* 7. Maintenance: Run Stale Scan Reaper */}
      <ActionConfirmModal
        open={confirmReapStaleOpen}
        icon={<AlertTriangle size={20} strokeWidth={1.5} />}
        title="Trigger Background Stale Scan Reaper?"
        description="Run the reap_stale_scans maintenance worker cycle to detect and handle hanging tasks that are stuck in running state."
        consequences={[
          { icon: 'lose' as const, text: 'Scans stuck running for >30 minutes will be failed' },
          { icon: 'gain' as const, text: 'Worker slots will be released and become available' },
          { icon: 'neutral' as const, text: 'Improves system capacity and prevents worker exhaustion' },
        ]}
        confirmLabel="Run Reaper"
        cancelLabel="Cancel"
        loading={isReapStalePending}
        onConfirm={onConfirmReapStale}
        onCancel={onCloseConfirmReapStale}
        onOpenChange={(open) => !open && onCloseConfirmReapStale()}
      />

      {/* 8. Emergency Resume Dispatch Banner Confirmation */}
      <ActionConfirmModal
        open={confirmEmergencyResumeOpen}
        icon={<RefreshCw size={20} strokeWidth={1.5} />}
        title="Resume Cluster-Wide Scheduled Scan Dispatch?"
        description="Lift the emergency pause and resume scheduled scan dispatches across the entire cluster. Celery Beat will immediately begin computing next execution cycles and firing due scans."
        consequences={[
          { icon: 'gain' as const, text: 'Emergency pause will be lifted cluster-wide' },
          { icon: 'gain' as const, text: 'Celery Beat will compute and dispatch due scans' },
          { icon: 'neutral' as const, text: 'All active organizations will resume normal execution' },
        ]}
        confirmLabel="Resume Cluster Dispatch"
        cancelLabel="Cancel"
        onConfirm={onConfirmEmergencyResume}
        onCancel={onCloseConfirmEmergencyResume}
        onOpenChange={(open) => !open && onCloseConfirmEmergencyResume()}
      />
    </>
  );
}
