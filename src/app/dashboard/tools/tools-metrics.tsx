'use client';
// src/app/dashboard/tools/tools-metrics.tsx
// Authoritative Pentoolkit V2 Tools Telemetry Cards

import React from 'react';
import { Cpu, ShieldCheck, SlidersHorizontal, Globe } from 'lucide-react';

interface ToolsMetricsProps {
  totalTools: number;
  totalEnabled: number;
  totalConfigurable: number;
  categoryCount: number;
}

export function ToolsMetrics({
  totalTools,
  totalEnabled,
  totalConfigurable,
  categoryCount,
}: ToolsMetricsProps) {
  const activePct = totalTools > 0 ? Math.round((totalEnabled / totalTools) * 100) : 0;

  return (
    <section aria-labelledby="tools-overview-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="tools-overview-title"
          className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-2 rounded-full bg-indigo-500" />
          Security Engine Architecture &amp; Capability Overview
        </h2>
        <span className="text-xs font-mono text-[var(--text-muted)] hidden sm:inline">
          Registered Frameworks
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: Total Modules */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                <Cpu size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Total Modules</span>
                <span className="text-xs text-[var(--text-muted)]">Arsenal inventory</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              100%
            </span>
          </div>

          <div className="pt-1">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
              {totalTools}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Engines</span>
            <span className="text-[var(--text-secondary)] font-semibold">{totalTools} Installed</span>
          </div>
        </div>

        {/* Card 2: Active Engines */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                <ShieldCheck size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Active Engines</span>
                <span className="text-xs text-[var(--text-muted)]">Operational scanners</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              {activePct}%
            </span>
          </div>

          <div className="pt-1">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-emerald-400 tabular-nums">
              {totalEnabled}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Online</span>
            <span className="text-emerald-400 font-bold">● {totalEnabled} ready for execution</span>
          </div>
        </div>

        {/* Card 3: Configurable */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-violet-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center">
                <SlidersHorizontal size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Configurable</span>
                <span className="text-xs text-[var(--text-muted)]">Custom CLI args &amp; flags</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Options
            </span>
          </div>

          <div className="pt-1">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-indigo-400 tabular-nums">
              {totalConfigurable}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Advanced Flags</span>
            <span className="text-[var(--text-secondary)] font-semibold">{totalConfigurable} Engines</span>
          </div>
        </div>

        {/* Card 4: Categories */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-violet-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md shadow-violet-500/25 flex items-center justify-center">
                <Globe size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Categories</span>
                <span className="text-xs text-[var(--text-muted)]">Specialized domains</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-violet-500/10 text-violet-400 border border-violet-500/20">
              Taxonomy
            </span>
          </div>

          <div className="pt-1">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-violet-400 tabular-nums">
              {categoryCount}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Domains</span>
            <span className="text-[var(--text-secondary)] font-semibold">{categoryCount} Categories</span>
          </div>
        </div>
      </div>
    </section>
  );
}
