'use client';

import React from 'react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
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
      <ConfirmDialog
        open={toggleDialog.open}
        title={toggleDialog.scan?.is_active ? 'Pause Schedule?' : 'Resume Scheduled Scan?'}
        badgeLabel={toggleDialog.scan?.is_active ? 'PAUSE SCHEDULE' : 'RESUME SCHEDULE'}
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
        loading={isTogglePending}
        onConfirm={onConfirmToggle}
        onCancel={onCloseToggleDialog}
      />

      {/* 2. Manual On-Demand Execution */}
      <ConfirmDialog
        open={runNowDialog.open}
        title="Trigger On-Demand Execution?"
        badgeLabel="MANUAL EXECUTION"
        message={`Are you sure you want to trigger an immediate execution of schedule "${runNowDialog.scan?.label || runNowDialog.scan?.target || runNowDialog.scan?.id}"?`}
        detail="This will enqueue a scan immediately without altering the recurring cron schedule cadence."
        confirmLabel="Trigger Scan Now"
        variant="info"
        loading={isRunNowPending}
        onConfirm={onConfirmRunNow}
        onCancel={onCloseRunNowDialog}
      />

      {/* 3. Delete Schedule */}
      <ConfirmDialog
        open={deleteDialog.open}
        title="Permanently Delete Scheduled Scan?"
        badgeLabel="DELETE SCHEDULE"
        message={`Are you sure you want to permanently delete schedule "${deleteDialog.scan?.label || deleteDialog.scan?.target || deleteDialog.scan?.id}"?`}
        detail="This schedule will be permanently removed from the system. Past completed scan results will be retained in history."
        confirmLabel="Delete Permanently"
        variant="danger"
        loading={isDeletePending}
        onConfirm={onConfirmDelete}
        onCancel={onCloseDeleteDialog}
      />

      {/* 4. Maintenance: Fast Forward Overdue */}
      <ConfirmDialog
        open={confirmFastForwardOpen}
        title="Synchronize Overdue Schedules?"
        badgeLabel="ANTI-DRIFT FAST-FORWARD"
        message="Advance overdue schedule pointers forward to their next legitimate cron recurrence?"
        detail="Prevents massive historical catchup runs from overwhelming scanner workers after system downtime."
        confirmLabel="Synchronize Fleet"
        variant="warning"
        loading={isFastForwardPending}
        onConfirm={onConfirmFastForward}
        onCancel={onCloseConfirmFastForward}
      />

      {/* 5. Maintenance: Clear Stale Locks */}
      <ConfirmDialog
        open={confirmClearLocksOpen}
        title="Flush Stale Redis Schedule Locks?"
        badgeLabel="REDIS MAINTENANCE"
        message="Are you sure you want to clear orphaned schedule locks from Redis DB 1?"
        detail="Only run this if scheduler processes crashed and left dead locks blocking scans."
        confirmLabel="Clear All Locks"
        variant="warning"
        loading={isClearLocksPending}
        onConfirm={onConfirmClearLocks}
        onCancel={onCloseConfirmClearLocks}
      />

      {/* 6. Maintenance: Force Immediate Dispatch */}
      <ConfirmDialog
        open={confirmForceDispatchOpen}
        title="Force Immediate Beat Dispatch Cycle?"
        badgeLabel="FORCE DISPATCH"
        message="Trigger an out-of-band execution of Celery Beat check_due_scans right now?"
        detail="All currently due recurring schedules will be enqueued immediately without waiting for the 60s cron loop."
        confirmLabel="Force Dispatch Now"
        variant="info"
        loading={isForceDispatchPending}
        onConfirm={onConfirmForceDispatch}
        onCancel={onCloseConfirmForceDispatch}
      />

      {/* 7. Maintenance: Run Stale Scan Reaper */}
      <ConfirmDialog
        open={confirmReapStaleOpen}
        title="Trigger Background Stale Scan Reaper?"
        badgeLabel="CAPACITY RECOVERY"
        message="Enqueue reap_stale_scans maintenance worker cycle to detect hanging tasks?"
        detail="Scans stuck running for longer than 30 minutes will be failed and worker slots released."
        confirmLabel="Run Reaper"
        variant="info"
        loading={isReapStalePending}
        onConfirm={onConfirmReapStale}
        onCancel={onCloseConfirmReapStale}
      />

      {/* 8. Emergency Resume Dispatch Banner Confirmation */}
      <ConfirmDialog
        open={confirmEmergencyResumeOpen}
        title="Resume Cluster-Wide Scheduled Scan Dispatch?"
        badgeLabel="RESUME CLUSTER DISPATCH"
        message="Are you sure you want to lift the emergency pause and resume scheduled scan dispatches across the entire cluster?"
        detail="Celery Beat will immediately begin computing next execution cycles and firing due scans for all active organizations."
        confirmLabel="Resume Cluster Dispatch"
        variant="info"
        onConfirm={onConfirmEmergencyResume}
        onCancel={onCloseConfirmEmergencyResume}
      />
    </>
  );
}
