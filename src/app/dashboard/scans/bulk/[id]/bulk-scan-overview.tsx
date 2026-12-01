'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-overview.tsx
// One card, five cells: total, completed, running, failed, unique issues.

import React from 'react';
import { useCountUp } from '@/hooks/use-count-up';
import { pluralise } from '@/features/scans/lib/scan-metrics';
import { StatusIcon, type StatusKind } from '@/components/ui/status/StatusBadge';
import type { BulkCounts } from './bulk-scan-model';

interface CellProps {
  label: string;
  value: number;
  sub: string;
  /** Status this cell counts; shows the shared status icon before the label. */
  kind?: StatusKind;
  /** Colour applied when the value is above zero; muted otherwise. */
  tone?: string;
  /** The scan is in progress and this figure is moving: show a live dot, a gliding line and a pulse on change. */
  live?: boolean;
}

function Cell({ label, value, sub, kind, tone, live = false }: CellProps) {
  const shown = useCountUp(value, 900, 200);
  const lit = tone && value > 0;
  return (
    <div className="bs-ov-cell relative grid min-w-0 content-start gap-0.5 overflow-hidden bg-[var(--bg-card)] px-5 py-4" data-live={live}>
      <small className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
        {kind && <StatusIcon kind={kind} />}
        {label}
        {live && <i className="bs-live-dot relative size-1.5 rounded-full bg-[var(--accent-primary)]" aria-hidden />}
      </small>
      <b
        key={live ? value : undefined}
        className="bs-ov-num text-[30px] font-bold leading-[1.1] tracking-tight tabular-nums transition-colors duration-500"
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
  /** True while the bulk scan is still in progress. */
  live?: boolean;
}

export function BulkScanOverview({ counts, issues, occurrences, childrenLoaded, live = false }: BulkScanOverviewProps) {
  return (
    <section
      aria-label="Overview"
      data-live={live}
      style={{ '--d': 2 } as React.CSSProperties}
      className="bs-rv bs-ov relative grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--border-subtle)] shadow-xs min-[901px]:grid-cols-5 [&>:last-child]:max-[900px]:col-span-full"
    >
      <Cell
        label="Total targets"
        value={counts.total}
        sub={childrenLoaded < counts.total ? `${childrenLoaded} loaded` : counts.total === 1 ? '1 host' : `${counts.total} hosts`}
      />
      <Cell label="Completed" kind="completed" value={counts.done} live={live && counts.running > 0} tone="var(--status-success)" sub={`${counts.finished} of ${counts.total} finished`} />
      <Cell label="Running" kind="running" value={counts.running} live={live && counts.running > 0} tone="var(--accent-primary)" sub={counts.running ? `${counts.running} scanning now` : 'Idle'} />
      <Cell
        label="Failed"
        kind="failed"
        value={counts.failed}
        tone="var(--status-error)"
        sub={counts.failed ? `${pluralise(counts.failed, 'target')} had errors` : 'No errors'}
      />
      <Cell
        label="Unique issues"
        value={issues}
        live={live}
        sub={occurrences > issues ? `${pluralise(occurrences, 'occurrence')} · ${pluralise(counts.total, 'target')}` : 'Across all targets'}
      />
    </section>
  );
}
