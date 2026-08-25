'use client';
// src/app/dashboard/bulk-scans/bulk-scans-metrics.tsx
// Authoritative Pentoolkit V2 Bulk Scans Telemetry Cards

import React from 'react';
import { Layers3, Activity, CheckCircle2, ShieldAlert } from 'lucide-react';

interface BulkScansMetricsProps {
  total: number;
  activeCount: number;
  completedCount: number;
  totalFindings: number;
}

export function BulkScansMetrics({
  total,
  activeCount,
  completedCount,
  totalFindings,
}: BulkScansMetricsProps) {
  const successPct = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  return (
    <section aria-labelledby="bulk-overview-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="bulk-overview-title"
          className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-2 rounded-full bg-indigo-500" />
          Batch Cluster Telemetry &amp; Overview
        </h2>
        <span className="text-xs font-mono text-[var(--text-muted)] hidden sm:inline">
          Fleet Execution Metrics
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: Total Batches */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                <Layers3 size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Total Batches</span>
                <span className="text-xs text-[var(--text-muted)]">Historical runs</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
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
            <span className="text-[var(--text-secondary)] font-semibold">{total} Batch{total !== 1 ? 'es' : ''}</span>
          </div>
        </div>

        {/* Card 2: Active Running */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
                <Activity size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Active Running</span>
                <span className="text-xs text-[var(--text-muted)]">Scanning workers</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
              {activeCount > 0 ? 'ACTIVE' : 'IDLE'}
            </span>
          </div>

          <div className="pt-1">
            <div className={`text-3xl sm:text-[34px] font-black tracking-tight tabular-nums ${activeCount > 0 ? 'text-amber-400' : 'text-[var(--text-primary)]'}`}>
              {activeCount}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Active State</span>
            <span className={activeCount > 0 ? 'text-amber-400 font-bold animate-pulse' : 'text-[var(--text-secondary)]'}>
              {activeCount > 0 ? `${activeCount} running now` : '0 workers busy'}
            </span>
          </div>
        </div>

        {/* Card 3: Completed Sweeps */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                <CheckCircle2 size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Completed Sweeps</span>
                <span className="text-xs text-[var(--text-muted)]">Finished audits</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              {successPct}%
            </span>
          </div>

          <div className="pt-1">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-emerald-400 tabular-nums">
              {completedCount}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Execution Rate</span>
            <span className="text-emerald-400 font-bold">● {completedCount} completed</span>
          </div>
        </div>

        {/* Card 4: Identified Findings */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-violet-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md shadow-violet-500/25 flex items-center justify-center">
                <ShieldAlert size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Identified Findings</span>
                <span className="text-xs text-[var(--text-muted)]">Security detections</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-violet-500/10 text-violet-400 border border-violet-500/20">
              Merged
            </span>
          </div>

          <div className="pt-1">
            <div className={`text-3xl sm:text-[34px] font-black tracking-tight tabular-nums ${totalFindings > 0 ? 'text-orange-400' : 'text-[var(--text-primary)]'}`}>
              {totalFindings}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Total Findings</span>
            <span className="text-[var(--text-secondary)] font-semibold">{totalFindings} across batches</span>
          </div>
        </div>
      </div>
    </section>
  );
}
