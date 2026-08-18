'use client';
// src/features/scans/components/ScansFilterBar.tsx

import React from 'react';
import { Search, X } from 'lucide-react';
import type { ScanCategory } from './scans-shared';

interface Props {
  search: string;
  filter: 'all' | ScanCategory;
  counts: { single: number; scheduled: number; bulk: number };
  total: number;
  onSearch: (v: string) => void;
  onFilter: (v: 'all' | ScanCategory) => void;
}

type FilterKey = 'all' | ScanCategory;

export default function ScansFilterBar({ search, filter, counts, total, onSearch, onFilter }: Props) {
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
        <div className="absolute left-3.5 top-3 text-[var(--text-muted)] pointer-events-none">
          <Search size={15} />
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
          className="w-full h-10 pl-10 pr-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors shadow-2xs"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearch('')}
            className="absolute right-3 top-3 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label="Clear search"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Segmented Filter Pills */}
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs self-start md:self-auto overflow-x-auto max-w-full">
        {typeFilters.map((f) => {
          const isActive = filter === f.key;
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => onFilter(f.key)}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-md shadow-[var(--accent-primary)]/20'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/60'
              }`}
            >
              <span>{f.label}</span>
              <span
                className={`px-2 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                }`}
              >
                {f.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
