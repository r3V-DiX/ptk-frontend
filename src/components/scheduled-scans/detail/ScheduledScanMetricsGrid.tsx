'use client';

import React from 'react';
import { CalendarClock, Target, Wrench, Clock } from 'lucide-react';
import type { ScheduledScanV2 as ScheduledScan } from '@/features/scheduled-scans/types';

interface ScheduledScanMetricsGridProps {
  scan: ScheduledScan;
  cronDescription: string;
  isBulk: boolean;
  targetCount: number;
}

export function ScheduledScanMetricsGrid({
  scan,
  cronDescription,
  isBulk,
  targetCount,
}: ScheduledScanMetricsGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Tile 1: Recurrence Cadence */}
      <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-1">
        <div className="flex items-center justify-between text-[var(--text-muted)] text-[11px] font-mono font-medium uppercase tracking-wider">
          <span>Recurrence Cadence</span>
          <CalendarClock size={15} className="text-indigo-400" />
        </div>
        <p className="text-sm font-bold text-[var(--text-primary)] m-0 truncate">
          {cronDescription}
        </p>
        <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] font-mono pt-0.5">
          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-secondary)]">
            {scan.cron_expression}
          </span>
          <span>{scan.timezone || 'UTC'}</span>
        </div>
      </div>

      {/* Tile 2: Target Scope */}
      <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-1">
        <div className="flex items-center justify-between text-[var(--text-muted)] text-[11px] font-mono font-medium uppercase tracking-wider">
          <span>Target Scope</span>
          <Target size={15} className="text-emerald-400" />
        </div>
        <p className="text-sm font-bold text-[var(--text-primary)] m-0 truncate font-mono">
          {isBulk ? `${targetCount} Target Hosts` : scan.target}
        </p>
        <p className="text-[11px] text-[var(--text-muted)] m-0 pt-0.5">
          {isBulk ? 'Multi-target automated fleet' : 'Dedicated single target'}
        </p>
      </div>

      {/* Tile 3: Configured Tools */}
      <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-1">
        <div className="flex items-center justify-between text-[var(--text-muted)] text-[11px] font-mono font-medium uppercase tracking-wider">
          <span>Configured Tools</span>
          <Wrench size={15} className="text-purple-400" />
        </div>
        <p className="text-sm font-bold text-[var(--text-primary)] m-0">
          {scan.tools.length} Scanner {scan.tools.length === 1 ? 'Engine' : 'Engines'}
        </p>
        <div className="flex items-center gap-1 flex-wrap pt-0.5">
          {scan.tools.slice(0, 3).map((t) => (
            <span
              key={t}
              className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] uppercase"
            >
              {t}
            </span>
          ))}
          {scan.tools.length > 3 && (
            <span className="text-[10px] font-mono text-[var(--text-muted)]">
              +{scan.tools.length - 3}
            </span>
          )}
        </div>
      </div>

      {/* Tile 4: Execution Stats */}
      <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-1">
        <div className="flex items-center justify-between text-[var(--text-muted)] text-[11px] font-mono font-medium uppercase tracking-wider">
          <span>Execution Stats</span>
          <Clock size={15} className="text-amber-400" />
        </div>
        <p className="text-sm font-bold text-[var(--text-primary)] m-0">
          {scan.run_count} {scan.run_count === 1 ? 'Total Run' : 'Total Runs'}
        </p>
        <p className="text-[11px] text-[var(--text-muted)] m-0 pt-0.5">
          {scan.last_run_at
            ? `Last run ${new Date(scan.last_run_at).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}`
            : 'Never executed yet'}
        </p>
      </div>
    </div>
  );
}
