'use client';
// src/app/dashboard/scans/scans-table-container.tsx
// Authoritative Pentoolkit V2 Scans Table Container & Launchpads

import React from 'react';
import Link from 'next/link';
import { Radar, Sparkles, Terminal, Layers, ArrowRight, Trash2, X } from 'lucide-react';
import ScanRow from '@/features/scans/components/ScanRow';
import { SkeletonRow, ScanCheckbox } from '@/features/scans/components/ScanBadges';
import { TABLE_COLS, TABLE_SELECT_COLS, type UnifiedScan } from '@/features/scans/components/scans-shared';
import { staggerIn as libStaggerIn } from '@/lib/animations';

interface ScansTableContainerProps {
  loading: boolean;
  loadError: string;
  filtered: UnifiedScan[];
  hasFilters: boolean;
  hasMore: boolean;
  loadingMore: boolean;
  totalOperations: number;
  remainingCount: number;
  onClearFilters: () => void;
  onLoadMore: () => void;
  onDelete: (key: string, isBulk: boolean) => void;
  isSelectionMode?: boolean;
  selectedKeys?: Set<string>;
  selectedCount?: number;
  allSelected?: boolean;
  someSelected?: boolean;
  onToggleSelect?: (key: string) => void;
  onToggleSelectAll?: () => void;
  onCancelSelection?: () => void;
  onDeleteSelected?: () => void;
}

