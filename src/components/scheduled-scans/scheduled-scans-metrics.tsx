'use client';
// src/components/scheduled-scans/scheduled-scans-metrics.tsx
// Authoritative Pentoolkit V2 Scheduled Scans Telemetry Cards

import React from 'react';
import { CalendarClock, Play, Pause, CalendarDays } from 'lucide-react';

interface ScheduledScansMetricsProps {
  total: number;
  activeCount: number;
  pausedCount: number;
  dueTodayCount: number;
}

export function ScheduledScansMetrics({
  total,
  activeCount,
  pausedCount,
  dueTodayCount,
}: ScheduledScansMetricsProps) {
  const activePct = total > 0 ? Math.round((activeCount / total) * 100) : 0;
  const pausedPct = total > 0 ? Math.round((pausedCount / total) * 100) : 0;
  const dueTodayPct = total > 0 ? Math.min(100, Math.round((dueTodayCount / total) * 100)) : 0;

  return (
    <section aria-labelledby="schedule-overview-title" className="space-y-2.5">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="schedule-overview-title"
          className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-1.5 rounded-full bg-indigo-500" />
          Schedule Fleet Telemetry &amp; Cadence Overview
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
          Automated Dispatch State
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Card 1: Total Schedules */}
        <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-col justify-between hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-7 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <CalendarClock size={14} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">Total Schedules</span>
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
              {total} {total === 1 ? 'job' : 'jobs'}
            </span>
          </div>

          <div className="h-1 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
            <div className="h-full bg-indigo-500 rounded-full w-full" />
          </div>
        </div>

        {/* Card 2: Active Schedules */}
        <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-col justify-between hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-7 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
                <Play size={14} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">Active Schedules</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] shrink-0">
              {activePct}%
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className="text-2xl font-bold font-mono tracking-tight text-emerald-400 tabular-nums">
              {activeCount}
            </div>
            <span className="text-[11px] font-mono text-[var(--text-secondary)] font-medium">
              {activeCount} active
            </span>
          </div>

          <div className="h-1 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${activePct}%` }}
            />
          </div>
        </div>

        {/* Card 3: Paused Schedules */}
        <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-col justify-between hover:border-[var(--border-strong)] transition-all">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-7 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                <Pause size={14} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">Paused Schedules</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] shrink-0">
              {pausedPct}%
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className={`text-2xl font-bold font-mono tracking-tight tabular-nums ${pausedCount > 0 ? 'text-[var(--text-secondary)]' : 'text-[var(--text-muted)]'}`}>
              {pausedCount}
            </div>
            <span className="text-[11px] font-mono text-[var(--text-secondary)] font-medium">
              {pausedCount} standby
            </span>
          </div>

          <div className="h-1 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--text-muted)] rounded-full transition-all duration-500"
              style={{ width: `${pausedPct}%` }}
            />
          </div>
        </div>

        {/* Card 4: Due Today */}
        <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex flex-col justify-between hover:border-violet-500/40 transition-all">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="size-7 rounded-lg bg-violet-500/10 text-violet-400 border border-violet-500/20 flex items-center justify-center shrink-0">
                <CalendarDays size={14} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)] truncate">Due Today</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-violet-500/10 text-violet-400 border border-violet-500/20 shrink-0">
              Scheduled
            </span>
          </div>

          <div className="mt-2.5 mb-1.5 flex items-baseline justify-between">
            <div className={`text-2xl font-bold font-mono tracking-tight tabular-nums ${dueTodayCount > 0 ? 'text-amber-400' : 'text-[var(--text-primary)]'}`}>
              {dueTodayCount}
            </div>
            <span className="text-[11px] font-mono text-[var(--text-secondary)] font-medium">
              {dueTodayCount > 0 ? `${dueTodayCount} due today` : '0 jobs today'}
            </span>
          </div>

          <div className="h-1 w-full bg-[var(--bg-elevated)] rounded-full overflow-hidden">
            <div
              className={`h-full ${dueTodayCount > 0 ? 'bg-amber-400' : 'bg-violet-500'} rounded-full transition-all duration-500`}
              style={{ width: `${dueTodayPct}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
