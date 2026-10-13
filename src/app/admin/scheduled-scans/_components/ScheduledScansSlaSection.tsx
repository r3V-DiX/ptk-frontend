'use client';

import React from 'react';
import { Gauge, Timer, Activity } from 'lucide-react';

export interface SlaData {
  compliance_rate: number;
  on_time_count: number;
  lagging_count: number;
  avg_drift_seconds: number;
  total_evaluated: number;
  p95_drift_seconds: number;
}

export interface ScheduledScansSlaSectionProps {
  sla?: SlaData;
}

export function ScheduledScansSlaSection({ sla }: ScheduledScansSlaSectionProps) {
  const complianceRate = sla?.compliance_rate ?? 100;
  const onTimeCount = sla?.on_time_count ?? 0;
  const laggingCount = sla?.lagging_count ?? 0;
  const avgDriftSeconds = sla?.avg_drift_seconds ?? 0;
  const totalEvaluated = sla?.total_evaluated ?? 0;
  const p95DriftSeconds = sla?.p95_drift_seconds ?? 0;

  return (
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
        <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3 hover:border-cyan-500/40 transition-all min-w-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-8 rounded-xl bg-cyan-50 text-cyan-700 border border-cyan-200 flex items-center justify-center shrink-0">
                <Gauge size={17} strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-bold text-[var(--text-primary)] block truncate">SLA Compliance Rate</span>
                <span className="text-[11px] text-[var(--text-muted)] block truncate">Target ≤60s pickup</span>
              </div>
            </div>
            <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md border shrink-0 ${
              complianceRate >= 95
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-800 border border-amber-300'
            }`}>
              {complianceRate >= 95 ? 'ON TARGET' : 'AT RISK'}
            </span>
          </div>
          <div>
            <div className="text-3xl font-black tracking-tight text-[#172033] tabular-nums mb-1">
              {complianceRate}%
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden border border-slate-200">
              <div
                className="h-full bg-cyan-500 transition-all duration-300"
                style={{ width: `${complianceRate}%` }}
              />
            </div>
          </div>
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
            <span>On-Time: {onTimeCount}</span>
            <span className={laggingCount ? 'text-rose-600 font-bold' : ''}>
              Lagging: {laggingCount}
            </span>
          </div>
        </div>

        {/* Metric 2: Average Drift */}
        <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3 hover:border-cyan-500/40 transition-all min-w-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-8 rounded-xl bg-cyan-50 text-cyan-700 border border-cyan-200 flex items-center justify-center shrink-0">
                <Timer size={17} strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-bold text-[var(--text-primary)] block truncate">Average Queue Drift</span>
                <span className="text-[11px] text-[var(--text-muted)] block truncate">Dispatch to worker pickup</span>
              </div>
            </div>
          </div>
          <div>
            <div className="text-3xl font-black tracking-tight text-[#172033] tabular-nums mb-1">
              {avgDriftSeconds}s
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden border border-slate-200">
              <div
                className="h-full bg-cyan-500 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.round((avgDriftSeconds / 60) * 100))}%` }}
              />
            </div>
          </div>
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
            <span>Evaluated: {totalEvaluated} runs</span>
            <span className="text-cyan-700 font-bold">24h Window</span>
          </div>
        </div>

        {/* Metric 3: P95 Queue Lag */}
        <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3 hover:border-cyan-500/40 transition-all min-w-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-8 rounded-xl bg-cyan-50 text-cyan-700 border border-cyan-200 flex items-center justify-center shrink-0">
                <Activity size={17} strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-bold text-[var(--text-primary)] block truncate">P95 Queue Latency</span>
                <span className="text-[11px] text-[var(--text-muted)] block truncate">95% of jobs start under</span>
              </div>
            </div>
          </div>
          <div>
            <div className="text-3xl font-black tracking-tight text-[#172033] tabular-nums mb-1">
              {p95DriftSeconds}s
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden border border-slate-200">
              <div
                className="h-full bg-cyan-500 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.round((p95DriftSeconds / 60) * 100))}%` }}
              />
            </div>
          </div>
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
            <span>Worst 5% boundary</span>
            <span className={p95DriftSeconds <= 60 ? 'text-emerald-700 font-bold' : 'text-amber-800 font-bold'}>
              {p95DriftSeconds <= 60 ? 'Normal' : 'Elevated'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
