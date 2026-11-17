'use client';

import React from 'react';
import { Calendar } from 'lucide-react';
import { cn } from '@/lib/cn';

interface ScheduledScanForecastCardProps {
  upcomingRuns?: string[] | null;
}

function getRelativeTime(isoString: string): string {
  try {
    const target = new Date(isoString).getTime();
    const now = Date.now();
    const diffMs = target - now;
    if (diffMs < 0) return 'Just passed';
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) return `in ${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `in ${hours}h`;
    const days = Math.floor(hours / 24);
    return `in ${days}d`;
  } catch {
    return '';
  }
}

export function ScheduledScanForecastCard({ upcomingRuns }: ScheduledScanForecastCardProps) {
  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
      <div className="p-4 sm:p-4.5 border-b border-[var(--border-subtle)] flex items-center gap-2.5">
        <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
          <Calendar size={15} />
        </div>
        <div>
          <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
            Upcoming Recurrence Forecast
          </h3>
          <p className="text-[11px] text-[var(--text-secondary)] m-0 mt-0.5">
            Estimated automated dispatches according to cron cadence
          </p>
        </div>
      </div>

      <div className="p-4 sm:p-4.5 space-y-2">
        {upcomingRuns && upcomingRuns.length > 0 ? (
          upcomingRuns.map((runIso, idx) => {
            const runDate = new Date(runIso);
            const isFirst = idx === 0;
            const rel = getRelativeTime(runIso);

            return (
              <div
                key={runIso}
                className={cn(
                  'p-2.5 rounded-lg border flex items-center justify-between gap-2 text-xs font-mono transition',
                  isFirst
                    ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300'
                    : 'bg-[var(--bg-elevated)]/40 border-[var(--border-subtle)] text-[var(--text-secondary)]'
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={cn(
                      'size-1.5 rounded-full shrink-0',
                      isFirst ? 'bg-indigo-400 animate-pulse' : 'bg-[var(--text-muted)]'
                    )}
                  />
                  <span className="font-semibold truncate">
                    {isFirst ? 'Next: ' : `#${idx + 1}: `}
                    {runDate.toLocaleDateString(undefined, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  {rel && (
                    <span className="text-[10px] text-[var(--text-muted)]">
                      ({rel})
                    </span>
                  )}
                </div>

                <span className="font-bold text-[var(--text-primary)] shrink-0">
                  {runDate.toLocaleTimeString(undefined, {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            );
          })
        ) : (
          <p className="text-xs text-[var(--text-muted)] text-center py-3 m-0">
            No upcoming runs calculated. Schedule may be paused.
          </p>
        )}
      </div>
    </div>
  );
}
