'use client';
// src/features/reports/components/ReportsToolbar.tsx
// Authoritative Pentoolkit V2 Reports Search, Source Tabs, Filters & Sort Bar

import React, { useRef, useState, useEffect } from 'react';
import { Search, X, ChevronDown, ArrowUpDown, Check, FilePlus } from 'lucide-react';
import { ReportFilters } from './ReportFilters';
import { ActiveReportFilters } from './ActiveReportFilters';
import type {
  ReportsListQuery,
  ReportsListSort,
  ReportsSource,
  ReportFormat,
  ReportStatus,
} from '../types';

const SOURCE_TABS: { key: ReportsSource | 'all'; label: string }[] = [
  { key: 'all', label: 'All Reports' },
  { key: 'single_scan', label: 'Single Scans' },
  { key: 'scheduled', label: 'Scheduled' },
];

const SORT_OPTIONS: { key: ReportsListSort; label: string }[] = [
  { key: 'newest', label: 'Newest first' },
  { key: 'oldest', label: 'Oldest first' },
  { key: 'most_findings', label: 'Most findings' },
];

interface ReportsToolbarProps {
  searchInput: string;
  onSearchInputChange: (val: string) => void;
  query: Partial<ReportsListQuery>;
  onSourceChange: (source: ReportsSource | 'all') => void;
  onSortChange: (sort: ReportsListSort) => void;
  onApplyFilters: (filters: {
    status?: ReportStatus;
    format?: ReportFormat;
    dateFrom?: string;
    dateTo?: string;
  }) => void;
  onResetAdvancedFilters: () => void;
  onRemoveStatus: () => void;
  onRemoveFormat: () => void;
  onRemoveDate: () => void;
  activeAdvancedCount: number;
  onGenerateReport?: () => void;
}

export function ReportsToolbar({
  searchInput,
  onSearchInputChange,
  query,
  onSourceChange,
  onSortChange,
  onApplyFilters,
  onResetAdvancedFilters,
  onRemoveStatus,
  onRemoveFormat,
  onRemoveDate,
  activeAdvancedCount,
  onGenerateReport,
}: ReportsToolbarProps) {
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);
  const activeSource = query.source ?? 'all';

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-xl">
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
            <Search size={15} />
          </div>
          <input
            id="reports-search-input"
            name="reportsSearch"
            type="text"
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onSearchInputChange('');
            }}
            placeholder="Search reports, targets, or IDs..."
            aria-label="Search reports, targets, or IDs"
            className="w-full h-9 pl-9 pr-9 rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:text-xs placeholder:font-sans outline-none transition-all shadow-2xs"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchInputChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-0.5"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-between md:justify-end">
          {/* Source tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xs">
            {SOURCE_TABS.map((t) => {
              const isActive = activeSource === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => onSourceChange(t.key)}
                  className={`h-7 px-3 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Advanced Filters Popover */}
          <ReportFilters
            status={query.status}
            format={query.format}
            dateFrom={query.dateFrom}
            dateTo={query.dateTo}
            onApply={onApplyFilters}
            onReset={onResetAdvancedFilters}
            activeCount={activeAdvancedCount}
          />

          {/* Sort dropdown */}
          <div ref={sortRef} className="relative">
            <button
              type="button"
              onClick={() => setSortOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
            >
              <ArrowUpDown size={12} className="text-[var(--text-muted)]" />
              <span>{SORT_OPTIONS.find((o) => o.key === (query.sort ?? 'newest'))?.label}</span>
              <ChevronDown size={12} className="text-[var(--text-muted)]" />
            </button>

            {sortOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-44 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xl z-50 py-1.5 animate-fadeUp">
                {SORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      onSortChange(opt.key);
                      setSortOpen(false);
                    }}
                    className={`w-full px-3 py-1.5 text-left text-xs font-medium flex items-center justify-between transition-colors cursor-pointer border-none bg-transparent ${
                      (query.sort ?? 'newest') === opt.key
                        ? 'text-[var(--accent-primary)] font-bold bg-[var(--accent-subtle)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {(query.sort ?? 'newest') === opt.key && <Check size={13} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Primary Toolbar Action: Generate Report CTA */}
          {onGenerateReport && (
            <button
              type="button"
              onClick={onGenerateReport}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-bold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] transition-all duration-150 cursor-pointer shadow-md shadow-indigo-500/20 active:scale-[0.98] shrink-0"
              title="Generate a new executive or technical report"
            >
              <FilePlus size={14} strokeWidth={2.5} />
              <span>Generate Report</span>
            </button>
          )}
        </div>
      </div>

      {/* Removable Active Filter Chips */}
      <ActiveReportFilters
        status={query.status}
        format={query.format}
        dateFrom={query.dateFrom}
        dateTo={query.dateTo}
        onRemoveStatus={onRemoveStatus}
        onRemoveFormat={onRemoveFormat}
        onRemoveDate={onRemoveDate}
        onClearAll={onResetAdvancedFilters}
      />
    </div>
  );
}
