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
} from 'lucide-react';

interface BulkScansMetricsProps {
  total: number;
  completed: number;
  running: number;
  queued: number;
  failed: number;
}

export function BulkScansMetrics({
  total,
  completed,
  running,
  queued,
  failed,
}: BulkScansMetricsProps) {
  const successPct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const failurePct = total > 0 ? Math.round((failed / total) * 100) : 0;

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

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Card 1: Total Batches */}
        <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-col justify-between hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-7 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <Layers3 size={14} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-semibold text-[var(--text-secondary)] truncate">Total Batches</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shrink-0">
              100%
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-[var(--text-primary)] tabular-nums">
              {total}
            </div>
            <span className="text-[11px] font-mono text-[var(--text-muted)]">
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
              <span className="text-xs font-semibold text-[var(--text-secondary)] truncate">Completed</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
              {successPct}%
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-emerald-400 tabular-nums">
              {completed}
            </div>
            <span className="text-[11px] font-mono text-emerald-500/80 font-medium">
              ● {completed} done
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
              <span className="text-xs font-semibold text-[var(--text-secondary)] truncate">In Progress</span>
            </div>
            <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
              running > 0
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30 animate-pulse'
                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)]'
            }`}>
              {running > 0 ? 'ACTIVE' : 'IDLE'}
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className={`text-2xl font-bold font-mono tracking-tight tabular-nums ${running > 0 ? 'text-amber-400' : 'text-[var(--text-primary)]'}`}>
              {running}
            </div>
            <span className={`text-[11px] font-mono ${running > 0 ? 'text-amber-400 font-semibold' : 'text-[var(--text-muted)]'}`}>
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
              <span className="text-xs font-semibold text-[var(--text-secondary)] truncate">Queued</span>
            </div>
            <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
              queued > 0
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)]'
            }`}>
              {queued > 0 ? `${queued} PENDING` : '0 PENDING'}
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-[var(--text-primary)] tabular-nums">
              {queued}
            </div>
            <span className="text-[11px] font-mono text-[var(--text-muted)]">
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
              <span className="text-xs font-semibold text-[var(--text-secondary)] truncate">Failed</span>
            </div>
            <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
              failed > 0
                ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30 font-semibold'
                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)]'
            }`}>
              {failurePct}%
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className={`text-2xl font-bold font-mono tracking-tight tabular-nums ${failed > 0 ? 'text-rose-400' : 'text-[var(--text-primary)]'}`}>
              {failed}
            </div>
            <span className={`text-[11px] font-mono ${failed > 0 ? 'text-rose-400 font-semibold' : 'text-[var(--text-muted)]'}`}>
              ● {failed} failed
            </span>
          </div>

          <div className="h-1 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
            <div
              className={`h-full bg-rose-500 rounded-full transition-all duration-500 ${failed > 0 ? 'w-full' : 'w-0'}`}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
