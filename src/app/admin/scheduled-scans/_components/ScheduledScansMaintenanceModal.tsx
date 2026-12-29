import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Wrench,
  X,
  SlidersHorizontal,
  CalendarClock,
  RefreshCw,
  Zap,
  Play,
  Activity,
} from 'lucide-react';
import { StatusBadge } from '@/components/ui/status/StatusBadge';

export interface ScheduledScansMaintenanceModalProps {
  open: boolean;
  onClose: () => void;
  beatStatus: string;
  beatSecondsAgo?: number | null;
  lastTickDurationMs?: number;
  rawQueues?: {
    scheduler?: number;
    scans_bulk?: number;
    scans_slow?: number;
  };
  overdueSchedules: number;
  activeSchedules: number;
  pausedSchedules: number;
  bulkSchedules: number;
  workerStatus: string;
  onConfirmFastForward: () => void;
  onConfirmClearLocks: () => void;
  onConfirmForceDispatch: () => void;
  onConfirmReapStale: () => void;
}

export function ScheduledScansMaintenanceModal({
  open,
  onClose,
  beatStatus,
  beatSecondsAgo,
  lastTickDurationMs = 0,
  rawQueues,
  overdueSchedules,
  activeSchedules,
  pausedSchedules,
  bulkSchedules,
  workerStatus,
  onConfirmFastForward,
  onConfirmClearLocks,
  onConfirmForceDispatch,
  onConfirmReapStale,
}: ScheduledScansMaintenanceModalProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Fleet Controls & Scheduler Diagnostics"
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 backdrop-blur-md animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-3xl rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl overflow-hidden flex flex-col max-h-[min(88vh,780px)] animate-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="p-6 border-b border-[var(--border-default)] flex items-center justify-between bg-[var(--bg-elevated)]/50">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-700 flex items-center justify-center shadow-xs">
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
            onClick={onClose}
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
                <StatusBadge status={beatStatus === 'HEALTHY' ? 'healthy' : beatStatus === 'DEGRADED' ? 'warning' : 'critical'} />
              </span>
              <div className="pt-1">
                <span className="text-xl font-black text-[var(--text-primary)] block">
                  {beatStatus === 'HEALTHY' ? 'Online' : beatStatus === 'DEGRADED' ? 'Degraded' : 'Offline'}
                </span>
                <span className="text-[11px] font-mono text-[var(--text-muted)] block mt-0.5">
                  Last tick: {beatSecondsAgo !== null && beatSecondsAgo !== undefined ? `${beatSecondsAgo}s ago` : 'None'}
                </span>
                <span className="text-[11px] font-mono text-[var(--text-muted)] block">
                  Tick duration: {lastTickDurationMs}ms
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
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${overdueSchedules > 0 ? 'bg-amber-50 text-amber-800 border border-amber-300' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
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
                    <CalendarClock size={16} className="text-amber-600" />
                    <span className="text-sm font-bold text-[var(--text-primary)]">Fast-Forward Overdue Schedules</span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                    Recalculates <code className="text-amber-700">next_run_at</code> to strictly future occurrences for all lagging schedules. Prevents multi-hour catchup loops and task flood after scheduler restarts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onConfirmFastForward}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 transition-all cursor-pointer"
                >
                  <RefreshCw size={13} />
                  <span>Synchronize Schedules ({overdueSchedules})</span>
                </button>
              </div>

              {/* Action 2: Clear Redis Stale Locks */}
              <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-sky-500/30 transition-all flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Zap size={16} className="text-sky-600" />
                    <span className="text-sm font-bold text-[var(--text-primary)]">Flush Stale Redis Locks</span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                    Clears orphaned <code className="text-sky-700">sched_lock:*</code> keys from Redis DB 1. Use when worker or beat containers crashed while holding schedule locks, unblocking frozen dispatches.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onConfirmClearLocks}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 transition-all cursor-pointer"
                >
                  <Zap size={13} />
                  <span>Clear Stale Locks</span>
                </button>
              </div>

              {/* Action 3: Force Immediate Beat Dispatch */}
              <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-emerald-500/30 transition-all flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Play size={16} className="text-emerald-600" />
                    <span className="text-sm font-bold text-[var(--text-primary)]">Force Beat Dispatch Cycle</span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                    Triggers an immediate out-of-band execution of <code className="text-emerald-700">check_due_scans</code> via Celery. Instantly scans and fires all due schedules without waiting for the 60s cron interval.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onConfirmForceDispatch}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 transition-all cursor-pointer"
                >
                  <Play size={13} />
                  <span>Dispatch Due Now</span>
                </button>
              </div>

              {/* Action 4: Run Stale Scan Reaper */}
              <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-violet-500/30 transition-all flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Activity size={16} className="text-violet-600" />
                    <span className="text-sm font-bold text-[var(--text-primary)]">Trigger Stale Scan Reaper</span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                    Enqueues <code className="text-violet-700">reap_stale_scans</code> to detect and fail hanging non-bulk tasks older than 30 minutes. Frees scanner worker pool capacity across all clusters.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onConfirmReapStale}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-lg border border-violet-300 bg-violet-50 hover:bg-violet-100 text-violet-900 transition-all cursor-pointer"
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
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
