'use client';

/**
 * src/features/reports/components/ReportStatusBadge.tsx
 *
 * Badge for a logical report's `latest_status` — the backend's actual
 * report-generation lifecycle (QUEUED/RUNNING/READY/FAILED/BLOCKED), not
 * scan status. The old reports-row.tsx StatusBadge accepted scan-status
 * synonyms ("completed"/"in_progress"/etc.) that don't exist in this
 * backend enum; this is a fresh, purpose-built badge for the real values,
 * following the same dot+label visual pattern (established elsewhere in
 * this feature) rather than inventing a new badge style.
 */

import type { ReportStatus } from '../types';

const STATUS_CFG: Record<ReportStatus, { label: string; color: string; pulse?: boolean }> = {
  QUEUED:  { label: 'Queued',  color: 'var(--text-muted)' },
  RUNNING: { label: 'Running', color: 'var(--status-info)', pulse: true },
  READY:   { label: 'Ready',   color: 'var(--status-success)' },
  FAILED:  { label: 'Failed',  color: 'var(--sev-critical-dot)' },
  BLOCKED: { label: 'Blocked', color: 'var(--warning-text)' },
};

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  const cfg = STATUS_CFG[status] ?? { label: status, color: 'var(--text-muted)' };
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium" style={{ color: cfg.color }}>
      <span
        aria-hidden="true"
        className={`w-1.5 h-1.5 rounded-full ${cfg.pulse ? 'animate-pulse' : ''}`}
        style={{ backgroundColor: cfg.color }}
      />
      {cfg.label}
    </span>
  );
}
