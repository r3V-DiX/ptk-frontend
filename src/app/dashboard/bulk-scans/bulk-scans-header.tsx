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
    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3.5">
            <div className="size-12 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Layers3 size={24} strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-[30px] font-black tracking-tight text-[var(--text-primary)] m-0 flex items-center gap-3 flex-wrap">
                <span>Bulk Multi-Target Scans</span>
                {activeCount > 0 ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
                    <span className="size-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50 animate-pulse" />
                    {activeCount} Active Batch{activeCount !== 1 ? 'es' : ''}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-2xs">
                    <span className="size-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                    {total} Total Batch{total !== 1 ? 'es' : ''}
                  </span>
                )}
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-[14.5px] text-[var(--text-muted)] mt-1 m-0 leading-relaxed max-w-2xl">
            Execute distributed multi-target sweeps, paste batch CIDR ranges, and analyze unified severity posture.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto flex-shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs disabled:opacity-50"
          >
            <RefreshCw size={15} strokeWidth={2.2} className={loading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'} />
            <span>Refresh</span>
          </button>

          <Link
            href="/dashboard/scans/new?mode=bulk"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold rounded-xl text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-md shadow-indigo-500/20 transition-all cursor-pointer whitespace-nowrap no-underline"
          >
            <Play size={15} className="fill-current" />
            <span>New Bulk Batch</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
