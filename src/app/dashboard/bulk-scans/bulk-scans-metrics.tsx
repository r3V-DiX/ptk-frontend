'use client';
// src/app/dashboard/bulk-scans/bulk-scans-metrics.tsx
// Authoritative Pentoolkit V2 Bulk Scans Telemetry Cards

import React from 'react';
import {
  Layers3,
  CheckCircle2,
  Activity,
  Clock,
  AlertOctagon,
  XCircle,
} from 'lucide-react';

interface BulkScansMetricsProps {
  total: number;
  completed: number;
  running: number;
  queued: number;
  failed: number;
  cancelled?: number;
}

export function BulkScansMetrics({
  total,
  completed,
  running,
  queued,
  failed,
  cancelled = 0,
}: BulkScansMetricsProps) {
  const successPct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const failurePct = total > 0 ? Math.round((failed / total) * 100) : 0;
  const cancelledPct = total > 0 ? Math.round((cancelled / total) * 100) : 0;

  return (
    <section aria-labelledby="bulk-overview-title" className="space-y-2.5">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="bulk-overview-title"
          className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-1.5 rounded-full bg-indigo-500" />
          Batch Execution Telemetry &amp; Fleet Overview
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
          Live Operational Status
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Card 1: Total Batches */}
        <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-col justify-between hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-7 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <Layers3 size={14} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">Total Batches</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] shrink-0">
              100%
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-[var(--text-primary)] tabular-nums">
              {total}
            </div>
            <span className="text-[11px] font-mono text-[var(--text-secondary)] font-medium">
              {total} total
            </span>
          </div>

          <div className="h-1 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
            <div className="h-full bg-indigo-500 rounded-full w-full" />
          </div>
        </div>

        {/* Card 2: Completed */}
        <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-col justify-between hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-7 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
                <CheckCircle2 size={14} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">Completed</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] shrink-0">
              {successPct}%
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-[var(--text-primary)] tabular-nums">
              {completed}
            </div>
            <span className="text-[11px] font-mono text-[var(--text-secondary)] font-medium">
              {completed} done
            </span>
          </div>

          <div className="h-1 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${successPct}%` }}
            />
          </div>
        </div>

        {/* Card 3: In Progress */}
        <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-col justify-between hover:border-amber-500/40 transition-all">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-7 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0">
                <Activity size={14} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">In Progress</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] shrink-0">
              {running > 0 ? 'ACTIVE' : 'IDLE'}
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-[var(--text-primary)] tabular-nums">
              {running}
            </div>
            <span className="text-[11px] font-mono text-[var(--text-secondary)] font-medium">
              {running > 0 ? `${running} running` : '0 workers'}
            </span>
          </div>

          <div className="h-1 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${running > 0 ? 'bg-amber-500 w-full animate-pulse' : 'bg-transparent w-0'}`}
            />
          </div>
        </div>

        {/* Card 4: Queued */}
        <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-col justify-between hover:border-sky-500/40 transition-all">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-7 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20 flex items-center justify-center shrink-0">
                <Clock size={14} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">Queued</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] shrink-0">
              {queued > 0 ? `${queued} PENDING` : '0 PENDING'}
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-[var(--text-primary)] tabular-nums">
              {queued}
            </div>
            <span className="text-[11px] font-mono text-[var(--text-secondary)] font-medium">
              {queued} in queue
            </span>
          </div>

          <div className="h-1 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
            <div
              className={`h-full bg-sky-500 rounded-full transition-all duration-500 ${queued > 0 ? 'w-full' : 'w-0'}`}
            />
          </div>
        </div>

        {/* Card 5: Failed */}
        <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-col justify-between hover:border-rose-500/40 transition-all">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-7 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center shrink-0">
                <AlertOctagon size={14} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">Failed</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] shrink-0">
              {failurePct}%
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-[var(--text-primary)] tabular-nums">
              {failed}
            </div>
            <span className="text-[11px] font-mono text-[var(--text-secondary)] font-medium">
              {failed} failed
            </span>
          </div>

          <div className="h-1 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
            <div
              className={`h-full bg-rose-500 rounded-full transition-all duration-500 ${failed > 0 ? 'w-full' : 'w-0'}`}
            />
          </div>
        </div>

        {/* Card 6: Cancelled */}
        <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-col justify-between hover:border-slate-500/40 transition-all">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-7 rounded-lg bg-slate-500/10 text-slate-400 border border-slate-500/20 flex items-center justify-center shrink-0">
                <XCircle size={14} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">Cancelled</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] shrink-0">
              {cancelledPct}%
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-[var(--text-primary)] tabular-nums">
              {cancelled}
            </div>
            <span className="text-[11px] font-mono text-[var(--text-secondary)] font-medium">
              {cancelled} cancelled
            </span>
          </div>

          <div className="h-1 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
            <div
              className={`h-full bg-slate-400 dark:bg-slate-500 rounded-full transition-all duration-500 ${cancelled > 0 ? '' : 'w-0'}`}
              style={{ width: `${cancelledPct}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
