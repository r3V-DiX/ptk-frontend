'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-overview.tsx
// One card, five cells: total, completed, running, failed, unique issues.

import React from 'react';
import { useCountUp } from '@/hooks/use-count-up';
import { pluralise } from '@/features/scans/lib/scan-metrics';
import type { BulkCounts } from './bulk-scan-model';

interface CellProps {
  label: string;
  value: number;
  sub: string;
  /** Colour applied when the value is above zero; muted otherwise. */
  tone?: string;
}

function Cell({ label, value, sub, tone }: CellProps) {
  const shown = useCountUp(value, 900, 200);
  const lit = tone && value > 0;
  return (
    <div className="grid min-w-0 content-start gap-0.5 bg-[var(--bg-card)] px-5 py-4">
      <small className="text-xs font-semibold text-[var(--text-muted)]">{label}</small>
      <b
        className="text-[30px] font-bold leading-[1.1] tracking-tight tabular-nums transition-colors duration-500"
        style={{ color: lit ? tone : value > 0 || !tone ? 'var(--text-primary)' : 'var(--text-muted)' }}
      >
        {shown}
      </b>
      <span className="text-xs text-[var(--text-muted)] [overflow-wrap:anywhere]">{sub}</span>
    </div>
  );
}

interface BulkScanOverviewProps {
  counts: BulkCounts;
  /** Unique issues: the consolidated findings list. */
  issues: number;
  /** Raw finding occurrences behind those issues. */
  occurrences: number;
  childrenLoaded: number;
}

export function BulkScanOverview({ counts, issues, occurrences, childrenLoaded }: BulkScanOverviewProps) {
  return (
    <section
      aria-label="Overview"
      style={{ '--d': 2 } as React.CSSProperties}
      className="bs-rv grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--border-subtle)] shadow-xs min-[901px]:grid-cols-5 [&>:last-child]:max-[900px]:col-span-full"
    >
      <Cell
        label="Total targets"
        value={counts.total}
        sub={childrenLoaded < counts.total ? `${childrenLoaded} loaded` : counts.total === 1 ? '1 host' : `${counts.total} hosts`}
      />
      <Cell label="Completed" value={counts.done} tone="var(--status-success)" sub={`${counts.finished} of ${counts.total} finished`} />
      <Cell label="Running" value={counts.running} tone="var(--accent-primary)" sub={counts.running ? `${counts.running} scanning now` : 'Idle'} />
      <Cell
        label="Failed"
        value={counts.failed}
        tone="var(--status-error)"
        sub={counts.failed ? `${pluralise(counts.failed, 'target')} had errors` : 'No errors'}
      />
      <Cell
        label="Unique issues"
        value={issues}
        sub={occurrences > issues ? `${pluralise(occurrences, 'occurrence')} · ${pluralise(counts.total, 'target')}` : 'Across all targets'}
      />
    </section>
  );
}
