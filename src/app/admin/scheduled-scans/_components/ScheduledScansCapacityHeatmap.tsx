'use client';

import React from 'react';
import { BarChart3 } from 'lucide-react';

import { SchedulerTimelineHour } from '@/features/platform-admin/types';

export interface ScheduledScansCapacityHeatmapProps {
  timeline?: SchedulerTimelineHour[];
}

export function ScheduledScansCapacityHeatmap({
  timeline,
}: ScheduledScansCapacityHeatmapProps) {
  const hours = timeline || [];
  const maxVal = Math.max(...hours.map((h) => h.scan_count), 1);

  const barColors: Record<string, string> = {
    optimal: 'bg-emerald-500',
    moderate: 'bg-amber-500',
    heavy: 'bg-orange-500',
    critical: 'bg-rose-500',
  };

  return (
    <section aria-labelledby="timeline-title" className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 id="timeline-title" className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2.5">
            <BarChart3 size={18} className="text-amber-500" />
            <span>Upcoming 24-Hour Fleet Capacity &amp; Hourly Density</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] font-mono m-0">
            Projected execution distribution across next 24 one-hour intervals based on active cron patterns.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
            <span className="size-2.5 rounded bg-emerald-500/80" /> ≤5 Optimal
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
            <span className="size-2.5 rounded bg-amber-500/80" /> 6-15 Moderate
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
            <span className="size-2.5 rounded bg-orange-500/80" /> 16-30 Heavy
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
            <span className="size-2.5 rounded bg-rose-500/80" /> 30+ Critical
          </span>
        </div>
      </div>

      {/* 24-Hour Visual Bar Grid */}
      <div className="grid grid-cols-6 sm:grid-cols-12 lg:grid-cols-24 gap-1.5 sm:gap-2 pt-2">
        {hours.map((hour, idx) => {
          const heightPct = Math.max(12, Math.round((hour.scan_count / maxVal) * 100));

          return (
            <div
              key={hour.hour_utc || idx}
              className="group relative flex flex-col items-center justify-end p-2 rounded-xl border border-[var(--border-subtle)] hover:border-[var(--border-default)] bg-[var(--bg-elevated)]/50 hover:bg-[var(--bg-elevated)] transition-all cursor-pointer h-32"
              title={`${hour.hour_label} UTC: ${hour.scan_count} scan(s), ${hour.target_count} target(s)`}
            >
              {/* Count Badge on Top */}
              <span className="text-[11px] font-mono font-bold text-[var(--text-secondary)] mb-1">
                {hour.scan_count}
              </span>

              {/* Vertical Bar */}
              <div className="w-full flex-1 flex items-end justify-center px-1">
                <div
                  className={`w-full max-w-[16px] rounded-t-sm transition-all duration-300 ${barColors[hour.density] || 'bg-cyan-500'}`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>

              {/* Hour Label */}
              <span className="text-[10px] font-mono text-[var(--text-muted)] mt-2">
                {hour.hour_label.split(':')[0]}h
              </span>

              {/* Hover Tooltip Popover */}
              <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col items-center z-50 pointer-events-none">
                <div className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] shadow-lg text-[11px] font-mono text-[var(--text-primary)] whitespace-nowrap space-y-0.5">
                  <div className="font-bold text-amber-500">{hour.hour_label} UTC</div>
                  <div>{hour.scan_count} scan{hour.scan_count !== 1 ? 's' : ''}</div>
                  <div className="text-[var(--text-muted)]">{hour.target_count} target{hour.target_count !== 1 ? 's' : ''}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
