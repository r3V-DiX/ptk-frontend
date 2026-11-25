'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-severity-cards.tsx
// Stacked severity bar plus one filter button per severity. Counts use the effective severity.

import React from 'react';
import { SEVERITY_COLOR, type SeverityCounts } from '@/features/scans/lib/scan-metrics';
import { SEVERITY_CONFIG, SEV_ORDER } from '@/lib/utils/severity';

interface BulkScanSeverityProps {
  counts: SeverityCounts;
  severityFilter: string;
  /** Shown when the counts come from only part of the findings. */
  partialNote: string | null;
  onSeverityFilter: (severity: string) => void;
}

export function BulkScanSeverityCards({ counts, severityFilter, partialNote, onSeverityFilter }: BulkScanSeverityProps) {
  const total = SEV_ORDER.reduce((sum, key) => sum + counts[key], 0);

  return (
    <section
      aria-labelledby="bulk-severity-title"
      style={{ '--d': 3 } as React.CSSProperties}
      className="bs-rv rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-xs sm:p-5"
    >
      <div className="mb-2 flex flex-wrap items-baseline gap-x-3">
        <h3 id="bulk-severity-title" className="m-0 text-sm font-semibold text-[var(--text-primary)]">Severity</h3>
        <small className="text-[12.5px] text-[var(--text-muted)]">Tap one to filter the findings</small>
        {partialNote && <small className="ml-auto text-xs text-[var(--text-muted)]">{partialNote}</small>}
      </div>

      <div className="mb-3.5 mt-1 flex h-3 gap-[3px] overflow-hidden rounded-[7px] bg-[var(--border-subtle)]" aria-hidden>
        {SEV_ORDER.filter((key) => counts[key] > 0).map((key) => (
          <i
            key={key}
            className="block h-full rounded-[3px] transition-[flex-grow] duration-1000"
            style={{ flexGrow: counts[key], flexBasis: 0, backgroundColor: SEVERITY_COLOR[key] }}
          />
        ))}
        {total === 0 && <i className="block h-full w-full" />}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
        {SEV_ORDER.map((key) => {
          const active = severityFilter === key;
          const count = counts[key];
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => onSeverityFilter(active ? 'all' : key)}
              style={{ '--c': SEVERITY_COLOR[key] } as React.CSSProperties}
              className={`bs-sev-btn flex h-[46px] min-w-0 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 text-left text-[13px] font-medium ${
                active
                  ? 'border-[var(--c)] bg-[color-mix(in_srgb,var(--c)_9%,var(--bg-card))] text-[var(--text-primary)] shadow-[inset_0_0_0_1px_var(--c)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:border-[color-mix(in_srgb,var(--c)_40%,var(--border-subtle))]'
              } ${count === 0 && !active ? 'opacity-75' : ''}`}
            >
              <i className="size-[9px] shrink-0 rounded-[3px]" style={{ backgroundColor: 'var(--c)' }} aria-hidden />
              {SEVERITY_CONFIG[key].label}
              <b className={`ml-auto text-xl font-bold tabular-nums ${count === 0 ? 'font-semibold text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}>{count}</b>
            </button>
          );
        })}
      </div>
    </section>
  );
}
