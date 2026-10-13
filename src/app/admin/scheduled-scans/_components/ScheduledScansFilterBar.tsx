'use client';

import React from 'react';
import { Search } from 'lucide-react';

export interface ScheduledScansFilterBarProps {
  activeFilter: 'ALL' | 'ACTIVE' | 'PAUSED';
  setActiveFilter: (filter: 'ALL' | 'ACTIVE' | 'PAUSED') => void;
  search: string;
  setSearch: (search: string) => void;
}

export function ScheduledScansFilterBar({
  activeFilter,
  setActiveFilter,
  search,
  setSearch,
}: ScheduledScansFilterBarProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h2 id="fleet-table-title" className="text-lg font-bold text-[var(--text-primary)] m-0">
          Fleet Schedules Directory
        </h2>
        <p className="text-xs text-[var(--text-muted)] m-0">
          Cross-organization scan schedules, recurrence intervals, bulk targets, and emergency overrides.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {/* Active / Paused Filter Buttons */}
        <div className="flex items-center bg-[var(--bg-elevated)] p-1 rounded-xl border border-[var(--border-default)] shadow-2xs">
          {(['ALL', 'ACTIVE', 'PAUSED'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activeFilter === filter
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {filter === 'ALL' ? 'All Schedules' : filter === 'ACTIVE' ? 'Active Only' : 'Paused Only'}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative min-w-[240px] sm:min-w-[280px]">
          <Search
            size={14}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search target, tool, user, or org ID..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-amber-500/50 shadow-2xs"
          />
        </div>
      </div>
    </div>
  );
}
