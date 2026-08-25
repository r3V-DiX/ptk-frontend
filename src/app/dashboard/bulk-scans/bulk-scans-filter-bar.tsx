'use client';
// src/app/dashboard/bulk-scans/bulk-scans-filter-bar.tsx
// Authoritative Pentoolkit V2 Bulk Scans Search & Filter Toolbar

import React from 'react';
import { Search, X } from 'lucide-react';

export const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'running', label: 'Running' },
  { key: 'completed', label: 'Completed' },
  { key: 'failed', label: 'Failed' },
] as const;

interface BulkScansFilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  activeCount: number;
  completedCount: number;
  failedCount: number;
}

export function BulkScansFilterBar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  activeCount,
  completedCount,
  failedCount,
}: BulkScansFilterBarProps) {
  return (
    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
      {/* Search Input */}
      <div className="relative flex-1 max-w-lg w-full">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
          <Search size={16} />
        </div>
        <input
          type="text"
          placeholder="Search by parent target or batch ID..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full h-11 pl-11 pr-10 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-indigo-500 text-xs sm:text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:text-xs placeholder:font-mono outline-none transition-all shadow-2xs"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-1"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs self-start md:self-auto overflow-x-auto max-w-full">
        {FILTER_TABS.map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onStatusFilterChange(tab.key)}
              className={`inline-flex items-center gap-2 h-9 px-4 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/60'
              }`}
            >
              <span>{tab.label}</span>
              {tab.key !== 'all' && (
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                  }`}
                >
                  {tab.key === 'running'
                    ? activeCount
                    : tab.key === 'completed'
                    ? completedCount
                    : failedCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
