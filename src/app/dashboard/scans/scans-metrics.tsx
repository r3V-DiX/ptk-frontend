'use client';
// src/app/dashboard/scans/scans-metrics.tsx
// Authoritative Pentoolkit V2 Scans Execution Telemetry Cards

import React from 'react';
import {
  Radar,
  CheckCircle2,
  Activity,
  Clock,
  AlertOctagon,
} from 'lucide-react';

interface ScansMetricsProps {
  total: number;
  completed: number;
  running: number;
  queued: number;
  failed: number;
}

export function ScansMetrics({
  total,
  completed,
  running,
  queued,
  failed,
}: ScansMetricsProps) {
  const successPct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const failurePct = total > 0 ? Math.round((failed / total) * 100) : 0;

  return (
    <section aria-labelledby="scans-overview-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="scans-overview-title"
          className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-2 rounded-full bg-indigo-500" />
          Scan Execution Telemetry &amp; Fleet Overview
        </h2>
        <span className="text-xs font-mono text-[var(--text-muted)] hidden sm:inline">
          Live Operational Status
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-4.5">
        {/* Card 1: Total Scans */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                <Radar size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Total Scans</span>
                <span className="text-xs text-[var(--text-muted)]">All operations</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              100%
            </span>
          </div>

          <div className="pt-1">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
              {total}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Enqueued</span>
            <span className="text-[var(--text-secondary)] font-semibold">{total} Total</span>
          </div>
        </div>

        {/* Card 2: Completed */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                <CheckCircle2 size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Completed</span>
                <span className="text-xs text-[var(--text-muted)]">Finished audits</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              {successPct}%
            </span>
          </div>

          <div className="pt-1">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-emerald-400 tabular-nums">
              {completed}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Success Rate</span>
            <span className="text-emerald-400 font-bold">● {completed} done</span>
          </div>
        </div>

        {/* Card 3: In Progress */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
                <Activity size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">In Progress</span>
                <span className="text-xs text-[var(--text-muted)]">Scanning workers</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
              {running > 0 ? 'ACTIVE' : 'IDLE'}
            </span>
          </div>

          <div className="pt-1">
            <div className={`text-3xl sm:text-[34px] font-black tracking-tight tabular-nums ${running > 0 ? 'text-amber-400' : 'text-[var(--text-primary)]'}`}>
              {running}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Workers</span>
            <span className={running > 0 ? 'text-amber-400 font-bold animate-pulse' : 'text-[var(--text-secondary)]'}>
              {running > 0 ? `${running} running` : '0 workers'}
            </span>
          </div>
        </div>

        {/* Card 4: Queued */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-sky-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/25 flex items-center justify-center">
                <Clock size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Queued</span>
                <span className="text-xs text-[var(--text-muted)]">Pending dispatch</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-400 border border-sky-500/20">
              {queued > 0 ? 'QUEUED' : '0 PENDING'}
            </span>
          </div>

          <div className="pt-1">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
              {queued}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Queue Status</span>
            <span className="text-[var(--text-secondary)] font-semibold">{queued} in queue</span>
          </div>
        </div>

        {/* Card 5: Failed / Error */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-rose-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center">
                <AlertOctagon size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Failed / Error</span>
                <span className="text-xs text-[var(--text-muted)]">Aborted scans</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-400 border border-rose-500/20">
              {failurePct}%
            </span>
          </div>

          <div className="pt-1">
            <div className={`text-3xl sm:text-[34px] font-black tracking-tight tabular-nums ${failed > 0 ? 'text-rose-400' : 'text-[var(--text-primary)]'}`}>
              {failed}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Error Status</span>
            <span className={failed > 0 ? 'text-rose-400 font-bold' : 'text-emerald-500 font-bold'}>
              {failed > 0 ? `● ${failed} failed` : '● 0 errors'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
