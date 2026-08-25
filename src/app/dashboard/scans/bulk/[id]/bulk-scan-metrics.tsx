'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-metrics.tsx
// Authoritative Pentoolkit V2 Bulk Scan Telemetry Cards

import React from 'react';
import {
  Layers3,
  CheckCircle2,
  Activity,
  AlertOctagon,
  ShieldAlert,
  Radio,
} from 'lucide-react';

interface BulkScanMetricsProps {
  totalTargets: number;
  completedTargets: number;
  failedTargets: number;
  runningCount: number;
  findingsCount: number;
  isActive: boolean;
  completedPct: number;
}

export function BulkScanMetrics({
  totalTargets,
  completedTargets,
  failedTargets,
  runningCount,
  findingsCount,
  isActive,
  completedPct,
}: BulkScanMetricsProps) {
  const successPct = totalTargets > 0 ? Math.round((completedTargets / totalTargets) * 100) : 0;
  const failurePct = totalTargets > 0 ? Math.round((failedTargets / totalTargets) * 100) : 0;

  return (
    <section aria-labelledby="bulk-metrics-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="bulk-metrics-title"
          className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-2 rounded-full bg-indigo-500" />
          Execution Telemetry &amp; Cluster Overview
        </h2>
        <span className="text-xs font-mono text-[var(--text-muted)] hidden sm:inline">
          Real-Time Batch Telemetry
        </span>
      </div>

      {/* Live progress banner when scanning is active */}
      {isActive && (
        <div className="w-full rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 sm:p-6 shadow-xs flex flex-col gap-3.5">
          <div className="flex items-center justify-between text-sm font-bold">
            <span className="flex items-center gap-2.5 text-amber-400">
              <Radio size={16} className="animate-pulse" />
              <span>Scanning targets in progress... ({completedTargets}/{totalTargets} finished)</span>
            </span>
            <span className="font-mono text-amber-300 text-base">{completedPct}%</span>
          </div>
          <div className="h-3 w-full rounded-full bg-amber-500/20 overflow-hidden border border-amber-500/30">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-orange-400 transition-all duration-500 rounded-full shadow-sm shadow-amber-500/50"
              style={{ width: `${Math.min(100, Math.max(3, completedPct))}%` }}
            />
          </div>
        </div>
      )}

      {/* 5 Distinct Bold Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 sm:gap-4.5">
        {/* Card 1: Total Targets */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                <Layers3 size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Total Targets</span>
                <span className="text-xs text-[var(--text-muted)]">Batch queue</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              100%
            </span>
          </div>

          <div className="pt-1">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
              {totalTargets}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Enqueued</span>
            <span className="text-[var(--text-secondary)] font-semibold">{totalTargets} Host{totalTargets !== 1 ? 's' : ''}</span>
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
                <span className="text-xs text-[var(--text-muted)]">Successful scans</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              {successPct}%
            </span>
          </div>

          <div className="pt-1">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-emerald-400 tabular-nums">
              {completedTargets}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Progress</span>
            <span className="text-emerald-400 font-bold">● {completedTargets}/{totalTargets} done</span>
          </div>
        </div>

        {/* Card 3: Running */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
                <Activity size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Active Scans</span>
                <span className="text-xs text-[var(--text-muted)]">Active workers</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
              {runningCount > 0 ? 'ACTIVE' : 'IDLE'}
            </span>
          </div>

          <div className="pt-1">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-amber-400 tabular-nums">
              {runningCount}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Workers</span>
            <span className={runningCount > 0 ? 'text-amber-400 font-bold animate-pulse' : 'text-[var(--text-secondary)]'}>
              {runningCount > 0 ? `${runningCount} active worker(s)` : '0 running'}
            </span>
          </div>
        </div>

        {/* Card 4: Failed */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-rose-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center">
                <AlertOctagon size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Failed Scans</span>
                <span className="text-xs text-[var(--text-muted)]">Execution errors</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-400 border border-rose-500/20">
              {failurePct}%
            </span>
          </div>

          <div className="pt-1">
            <div className={`text-3xl sm:text-[34px] font-black tracking-tight tabular-nums ${failedTargets > 0 ? 'text-rose-400' : 'text-[var(--text-primary)]'}`}>
              {failedTargets}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Error Status</span>
            <span className={failedTargets > 0 ? 'text-rose-400 font-bold' : 'text-emerald-500 font-bold'}>
              {failedTargets > 0 ? `● ${failedTargets} failed` : '● 0 errors'}
            </span>
          </div>
        </div>

        {/* Card 5: Findings Count */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-violet-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md shadow-violet-500/25 flex items-center justify-center">
                <ShieldAlert size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Findings</span>
                <span className="text-xs text-[var(--text-muted)]">Security findings</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-violet-500/10 text-violet-400 border border-violet-500/20">
              Merged
            </span>
          </div>

          <div className="pt-1">
            <div className={`text-3xl sm:text-[34px] font-black tracking-tight tabular-nums ${findingsCount > 0 ? 'text-orange-400' : 'text-[var(--text-primary)]'}`}>
              {findingsCount}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Deduplicated</span>
            <span className="text-[var(--text-secondary)] font-semibold">{findingsCount} Detected</span>
          </div>
        </div>
      </div>
    </section>
  );
}
