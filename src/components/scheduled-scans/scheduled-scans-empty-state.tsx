'use client';
// src/components/scheduled-scans/scheduled-scans-empty-state.tsx
// Authoritative Pentoolkit V2 Scheduled Scans Empty State

import React from 'react';
import Link from 'next/link';
import { CalendarClock, Plus } from 'lucide-react';

interface ScheduledScansEmptyStateProps {
  hasFilters: boolean;
  onClearFilters: () => void;
  newScheduleHref?: string;
}

export function ScheduledScansEmptyState({
  hasFilters,
  onClearFilters,
  newScheduleHref = '/dashboard/scheduled-scans/new',
}: ScheduledScansEmptyStateProps) {
  if (hasFilters) {
    return (
      <div className="p-12 sm:p-16 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col items-center justify-center text-center gap-3">
        <p className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
          No scheduled scans match your active filters
        </p>
        <p className="text-xs sm:text-sm text-[var(--text-muted)] m-0">
          Try adjusting your search criteria or resetting frequency and tool filters.
        </p>
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-2 px-5 py-2.5 text-xs sm:text-sm font-bold rounded-xl text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 cursor-pointer transition-all shadow-md shadow-indigo-500/20"
        >
          Clear All Filters
        </button>
      </div>
    );
  }

  return (
    <div className="p-12 sm:p-16 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col items-center justify-center text-center gap-4">
      <div className="size-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shadow-xs mb-1">
        <CalendarClock size={32} strokeWidth={2.2} />
      </div>
      <div>
        <h3 className="text-lg sm:text-xl font-black text-[var(--text-primary)] m-0 mb-1.5">
          No Scheduled Scans Configured
        </h3>
        <p className="text-xs sm:text-sm text-[var(--text-muted)] m-0 max-w-md leading-relaxed">
          Automate continuous attack surface audits on a recurring hourly, daily, or weekly cron schedule.
        </p>
      </div>
      <Link
        href={newScheduleHref}
        className="inline-flex items-center gap-2 px-6 py-3 text-xs sm:text-sm font-bold rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white transition-all no-underline shadow-md shadow-indigo-500/20 cursor-pointer mt-2"
      >
        <Plus size={16} strokeWidth={2.5} />
        <span>Create First Schedule</span>
      </Link>
    </div>
  );
}
