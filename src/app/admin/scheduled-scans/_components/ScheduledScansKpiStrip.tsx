'use client';

import React from 'react';
import { CalendarClock, CheckCircle2, Clock3, Zap, AlertTriangle } from 'lucide-react';
import CountUp from '@/components/ui/CountUp';

export interface ScheduledScansKpiStripProps {
  totalSchedules: number;
  bulkSchedules: number;
  activeSchedules: number;
  overdueSchedules: number;
  upcomingNextHour: number;
  upcomingNext24h: number;
  pausedSchedules: number;
}

export function ScheduledScansKpiStrip({
  totalSchedules,
  bulkSchedules,
  activeSchedules,
  overdueSchedules,
  upcomingNextHour,
  upcomingNext24h,
  pausedSchedules,
}: ScheduledScansKpiStripProps) {
  return (
    <section aria-labelledby="fleet-telemetry-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2 id="fleet-telemetry-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
          <span className="size-2 rounded-full bg-amber-500" />
          Scheduled Fleet Telemetry &amp; Automation Workload
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">Anti-Drift Celery Beat Engine</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1: Total Recurring */}
        <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all min-w-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
                <CalendarClock size={20} strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <span className="text-sm font-bold text-[var(--text-primary)] block truncate" title="Total Recurring">Total Recurring</span>
                <span className="text-[11px] text-[var(--text-muted)] block truncate">Database schedules</span>
              </div>
            </div>
          </div>
          <div>
            <div className="text-3xl font-black tracking-tight text-[#172033] tabular-nums mb-2">
              <CountUp target={totalSchedules} />
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden border border-slate-200">
              <div className="h-full bg-indigo-500 w-full" />
            </div>
          </div>
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
            <span>Single: {totalSchedules - bulkSchedules}</span>
            <span className="text-indigo-600 font-bold">Bulk: {bulkSchedules}</span>
          </div>
        </div>

        {/* Card 2: Active Dispatch Fleet */}
        <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center shrink-0">
                <CheckCircle2 size={20} strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <span className="text-sm font-bold text-[var(--text-primary)] block truncate" title="Active Fleet">Active Fleet</span>
                <span className="text-[11px] text-[var(--text-muted)] block truncate">Automated dispatch</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
              ACTIVE
            </span>
          </div>
          <div>
            <div className="text-3xl font-black tracking-tight text-emerald-600 tabular-nums mb-2">
              <CountUp target={activeSchedules} />
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden border border-slate-200">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${totalSchedules > 0 ? Math.round((activeSchedules / totalSchedules) * 100) : 100}%` }}
              />
            </div>
          </div>
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
            <span>Beat Loop</span>
            <span className="text-emerald-600 font-bold">● Operational</span>
          </div>
        </div>

        {/* Card 3: Overdue / Catchup Health */}
        <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-rose-500/40 transition-all min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`size-10 rounded-xl text-white shadow-md flex items-center justify-center shrink-0 ${
                overdueSchedules > 0
                  ? 'bg-gradient-to-br from-rose-500 to-red-600 shadow-rose-500/25'
                  : 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/25'
              }`}>
                <Clock3 size={20} strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <span className="text-sm font-bold text-[var(--text-primary)] block truncate" title="Overdue Lag">Overdue Lag</span>
                <span className="text-[11px] text-[var(--text-muted)] block truncate">Catchup anti-drift</span>
              </div>
            </div>
            <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md border shrink-0 ${
              overdueSchedules > 0
                ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}>
              {overdueSchedules > 0 ? 'LAG' : 'ON TIME'}
            </span>
          </div>
          <div>
            <div className={`text-3xl font-black tracking-tight tabular-nums mb-2 ${
              overdueSchedules > 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}>
              <CountUp target={overdueSchedules} />
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden border border-slate-200">
              <div
                className={`h-full transition-all duration-300 ${overdueSchedules > 0 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                style={{ width: `${overdueSchedules > 0 ? 100 : 0}%` }}
              />
            </div>
          </div>
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
            <span>Anti-Drift Guard</span>
            <span className={overdueSchedules > 0 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
              {overdueSchedules > 0 ? 'Fast-Forward' : '● Synchronized'}
            </span>
          </div>
        </div>

        {/* Card 4: Upcoming Dispatches */}
        <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-cyan-500/40 transition-all min-w-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/25 flex items-center justify-center shrink-0">
                <Zap size={20} strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <span className="text-sm font-bold text-[var(--text-primary)] block truncate" title="Upcoming Runs">Upcoming Runs</span>
                <span className="text-[11px] text-[var(--text-muted)] block truncate">Next 1h / 24h</span>
              </div>
            </div>
          </div>
          <div>
            <div className="text-3xl font-black tracking-tight text-cyan-600 tabular-nums mb-2">
              <CountUp target={upcomingNextHour} />
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden border border-slate-200">
              <div className="h-full bg-cyan-500 w-full" />
            </div>
          </div>
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
            <span>Next 1h: {upcomingNextHour}</span>
            <span className="text-cyan-600 font-bold">Next 24h: {upcomingNext24h}</span>
          </div>
        </div>

        {/* Card 5: Emergency Paused */}
        <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <span className="text-sm font-bold text-[var(--text-primary)] block truncate" title="Paused Fleet">Paused Fleet</span>
                <span className="text-[11px] text-[var(--text-muted)] block truncate">Operator held</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-300 shrink-0">
              PAUSED
            </span>
          </div>
          <div>
            <div className="text-3xl font-black tracking-tight text-amber-600 tabular-nums mb-2">
              <CountUp target={pausedSchedules} />
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden border border-slate-200">
              <div
                className="h-full bg-amber-500 transition-all duration-300"
                style={{ width: `${totalSchedules > 0 ? Math.round((pausedSchedules / totalSchedules) * 100) : 0}%` }}
              />
            </div>
          </div>
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
            <span>Manual Hold</span>
            <span className={pausedSchedules > 0 ? 'text-amber-600 font-bold' : 'text-[var(--text-muted)]'}>
              {pausedSchedules > 0 ? `${pausedSchedules} Paused` : '0 Paused'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
