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
    <section aria-labelledby="tools-overview-title" className="space-y-2.5">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="tools-overview-title"
          className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-1.5 rounded-full bg-indigo-500" />
          Security Engine Architecture &amp; Capability Overview
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
          Registered Frameworks
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Card 1: Total Modules */}
        <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-col justify-between hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-7 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <Cpu size={14} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">Total Modules</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] shrink-0">
              100%
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-[var(--text-primary)] tabular-nums">
              {totalTools}
            </div>
            <span className="text-[11px] font-mono text-[var(--text-secondary)] font-medium">
              {totalTools} Installed
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
            <span>Arsenal inventory</span>
            <span className="text-[var(--text-secondary)] font-medium">100% catalogued</span>
          </div>
        </div>

        {/* Card 2: Active Engines */}
        <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-col justify-between hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <ShieldCheck size={14} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">Active Engines</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] shrink-0">
              {activePct}%
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-indigo-700 dark:text-indigo-300 tabular-nums">
              {totalEnabled}
            </div>
            <span className="text-[11px] font-mono text-indigo-700 dark:text-indigo-300 font-medium">
              {totalEnabled} Online
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
            <span>Operational state</span>
            <span className="inline-flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300 font-medium">
              <span className="size-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
              Ready for execution
            </span>
          </div>
        </div>

        {/* Card 3: Configurable */}
        <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-col justify-between hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-7 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <SlidersHorizontal size={14} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">Configurable</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] shrink-0">
              Options
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-indigo-500 dark:text-indigo-400 tabular-nums">
              {totalConfigurable}
            </div>
            <span className="text-[11px] font-mono text-[var(--text-secondary)] font-medium">
              {totalConfigurable} Engines
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
            <span>Advanced Flags</span>
            <span className="text-[var(--text-secondary)] font-medium">CLI customizable</span>
          </div>
        </div>

        {/* Card 4: Categories */}
        <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-col justify-between hover:border-purple-500/40 transition-all">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-7 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center shrink-0">
                <Globe size={14} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">Categories</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] shrink-0">
              Domains
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-purple-500 dark:text-purple-400 tabular-nums">
              {categoryCount}
            </div>
            <span className="text-[11px] font-mono text-[var(--text-secondary)] font-medium">
              {categoryCount} Categories
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
            <span>Specialized Scope</span>
            <span className="text-[var(--text-secondary)] font-medium">Taxonomy grouped</span>
          </div>
        </div>
      </div>
    </section>
  );
}
