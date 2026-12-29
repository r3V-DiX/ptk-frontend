'use client';

import React, { useEffect, useRef } from 'react';
import { Search, X, LayoutGrid, List } from 'lucide-react';
import { TS_SURFACES } from '../constants/theme';

interface ThreatStudioFilterBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  archetypeFilter: string;
  onArchetypeChange: (a: string) => void;
  statusFilter: string;
  onStatusChange: (s: string) => void;
  viewMode: 'grid' | 'table';
  onViewModeChange: (mode: 'grid' | 'table') => void;
  totalCount: number;
  filteredCount: number;
}

export function ThreatStudioFilterBar({
  searchQuery,
  onSearchChange,
  archetypeFilter,
  onArchetypeChange,
  statusFilter,
  onStatusChange,
  viewMode,
  onViewModeChange,
  totalCount,
  filteredCount,
}: ThreatStudioFilterBarProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Global hotkey '/' to focus search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {/* Search Input */}
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          ref={searchInputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search models, targets, archetypes... (/)"
          aria-label="Search threat models"
          className="h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-input)] pl-10 pr-16 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition-colors focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-subtle)]"
        />
        {searchQuery ? (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] focus:outline-hidden"
          >
            <X className="size-4" />
          </button>
        ) : (
          <kbd className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[11px] font-mono text-[var(--text-muted)]">
            /
          </kbd>
        )}
      </div>

      {/* Filter controls & View Toggle */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Archetype Selector */}
        <select
          value={archetypeFilter}
          onChange={(e) => onArchetypeChange(e.target.value)}
          aria-label="Filter by archetype"
          className={TS_SURFACES.select}
        >
          <option value="all">All Archetypes</option>
          <option value="three_tier_web">Three-Tier Web</option>
          <option value="cloud_native_microservices">Cloud-Native</option>
          <option value="iot_embedded_device">IoT &amp; Embedded</option>
          <option value="enterprise_corporate_ad">Enterprise AD</option>
        </select>

        {/* Scope / Draft Filter */}
        <select
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
          aria-label="Filter by scope or status"
          className={TS_SURFACES.select}
        >
          <option value="all">All Scopes</option>
          <option value="linked">Target Linked</option>
          <option value="unlinked">Unlinked</option>
          <option value="draft">Drafts Only</option>
          <option value="published">Published Baselines</option>
        </select>

        {/* View Mode Toggle */}
        <div
          role="group"
          aria-label="View mode toggle"
          className="inline-flex h-[34px] items-center rounded-[9px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5"
        >
          <button
            type="button"
            onClick={() => onViewModeChange('grid')}
            aria-label="Card grid view"
            aria-pressed={viewMode === 'grid'}
            className={`flex h-full items-center justify-center rounded-[7px] px-2.5 text-xs font-medium transition-all ${
              viewMode === 'grid'
                ? 'bg-[var(--bg-card)] text-[var(--accent-primary-text)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <LayoutGrid className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('table')}
            aria-label="Dense table view"
            aria-pressed={viewMode === 'table'}
            className={`flex h-full items-center justify-center rounded-[7px] px-2.5 text-xs font-medium transition-all ${
              viewMode === 'table'
                ? 'bg-[var(--bg-card)] text-[var(--accent-primary-text)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <List className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
