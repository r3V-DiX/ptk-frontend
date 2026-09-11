'use client';

/**
 * src/features/reports/components/ReportsHeader.tsx
 *
 * Reports page header (Chunk 4) — title/subtitle + Refresh/New Scan
 * actions. Markup and behavior are carried over verbatim from the old
 * page.tsx header (same classes, same "New Scan" href) so this is a
 * structural extraction, not a visual redesign of the header itself.
 */

import Link from 'next/link';
import { RefreshCw, Play, FilePlus } from 'lucide-react';

export interface ReportsHeaderProps {
  onRefresh: () => void;
  isRefreshing: boolean;
  onGenerateReport?: () => void;
  isLive?: boolean;
}

export function ReportsHeader({ onRefresh, isRefreshing, onGenerateReport, isLive }: ReportsHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] m-0">
            Reports
          </h1>
          {isLive !== undefined && (
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium transition-colors ${
                isLive
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                  : 'bg-zinc-500/10 text-zinc-500 border border-zinc-500/20'
              }`}
              title={isLive ? 'Real-time WebSocket connected' : 'WebSocket offline (polling fallback active)'}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isLive ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-400'
                }`}
              />
              {isLive ? 'Live' : 'Offline'}
            </span>
          )}
        </div>
        <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 m-0">
          Security assessment reports and generated deliverables.
        </p>
      </div>

      <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          aria-label="Refresh reports and analytics"
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer disabled:opacity-50 shadow-2xs"
        >
          <RefreshCw size={13} className={isRefreshing ? 'animate-spin' : ''} aria-hidden="true" />
          <span>Refresh</span>
        </button>

        <Link
          href="/dashboard/scans/new"
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer no-underline shadow-2xs"
        >
          <Play size={12} className="fill-current text-[var(--text-muted)]" aria-hidden="true" />
          <span>New Scan</span>
        </Link>

        {onGenerateReport && (
          <button
            type="button"
            onClick={onGenerateReport}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white transition-all duration-150 cursor-pointer shadow-md shadow-indigo-500/20 active:scale-[0.98]"
          >
            <FilePlus size={14} aria-hidden="true" />
            <span>Generate Report</span>
          </button>
        )}
      </div>
    </div>
  );
}
