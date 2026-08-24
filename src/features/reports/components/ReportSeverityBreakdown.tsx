'use client';

/**
 * src/features/reports/components/ReportSeverityBreakdown.tsx
 *
 * Compact per-row severity breakdown (Chunk 5). Reuses the existing
 * SEVERITY_ORDER/SEVERITY_CFG color map from the report detail page
 * (src/app/dashboard/reports/[id]/report-components.tsx) rather than
 * declaring a third independent severity color map — that file already
 * defines the canonical critical/high/medium/low/info tokens+labels this
 * product uses, and Phase 1 flagged introducing yet another one as the
 * exact thing to avoid. Importing directly (no changes to that file) is
 * the safe extraction the task calls for, without an unrelated refactor.
 */

import { SEVERITY_ORDER, SEVERITY_CFG } from '@/app/dashboard/reports/[id]/report-components';
import type { SeveritySummary } from '../types';

export interface ReportSeverityBreakdownProps {
  severity: SeveritySummary;
  className?: string;
}

/**
 * All five severities always render, in the same fixed order, so row
 * positions never shift — zero-count entries stay visible but muted
 * (recommended option A) rather than disappearing, which would make rows
 * harder to visually compare. Color is never the only signal: each dot
 * carries a `title` and the count sits right next to it as text.
 */
export function ReportSeverityBreakdown({ severity, className }: ReportSeverityBreakdownProps) {
  return (
    <div
      className={`grid grid-cols-5 gap-1.5 w-[140px] items-center ${className ?? ''}`}
      role="group"
      aria-label="Findings by severity"
    >
      {SEVERITY_ORDER.map((sev) => {
        const count = severity[sev] ?? 0;
        const cfg = SEVERITY_CFG[sev];
        const isZero = count === 0;
        return (
          <div
            key={sev}
            className="inline-flex items-center gap-1 text-[11px] font-medium font-mono whitespace-nowrap"
            style={{ color: isZero ? 'var(--text-faint)' : cfg.color, opacity: isZero ? 0.35 : 1 }}
            title={`${cfg.label.charAt(0)}${cfg.label.slice(1).toLowerCase()}: ${count}`}
          >
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: isZero ? 'var(--text-faint)' : cfg.color }}
            />
            <span>{count}</span>
          </div>
        );
      })}
    </div>
  );
}
