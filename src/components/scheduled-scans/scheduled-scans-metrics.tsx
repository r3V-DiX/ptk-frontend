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

  return (
    <section aria-labelledby="schedule-overview-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="schedule-overview-title"
          className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-2 rounded-full bg-indigo-500" />
          Schedule Fleet Telemetry &amp; Cadence Overview
        </h2>
        <span className="text-xs font-mono text-[var(--text-muted)] hidden sm:inline">
          Automated Dispatch State
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: Total Schedules */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                <CalendarClock size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Total Schedules</span>
                <span className="text-xs text-[var(--text-muted)]">Configured recurring jobs</span>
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
            <span>Fleet Total</span>
            <span className="text-[var(--text-secondary)] font-semibold">{total} Job{total !== 1 ? 's' : ''}</span>
          </div>
        </div>

        {/* Card 2: Active Schedules */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                <Play size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Active Schedules</span>
                <span className="text-xs text-[var(--text-muted)]">Live cron triggers</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              {activePct}%
            </span>
          </div>

          <div className="pt-1">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-emerald-400 tabular-nums">
              {activeCount}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Active Cadence</span>
            <span className="text-emerald-400 font-bold">● {activeCount} running on time</span>
          </div>
        </div>

        {/* Card 3: Paused Schedules */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-[var(--border-strong)] transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-slate-500 to-gray-600 text-white shadow-md shadow-slate-500/25 flex items-center justify-center">
                <Pause size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Paused Schedules</span>
                <span className="text-xs text-[var(--text-muted)]">Temporarily disabled</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
              {total > 0 ? Math.round((pausedCount / total) * 100) : 0}%
            </span>
          </div>

          <div className="pt-1">
            <div className={`text-3xl sm:text-[34px] font-black tracking-tight tabular-nums ${pausedCount > 0 ? 'text-[var(--text-secondary)]' : 'text-[var(--text-muted)]'}`}>
              {pausedCount}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Paused State</span>
            <span className="text-[var(--text-secondary)] font-semibold">{pausedCount} Standby</span>
          </div>
        </div>

        {/* Card 4: Due Today */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-violet-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md shadow-violet-500/25 flex items-center justify-center">
                <CalendarDays size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Due Today</span>
                <span className="text-xs text-[var(--text-muted)]">Next run within 24h</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-violet-500/10 text-violet-400 border border-violet-500/20">
              Scheduled
            </span>
          </div>

          <div className="pt-1">
            <div className={`text-3xl sm:text-[34px] font-black tracking-tight tabular-nums ${dueTodayCount > 0 ? 'text-amber-400' : 'text-[var(--text-primary)]'}`}>
              {dueTodayCount}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Next Dispatch</span>
            <span className={dueTodayCount > 0 ? 'text-amber-400 font-bold animate-pulse' : 'text-[var(--text-secondary)]'}>
              {dueTodayCount > 0 ? `● ${dueTodayCount} due today` : '0 jobs today'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
