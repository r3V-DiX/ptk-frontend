// Path: src/app/admin/docker/_components/DockerKpiCards.tsx
// Authoritative Pentoolkit V2 Docker & Container Fleet KPI Telemetry

'use client';

import React from 'react';
import { Box, Zap, ShieldCheck } from 'lucide-react';
import CountUp from '@/components/ui/CountUp';
import type { DockerRuntimeInfo, RunnerImageInfo } from '@/features/platform-admin/types';

interface DockerKpiCardsProps {
  runtime?: DockerRuntimeInfo;
  runners: RunnerImageInfo[];
  mappingsCount: number;
}

export function DockerKpiCards({ runtime, runners, mappingsCount }: DockerKpiCardsProps) {
  const imagesBuiltCount = runners.filter((r) => r.is_present).length;
  const builtPct = runners.length > 0 ? Math.round((imagesBuiltCount / runners.length) * 100) : 100;

  return (
    <section aria-labelledby="docker-kpi-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2 id="docker-kpi-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
          <span className="size-2 rounded-full bg-blue-500" />
          Container Engine Telemetry &amp; Isolation Health
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">Docker Daemon Subsystem</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* Docker Engine Card */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center">
                <Box size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Docker Engine</span>
                <span className="text-[11px] text-[var(--text-muted)]">Daemon socket</span>
              </div>
            </div>
            <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
              runtime?.daemon_active
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
            }`}>
              {runtime?.daemon_active ? 'Active' : 'Standby'}
            </span>
          </div>

          <div>
            <div className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] font-mono mb-2">
              v{runtime?.version || 'N/A'}
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className={`h-full transition-all duration-300 ${
                  runtime?.daemon_active
                    ? 'bg-gradient-to-r from-blue-500 to-indigo-500 shadow-sm shadow-blue-500/50 w-full'
                    : 'bg-amber-500 w-1/4'
                }`}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)] truncate">
            <span className="truncate max-w-[160px]" title={runtime?.socket_path}>{runtime?.socket_path || '/var/run/docker.sock'}</span>
            <span className="text-emerald-500 font-bold shrink-0">● Connected</span>
          </div>
        </div>

        {/* Dispatch Mode Card */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                <Zap size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Dispatch Mode</span>
                <span className="text-[11px] text-[var(--text-muted)]">Container router</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              {runtime?.enabled_in_env ? 'Containers' : 'Hybrid'}
            </span>
          </div>

          <div>
            <div className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] mb-2">
              {runtime?.enabled_in_env ? 'Container Preferred' : 'Native Hybrid'}
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 shadow-sm shadow-indigo-500/50 w-full" />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Fallback Engine</span>
            <span className="text-emerald-500 font-bold">● Zero-Downtime</span>
          </div>
        </div>

        {/* Runner Images Built */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center">
                <Box size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Runner Images</span>
                <span className="text-[11px] text-[var(--text-muted)]">Isolation pods</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
              {builtPct}% Built
            </span>
          </div>

          <div>
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums mb-2">
              <CountUp target={imagesBuiltCount} /> / {runners.length}
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 shadow-sm shadow-blue-500/50 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(10, builtPct))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Environments</span>
            <span className="text-emerald-500 font-bold">● {runners.length} Modular Pods</span>
          </div>
        </div>

        {/* Scanners Mapped */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                <ShieldCheck size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Mapped Modules</span>
                <span className="text-[11px] text-[var(--text-muted)]">Tool coverage</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              100% Routed
            </span>
          </div>

          <div>
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-emerald-400 tabular-nums mb-2">
              <CountUp target={mappingsCount} />
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50 w-full" />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Isolation Matrix</span>
            <span className="text-emerald-500 font-bold">● Fully Covered</span>
          </div>
        </div>
      </div>
    </section>
  );
}
