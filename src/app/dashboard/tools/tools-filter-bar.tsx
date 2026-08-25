'use client';
// src/app/dashboard/tools/tools-filter-bar.tsx
// Authoritative Pentoolkit V2 Tools Filter Toolbar

import React from 'react';
import { Search, X } from 'lucide-react';
import type { ToolEntry } from './tools-components';

export type FilterState = 'all' | 'active' | 'inactive' | 'configurable';

interface ToolsFilterBarProps {
  search: string;
  setSearch: (s: string) => void;
  statusFilter: FilterState;
  setStatusFilter: (f: FilterState) => void;
  categoryFilter: string;
  setCategoryFilter: (c: string) => void;
  categoryOrder: string[];
  categories?: Record<string, ToolEntry[]>;
  totalFilteredTools: number;
}

export function ToolsFilterBar({
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  categoryFilter,
  setCategoryFilter,
  categoryOrder,
  categories,
  totalFilteredTools,
}: ToolsFilterBarProps) {
  return (
    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-4 sm:p-5 shadow-xs flex flex-col gap-4">
      {/* Top row: Search + Status Filter Pills */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search input */}
        <div className="relative flex-1 max-w-lg w-full">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
            <Search size={16} />
          </div>
          <input
            id="tools-search-input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tools by name, port, CVE, or capability [Press '/' to focus]..."
            className="w-full h-11 pl-11 pr-10 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-indigo-500 text-xs sm:text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:text-xs placeholder:font-mono outline-none transition-all shadow-2xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-1 bg-transparent border-none"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Status filter pills */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs self-start md:self-auto overflow-x-auto max-w-full">
          {[
            { id: 'all', label: 'All' },
            { id: 'active', label: 'Active' },
            { id: 'configurable', label: 'Configurable' },
            { id: 'inactive', label: 'Inactive' },
          ].map((f) => {
            const isActive = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id as FilterState)}
                className={`inline-flex items-center gap-2 h-9 px-4 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer whitespace-nowrap border-none ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/60 bg-transparent'
                }`}
              >
                <span>{f.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom row: Category Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pt-3 border-t border-[var(--border-subtle)] pb-1 max-w-full">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-3.5 py-1.5 text-xs sm:text-[13px] font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap border ${
            categoryFilter === 'all'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-500/30'
              : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border-[var(--border-default)]'
          }`}
        >
          All Categories
        </button>

        {categoryOrder.map((cat) => {
          const count = categories?.[cat]?.length ?? 0;
          const isCatActive = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs sm:text-[13px] font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap border ${
                isCatActive
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-500/30'
                  : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border-[var(--border-default)]'
              }`}
            >
              <span>{cat}</span>
              {count > 0 && (
                <span
                  className={`text-[11px] font-mono font-bold px-1.5 py-0.2 rounded-md ${
                    isCatActive ? 'bg-white/20 text-white' : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
