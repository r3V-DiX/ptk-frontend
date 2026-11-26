'use client';

import React from 'react';
import { ShieldAlert, ArrowUpRight } from 'lucide-react';
import { PlatformScheduledScanItem } from '@/features/platform-admin/types';

export interface ConsecutiveFailureItem {
  schedule_id: string;
  target: string;
  failure_count: number;
  last_error: string;
  tools: string[];
}

export interface ScheduledScansConsecutiveFailuresBannerProps {
  failures?: ConsecutiveFailureItem[];
  items: PlatformScheduledScanItem[];
  onInspect: (scan: PlatformScheduledScanItem) => void;
}

export function ScheduledScansConsecutiveFailuresBanner({
  failures,
  items,
  onInspect,
}: ScheduledScansConsecutiveFailuresBannerProps) {
  if (!failures || failures.length === 0) return null;

  return (
    <div className="w-full rounded-2xl border border-rose-200 bg-rose-50 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-xl bg-rose-100 text-rose-700 border border-rose-200 flex items-center justify-center shrink-0">
            <ShieldAlert size={20} strokeWidth={2.2} />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-rose-900 m-0 flex items-center gap-2">
              <span>Action Required: {failures.length} Recurring Scan(s) Failing Consecutively</span>
            </h3>
            <p className="text-xs text-rose-800 font-mono m-0 mt-0.5">
              These schedules have failed 3+ times consecutively due to dead targets, authentication issues, or scanner timeouts.
            </p>
          </div>
        </div>
        <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-300 self-start sm:self-auto">
          HIGH PRIORITY
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
        {failures.map((f) => (
          <div
            key={f.schedule_id}
            className="p-4 rounded-xl border border-rose-200 bg-white hover:shadow-xs transition-all flex flex-col justify-between space-y-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[var(--text-primary)] truncate max-w-[200px]" title={f.target}>
                  {f.target}
                </span>
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                  {f.failure_count}× FAILED
                </span>
              </div>
              <p className="text-xs font-mono text-[var(--text-muted)] line-clamp-2 mt-2 bg-[var(--bg-elevated)] p-2 rounded-lg border border-[var(--border-subtle)]" title={f.last_error}>
                {f.last_error}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex items-center gap-1.5 flex-wrap">
                {f.tools.slice(0, 2).map((tool) => (
                  <span key={tool} className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                    {tool}
                  </span>
                ))}
                {f.tools.length > 2 && (
                  <span className="text-[10px] font-mono text-[var(--text-muted)]">+{f.tools.length - 2}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  const match = items.find((s) => s.id === f.schedule_id);
                  if (match) {
                    onInspect(match);
                  }
                }}
                className="text-xs font-bold text-rose-700 hover:text-rose-800 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <span>Inspect</span>
                <ArrowUpRight size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
