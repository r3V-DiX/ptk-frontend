'use client';
// src/app/dashboard/scans/scans-header.tsx
// Authoritative Pentoolkit V2 Scans Page Header

import React from 'react';
import Link from 'next/link';
import { Radar, Play, RefreshCw } from 'lucide-react';
import { AddScheduleButton, buildAddScheduleHref } from '@/features/scheduled-scans/components/AddScheduleButton';

interface ScansHeaderProps {
  totalOperations: number;
  refreshing: boolean;
  onRefresh: () => void;
  /** Plays the one-time Add Schedule highlight. */
  schedulePulse?: boolean;
}

export function ScansHeader({
  totalOperations,
  refreshing,
  onRefresh,
  schedulePulse = false,
}: ScansHeaderProps) {
  return (
    <div className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] px-4 py-3.5 sm:px-5 sm:py-4 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
            <Radar size={16} strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] m-0">
                Vulnerability &amp; Security Scans
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[var(--text-secondary)]">
                <span className="size-1.5 rounded-full bg-indigo-500" />
                {totalOperations} Total Operation{totalOperations !== 1 ? 's' : ''}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0 truncate hidden sm:block">
              Automated DAST, network port auditing, sub-domain recon, and perimeter sweeps.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              strokeWidth={2.2}
              className={refreshing ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Refresh</span>
          </button>

          <AddScheduleButton href={buildAddScheduleHref({ kind: 'global' })} pulse={schedulePulse} />

          <Link
            href="/dashboard/scans/new"
            className="inline-flex items-center justify-center gap-1.5 h-8 px-3.5 text-xs font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-500 shadow-2xs transition-all cursor-pointer whitespace-nowrap no-underline"
          >
            <Play size={12} className="fill-current" />
            <span>New Scan</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
