'use client';
// src/app/dashboard/scans/scans-filter-toolbar.tsx
// Authoritative Pentoolkit V2 Scans Filter Toolbar

import React from 'react';
import { Search, X, CheckSquare } from 'lucide-react';
import type { ScanCategory } from '@/features/scans/components/scans-shared';

interface ScansFilterToolbarProps {
  search: string;
  filter: 'all' | ScanCategory;
  counts: { single: number; scheduled: number; bulk: number };
  total: number;
  onSearch: (v: string) => void;
  onFilter: (v: 'all' | ScanCategory) => void;
  isSelectionMode?: boolean;
  onToggleSelectionMode?: () => void;
}

type FilterKey = 'all' | ScanCategory;

export function ScansFilterToolbar({
  search,
  filter,
  counts,
  total,
  onSearch,
  onFilter,
  isSelectionMode,
  onToggleSelectionMode,
}: ScansFilterToolbarProps) {
  const typeFilters: { key: FilterKey; label: string; count: number }[] = [
    { key: 'all', label: 'All Operations', count: total },
    { key: 'single', label: 'Single Scans', count: counts.single },
    { key: 'bulk', label: 'Bulk Batches', count: counts.bulk },
    { key: 'scheduled', label: 'Scheduled', count: counts.scheduled },
  ];

  return (
    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
      {/* Search Input */}
      <div className="relative flex-1 max-w-lg w-full">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
          <Search size={16} />
        </div>
        <input
          id="scans-search-input"
          name="scansSearch"
          type="text"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onSearch('');
          }}
          placeholder="Search by target host, IP, or scan ID..."
          aria-label="Search by target or scan ID"
          className="w-full h-11 pl-11 pr-10 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-indigo-500 text-xs sm:text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:text-xs placeholder:font-mono outline-none transition-all shadow-2xs"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearch('')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-1"
            aria-label="Clear search"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Segmented Filter Pills & Selection Action */}
      <div className="flex items-center gap-2.5 self-start md:self-auto flex-wrap">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs overflow-x-auto max-w-full">
          {typeFilters.map((f) => {
            const isActive = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => onFilter(f.key)}
                className={`inline-flex items-center gap-2 h-9 px-4 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]'
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold ${
                    isActive
                      ? 'bg-white/25 text-white'
                      : 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-default)] shadow-2xs'
                  }`}
                >
                  {f.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Select Button above the table */}
        {onToggleSelectionMode && (
          <button
            type="button"
            onClick={onToggleSelectionMode}
            disabled={total === 0}
            className={`inline-flex items-center gap-2 h-11 px-4 rounded-xl border font-bold text-xs sm:text-sm transition-all duration-200 cursor-pointer shadow-2xs whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${
              isSelectionMode
                ? 'bg-indigo-600/15 border-indigo-500/40 text-indigo-400 hover:bg-indigo-600/20'
                : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border-[var(--border-default)] text-[var(--text-primary)]'
            }`}
            aria-label={isSelectionMode ? 'Cancel Selection' : 'Select Scans'}
            title={isSelectionMode ? 'Cancel Selection' : 'Select Scans'}
          >
            <CheckSquare size={16} className={isSelectionMode ? 'text-indigo-400' : 'text-[var(--text-muted)]'} />
            <span>{isSelectionMode ? 'Cancel' : 'Select'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
