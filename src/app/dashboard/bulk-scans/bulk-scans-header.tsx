'use client';
// src/app/dashboard/bulk-scans/bulk-scans-header.tsx
// Authoritative Pentoolkit V2 Bulk Scans Header

import React from 'react';
import Link from 'next/link';
import { Layers3, Play, RefreshCw } from 'lucide-react';

interface BulkScansHeaderProps {
  total: number;
  activeCount: number;
  loading: boolean;
  onRefresh: () => void;
}

export function BulkScansHeader({
  total,
  activeCount,
  loading,
  onRefresh,
}: BulkScansHeaderProps) {
  return (
    <div className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] px-4 py-3.5 sm:px-5 sm:py-4 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
            <Layers3 size={16} strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] m-0">
                Bulk Multi-Target Scans
              </h1>
              {activeCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 font-mono shadow-2xs">
                  <span className="size-1.5 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50 animate-pulse" />
                  {activeCount} Active Batch{activeCount !== 1 ? 'es' : ''}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[var(--text-secondary)]">
                  <span className="size-1.5 rounded-full bg-indigo-500" />
                  {total} Total Batch{total !== 1 ? 'es' : ''}
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0 truncate hidden sm:block">
              Execute distributed multi-target sweeps, paste batch CIDR ranges, and analyze unified severity posture.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              strokeWidth={2.2}
              className={loading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Refresh</span>
          </button>

          <Link
            href="/dashboard/scans/new?mode=bulk"
            className="inline-flex items-center justify-center gap-1.5 h-8 px-3.5 text-xs font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-500 shadow-2xs transition-all cursor-pointer whitespace-nowrap no-underline"
          >
            <Play size={12} className="fill-current" />
            <span>New Bulk Scan</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
