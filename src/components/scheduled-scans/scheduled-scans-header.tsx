'use client';
// src/components/scheduled-scans/scheduled-scans-header.tsx
// Authoritative Pentoolkit V2 Scheduled Scans Header

import React from 'react';
import Link from 'next/link';
import { CalendarClock, Plus, RefreshCw } from 'lucide-react';

interface ScheduledScansHeaderProps {
  total: number;
  activeCount: number;
  pausedCount: number;
  loading: boolean;
  onRefresh: () => void;
}

export function ScheduledScansHeader({
  total,
  activeCount,
  pausedCount,
  loading,
  onRefresh,
}: ScheduledScansHeaderProps) {
  return (
    <div className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] px-4 py-3.5 sm:px-5 sm:py-4 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
            <CalendarClock size={16} strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] m-0">
                Scheduled Scans
              </h1>
              {total > 0 ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[var(--text-secondary)]">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  {activeCount} Active · {pausedCount} Paused
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[var(--text-secondary)]">
                  <span className="size-1.5 rounded-full bg-indigo-500" />
                  0 Schedules
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0 truncate hidden sm:block">
              Automate continuous attack surface audits on recurring hourly, daily, or weekly cron cadences.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs disabled:opacity-50"
            title="Refresh schedules"
          >
            <RefreshCw
              size={13}
              strokeWidth={2.2}
              className={loading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Refresh</span>
          </button>

          <Link
            href="/dashboard/scheduled-scans/new"
            className="inline-flex items-center justify-center gap-1.5 h-8 px-3.5 text-xs font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-500 shadow-2xs transition-all cursor-pointer whitespace-nowrap no-underline"
          >
            <Plus size={13} strokeWidth={2.5} />
            <span>New Schedule</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
