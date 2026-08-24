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
}

export function ReportsHeader({ onRefresh, isRefreshing, onGenerateReport }: ReportsHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] m-0">
          Reports
        </h1>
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
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer disabled:opacity-50 shadow-2xs"
        >
          <RefreshCw size={13} className={isRefreshing ? 'animate-spin' : ''} aria-hidden="true" />
          <span>Refresh</span>
        </button>

        {onGenerateReport && (
          <button
            type="button"
            onClick={onGenerateReport}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-bold bg-[var(--bg-card)] hover:bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] hover:border-[var(--accent-primary)] transition-all cursor-pointer shadow-2xs"
          >
            <FilePlus size={14} aria-hidden="true" />
            <span>Generate Report</span>
          </button>
        )}

        <Link
          href="/dashboard/scans/new"
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white transition-colors cursor-pointer no-underline shadow-2xs"
        >
          <Play size={12} className="fill-current" aria-hidden="true" />
          <span>New Scan</span>
        </Link>
      </div>
    </div>
  );
}
