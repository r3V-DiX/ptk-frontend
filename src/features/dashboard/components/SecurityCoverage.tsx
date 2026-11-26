'use client';
// src/features/dashboard/components/SecurityCoverage.tsx
// Attack-surface depth: assets that have been scanned at least once ÷ all
// tracked assets (from GET /api/v2/targets stats.total_scans).

import { Boxes } from 'lucide-react';
import { DashCard } from './DashCard';
import { Donut } from './Donut';
import { EmptyState, MoreLink } from './DashBits';
import { Odometer } from './Odometer';

interface SecurityCoverageProps {
  scanned:    number;
  total:      number;
  className?: string;
}

export function SecurityCoverage({ scanned, total, className }: SecurityCoverageProps) {
  const pct = total > 0 ? Math.round((scanned / total) * 100) : null;
  const pending = Math.max(0, total - scanned);

  const rows = [
    { key: 'scanned', label: 'Assessed',    value: scanned, color: 'var(--accent-primary)' },
    { key: 'pending', label: 'Not scanned', value: pending, color: 'var(--text-muted)' },
  ];

  return (
    <DashCard
      title="Security coverage"
      subtitle="Attack surface depth"
      actions={<MoreLink href="/dashboard/targets" label="View assets" />}
      className={className}
      bodyClassName="justify-center"
    >
      {pct == null ? (
        <EmptyState
          icon={<Boxes size={18} />}
          title="No assets tracked"
          description="Add targets to measure how much of your surface is assessed."
          ctaLabel="Add targets"
          ctaHref="/dashboard/targets"
          className="py-3"
        />
      ) : (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Donut segments={rows} size={104} label={`${scanned} of ${total} assets assessed`}>
            <b className="text-[26px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-[var(--text-primary)]">
              <Odometer value={pct} />
              <span className="text-sm text-[var(--text-muted)]">%</span>
            </b>
            <small className="mt-0.5 text-[10px] text-[var(--text-muted)]">assessed</small>
          </Donut>

          <div className="min-w-0 flex-1 basis-44">
            <div className="grid grid-cols-2">
              {rows.map((r, i) => (
                <div key={r.key} className={i === 0 ? 'min-w-0' : 'min-w-0 border-l border-[var(--border-subtle)] pl-3.5'}>
                  <small className="flex items-center gap-1.5 text-[11.5px] text-[var(--text-muted)]">
                    <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full" style={{ background: r.color }} />
                    {r.label}
                  </small>
                  <b className="mt-0.5 block text-xl font-semibold tracking-[-0.02em] tabular-nums text-[var(--text-primary)]">
                    <Odometer value={r.value} />
                  </b>
                </div>
              ))}
            </div>
            <p className="m-0 mt-3 text-xs text-[var(--text-muted)]">
              Assets assessed · <span className="font-mono">{scanned} / {total}</span>
            </p>
          </div>
        </div>
      )}
    </DashCard>
  );
}
