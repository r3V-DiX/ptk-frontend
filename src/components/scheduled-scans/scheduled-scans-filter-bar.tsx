'use client';
// src/components/scheduled-scans/scheduled-scans-filter-bar.tsx
// Authoritative Pentoolkit V2 Scheduled Scans Filter Toolbar

import React from 'react';
import { Search, X, ChevronDown } from 'lucide-react';
import { getToolDisplayName } from '@/lib/config/tools';

export type StatusFilter = 'all' | 'active' | 'paused';
export type FreqFilter = 'all' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'custom';

interface ScheduledScansFilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (val: StatusFilter) => void;
  freqFilter: FreqFilter;
  onFreqFilterChange: (val: FreqFilter) => void;
  toolFilter: string;
  onToolFilterChange: (val: string) => void;
  allTools: string[];
  total: number;
  activeCount: number;
  pausedCount: number;
  filteredCount: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export function ScheduledScansFilterBar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  freqFilter,
  onFreqFilterChange,
  toolFilter,
  onToolFilterChange,
  allTools,
  total,
  activeCount,
  pausedCount,
  filteredCount,
  hasActiveFilters,
  onClearFilters,
}: ScheduledScansFilterBarProps) {
  return (
    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="flex items-center gap-3 flex-wrap flex-1 min-w-[300px]">
        {/* Elevated Search Input */}
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search target hostname or label…"
            className="w-full h-11 pl-11 pr-10 text-xs sm:text-sm rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-indigo-500 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono outline-none transition-all shadow-2xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] bg-transparent border-none p-1 cursor-pointer"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Segmented Status Tabs with Counts */}
        <div className="inline-flex p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs">
          {[
            { key: 'all', label: 'All', count: total },
            { key: 'active', label: 'Active', count: activeCount },
            { key: 'paused', label: 'Paused', count: pausedCount },
          ].map((tab) => {
            const isActive = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onStatusFilterChange(tab.key as StatusFilter)}
                className={`inline-flex items-center gap-2 h-9 px-4 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer whitespace-nowrap border-none ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/60 bg-transparent'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-mono font-bold ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Frequency Select */}
        <div className="relative">
          <select
            value={freqFilter}
            onChange={(e) => onFreqFilterChange(e.target.value as FreqFilter)}
            className="appearance-none h-11 pl-4 pr-9 text-xs sm:text-sm font-semibold rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-indigo-500 text-[var(--text-secondary)] focus:text-[var(--text-primary)] focus:outline-none cursor-pointer font-sans transition-all shadow-2xs"
          >
            <option value="all">All Frequencies</option>
            <option value="hourly">Hourly</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="custom">Custom Cron</option>
          </select>
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--text-muted)]">
            <ChevronDown size={15} />
          </div>
        </div>

        {/* Tool Select */}
        {allTools.length > 0 && (
          <div className="relative">
            <select
              value={toolFilter}
              onChange={(e) => onToolFilterChange(e.target.value)}
              className="appearance-none h-11 pl-4 pr-9 text-xs sm:text-sm font-semibold rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-indigo-500 text-[var(--text-secondary)] focus:text-[var(--text-primary)] focus:outline-none cursor-pointer font-sans transition-all shadow-2xs"
            >
              <option value="all">All Tool Engines</option>
              {allTools.map((t) => (
                <option key={t} value={t}>
                  {getToolDisplayName(t)}
                </option>
              ))}
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--text-muted)]">
              <ChevronDown size={15} />
            </div>
          </div>
        )}
      </div>

      {/* Filter Result Counter & Reset */}
      {hasActiveFilters && (
        <div className="flex items-center gap-3 ml-auto shrink-0">
          <span className="text-xs sm:text-sm text-[var(--text-muted)] font-medium">
            Showing <strong className="text-[var(--text-primary)] font-mono">{filteredCount}</strong> of {total}
          </span>
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold rounded-xl text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 cursor-pointer transition-all shadow-2xs"
          >
            <X size={14} />
            <span>Clear Filters</span>
          </button>
        </div>
      )}
    </div>
  );
}