export function ScansTableContainer({
  loading,
  loadError,
  filtered,
  hasFilters,
  hasMore,
  loadingMore,
  totalOperations,
  remainingCount,
  onClearFilters,
  onLoadMore,
  onDelete,
  isSelectionMode = false,
  selectedKeys,
  selectedCount = 0,
  allSelected = false,
  someSelected = false,
  onToggleSelect,
  onToggleSelectAll,
  onCancelSelection,
  onDeleteSelected,
}: ScansTableContainerProps) {
  return (
    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
      {/* Bulk Selection Action Bar */}
      {isSelectionMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
          {/* Left: Select All / Deselect All + Count */}
          <div className="flex items-center gap-3">
            <ScanCheckbox
              checked={Boolean(allSelected)}
              indeterminate={Boolean(someSelected && !allSelected)}
              label={allSelected ? 'Deselect all scans' : 'Select all scans'}
              onChange={onToggleSelectAll || (() => {})}
            />
            <button
              type="button"
              onClick={onToggleSelectAll}
              className="text-xs sm:text-sm font-bold text-[var(--text-primary)] hover:text-indigo-400 transition-colors cursor-pointer bg-transparent border-none p-0"
            >
              {allSelected ? 'Deselect All' : 'Select All'}
            </button>
            <span className="text-[var(--border-strong)] text-xs">·</span>
            <span className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)] font-mono">{selectedCount}</strong> of{' '}
              <span className="font-mono">{filtered.length}</span> selected
            </span>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2.5">
            {selectedCount > 0 && (
              <button
                type="button"
                onClick={onDeleteSelected}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 transition-all cursor-pointer shadow-2xs"
              >
                <Trash2 size={14} />
                <span>Delete Selected ({selectedCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={onCancelSelection}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
            >
              <X size={14} />
              <span>Cancel Selection</span>
            </button>
          </div>
        </div>
      )}

      {/* Table header — desktop */}
      <div
        className="scans-table-header hidden md:grid items-center gap-4 px-6 py-3.5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]"
        style={{ gridTemplateColumns: isSelectionMode ? TABLE_SELECT_COLS : TABLE_COLS }}
      >
        {isSelectionMode && (
          <div className="flex items-center justify-center">
            <ScanCheckbox
              checked={Boolean(allSelected)}
              indeterminate={Boolean(someSelected && !allSelected)}
              label={allSelected ? 'Deselect all' : 'Select all'}
              onChange={onToggleSelectAll || (() => {})}
            />
          </div>
        )}
        {['TARGET', 'TYPE', 'STATUS', 'TOOLS', 'FINDINGS', 'STARTED', ''].map((h, i) => (
          <div key={i} className="text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
            {h}
          </div>
        ))}
      </div>

      {/* Loading skeleton */}
      {loading &&
        Array.from({ length: 6 }).map((_, i) => (
          <div key={i} style={libStaggerIn(i, 'fade-in', 40)}>
            <SkeletonRow />
          </div>
        ))}

      {/* Empty state — Full Width Security Launchpad */}
      {!loading && !loadError && filtered.length === 0 && (
        <div className="p-8 sm:p-12 flex flex-col items-center justify-center text-center">
          <div className="size-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mb-5 shadow-xs">
            <Radar size={32} strokeWidth={2.2} />
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
            {hasFilters ? 'No Matching Scans Found' : 'No Security Scans Executed Yet'}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 max-w-lg mx-auto leading-relaxed">
            {hasFilters
              ? 'No execution history matches your search keyword or selected category filter. Try clearing filters.'
              : 'Launch an automated vulnerability audit against your configured targets, domain perimeters, or web applications.'}
          </p>

          {!hasFilters && (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-4xl text-left">
              <Link
                href="/dashboard/scans/new?preset=quick"
                className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-indigo-500 transition-all cursor-pointer group shadow-2xs no-underline block"
              >
                <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-indigo-400 w-fit mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                  <Sparkles size={20} />
                </div>
                <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 group-hover:text-indigo-400 transition-colors">
                  Quick Vulnerability Scan
                </h3>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed">
                  Fast perimeter check with essential port auditing, SSL/TLS analysis, and security header checks.
                </p>
                <span className="text-xs sm:text-sm font-bold text-indigo-400 inline-flex items-center gap-1.5 mt-4">
                  <span>Start Quick Scan</span>
                  <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>

              <Link
                href="/dashboard/scans/new?preset=full"
                className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-indigo-500 transition-all cursor-pointer group shadow-2xs no-underline block"
              >
                <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-amber-400 w-fit mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                  <Terminal size={20} />
                </div>
                <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 group-hover:text-indigo-400 transition-colors">
                  Comprehensive Deep Audit
                </h3>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed">
                  Full multi-module DAST scan including CVE scanning, SQLi, XSS heuristics, and API fuzzing.
                </p>
                <span className="text-xs sm:text-sm font-bold text-indigo-400 inline-flex items-center gap-1.5 mt-4">
                  <span>Launch Full Audit</span>
                  <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>

              <Link
                href="/dashboard/scans/new?type=bulk"
                className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-indigo-500 transition-all cursor-pointer group shadow-2xs no-underline block"
              >
                <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-emerald-400 w-fit mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                  <Layers size={20} />
                </div>
                <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 group-hover:text-indigo-400 transition-colors">
                  Bulk Perimeter Sweep
                </h3>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed">
                  Concurrently audit up to hundreds of subnets, root domains, or external perimeter endpoints.
                </p>
                <span className="text-xs sm:text-sm font-bold text-indigo-400 inline-flex items-center gap-1.5 mt-4">
                  <span>Run Bulk Sweep</span>
                  <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>
            </div>
          )}

          {hasFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-6 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer shadow-2xs"
            >
              Clear All Search &amp; Category Filters
            </button>
          )}
        </div>
      )}

      {/* Table Rows */}
      {!loading &&
        filtered.map((item, idx) => (
          <div key={item.key} style={libStaggerIn(idx, 'slide-up', 25)}>
            <ScanRow
              item={item}
              onDelete={onDelete}
              isLast={idx === filtered.length - 1}
              isSelectionMode={isSelectionMode}
              isSelected={selectedKeys?.has(item.key)}
              onToggleSelect={onToggleSelect}
            />
          </div>
        ))}

      {/* Load more button */}
      {!loading && hasMore && (
        <div className="border-t border-[var(--border-subtle)] p-4 sm:p-5 flex flex-col items-center gap-2">
          {hasFilters && (
            <p className="m-0 text-xs text-[var(--text-muted)]">
              Showing {filtered.length} of {totalOperations} total — load more to search all scans
            </p>
          )}
          <button
            type="button"
            onClick={onLoadMore}
            disabled={loadingMore}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs disabled:opacity-60"
          >
            {loadingMore ? (
              <>
                <div className="size-3.5 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin" />
                <span>Loading…</span>
              </>
            ) : (
              <span>Load more · {remainingCount} remaining</span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
