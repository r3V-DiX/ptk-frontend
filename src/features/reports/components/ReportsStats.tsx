'use client';

/**
 * src/features/reports/components/ReportsStats.tsx
 *
 * Four summary/stat cards for the Reports page (Chunk 4), backed by
 * GET /api/v2/reports/summary. Presentational — the page calls
 * useReportsSummary() once and passes the result down as props, the same
 * "page owns data, children are presentational" convention already used
 * by this feature (ReportRow receives report/downloading/onDownload as
 * props rather than self-fetching). This also lets the page compose one
 * Refresh action that refreshes both this section and the legacy list
 * below it, without either component needing to know about the other.
 *
 * Every number comes directly from the backend response — nothing here
 * recomputes totals, findings counts, or severity breakdowns client-side
 * (see the Chunk 2B report for why: duplicate Report rows per scan make
 * naive client-side aggregation double-count).
 *
 * Loading: four skeleton cards sized to match the real cards exactly, so
 * no layout shift occurs when data arrives — never renders "0 / 0 / 0 / 0",
 * which would visually imply real (zero) data rather than "not loaded yet".
 * Refreshing: existing data stays visible; no skeleton flash.
 * Error: a compact inline card with a Retry action — never a full-page
 * error, and the reports list below this section keeps working regardless.
 */

import { FileText, CalendarCheck, Bug, ShieldAlert, AlertTriangle } from 'lucide-react';
import type { ReportsSummary } from '../types';
import { ReportStatCard, ReportStatCardSkeleton } from './ReportStatCard';

const GRID_CLASSES = 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4';

export interface ReportsStatsProps {
  summary: ReportsSummary | undefined;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
}

export function ReportsStats({ summary, isLoading, error, onRetry }: ReportsStatsProps) {
  if (isLoading) {
    return (
      <div className={GRID_CLASSES} aria-busy="true" aria-label="Loading report analytics">
        {Array.from({ length: 4 }).map((_, i) => (
          <ReportStatCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
          <AlertTriangle size={16} className="text-[var(--sev-medium-text)] shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-medium">Unable to load report analytics.</span>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center h-8 px-3 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer shrink-0"
        >
          Retry
        </button>
      </div>
    );
  }

  const hasCriticalHigh = summary.critical_high > 0;

  return (
    <div className={GRID_CLASSES}>
      <ReportStatCard
        label="Total Reports"
        value={summary.total_reports}
        icon={FileText}
        secondary="Scans with a generated report"
      />

      <ReportStatCard
        label="Generated This Month"
        value={summary.generated_this_month}
        icon={CalendarCheck}
        secondary={`${summary.generated_previous_month.toLocaleString()} last month`}
      />

      <ReportStatCard
        label="Findings Reported"
        value={summary.total_findings}
        icon={Bug}
        format={(n) => n.toLocaleString()}
        secondary="Across all generated reports"
      />

      <ReportStatCard
        label="Critical / High"
        value={summary.critical_high}
        icon={ShieldAlert}
        format={(n) => n.toLocaleString()}
        accentColor={hasCriticalHigh ? 'var(--sev-critical)' : undefined}
        accentBg={hasCriticalHigh ? 'var(--sev-critical-bg)' : undefined}
        secondary={
          <>
            <span className="text-[var(--sev-critical-text)] font-semibold">
              {summary.severity.critical.toLocaleString()} Critical
            </span>
            {' · '}
            <span className="text-[var(--sev-high-text)] font-semibold">
              {summary.severity.high.toLocaleString()} High
            </span>
          </>
        }
      />
    </div>
  );
}
