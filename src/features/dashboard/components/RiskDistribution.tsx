'use client';
// src/features/dashboard/components/RiskDistribution.tsx
// Severity distribution (ring + legend rows) and the 30-day posture trend
// card. Counts come from vulnerability_stats.by_severity; the trend from
// the real score series (score-history + live score). Percentages use largest-remainder rounding so they always
// add up to 100.

import { useState } from 'react';
import Link from 'next/link';
import { Minus, Radar, TrendingDown, TrendingUp } from 'lucide-react';
import { DashCard } from './DashCard';
import { Donut } from './Donut';
import { EmptyState, MoreLink } from './DashBits';
import { Odometer } from './Odometer';
import { ScoreHistoryChart } from './ScoreHistoryChart';
import { stagger } from './dashboard-motion';
import { DELTA_LABEL, SEVERITY_CFG, fmtDelta, trendDelta } from './dashboard-types';
import type { SeriesPoint } from './dashboard-types';

interface SeverityCounts {
  critical: number;
  high:     number;
  medium:   number;
  low:      number;
  info:     number;
}

/** Whole-number percentages that sum to exactly 100 (empty input → zeros). */
function allocatePercents(counts: number[]): number[] {
  const total = counts.reduce((a, b) => a + b, 0);
  if (total === 0) return counts.map(() => 0);
  const raw = counts.map((c) => (c / total) * 100);
  const floors = raw.map(Math.floor);
  let remainder = 100 - floors.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => ({ i, frac: r - floors[i] })).sort((a, b) => b.frac - a.frac);
  for (const { i } of order) {
    if (remainder <= 0) break;
    floors[i] += 1;
    remainder -= 1;
  }
  return floors;
}

export function SeverityDistributionCard({ bySeverity, className }: { bySeverity: SeverityCounts; className?: string }) {
  const [active, setActive] = useState<string | null>(null);

  const rows = SEVERITY_CFG.map((cfg) => ({ cfg, count: bySeverity[cfg.key] ?? 0 }));
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  const pcts = allocatePercents(rows.map((r) => r.count));

  return (
    <DashCard
      title="Severity distribution"
      subtitle={`${total} active finding${total === 1 ? '' : 's'} by risk`}
      actions={<MoreLink href="/dashboard/findings" label="All findings" />}
      className={className}
      bodyClassName="justify-center"
    >
      {total === 0 ? (
        <EmptyState
          icon={<Radar size={18} />}
          title="No findings detected"
          description="Run a security scan across targets to discover vulnerabilities."
          className="py-4"
        />
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4">
          <Donut
            segments={rows.map(({ cfg, count }) => ({ key: cfg.key, value: count, color: cfg.color }))}
            active={active}
            size={132}
            label={`${total} findings by severity`}
            className="mx-auto sm:mx-0"
          >
            <b className="text-2xl font-semibold leading-none tracking-[-0.04em] tabular-nums text-[var(--text-primary)]">
              <Odometer value={total} />
            </b>
            <small className="mt-0.5 text-[10px] text-[var(--text-muted)]">findings</small>
          </Donut>

          <ul className="m-0 flex w-full min-w-[220px] max-w-sm flex-1 list-none flex-col p-0">
            {rows.map(({ cfg, count }, i) => (
              <li key={cfg.key} style={stagger(i)} className="db-in">
                <Link
                  href={`/dashboard/findings?severity=${cfg.key}`}
                  onMouseEnter={() => setActive(cfg.key)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(cfg.key)}
                  onBlur={() => setActive(null)}
                  className="db-row db-row-static -mx-2.5 flex items-center gap-2.5 px-2.5 py-1.5 text-[13px] no-underline"
                >
                  <i aria-hidden="true" className="size-2 shrink-0 rounded-[3px]" style={{ background: cfg.color }} />
                  <span className="min-w-0 flex-1 truncate text-[var(--text-muted)]">{cfg.label}</span>
                  <b className="font-semibold tabular-nums text-[var(--text-primary)]"><Odometer value={count} /></b>
                  <em className="w-11 text-right text-xs not-italic tabular-nums text-[var(--text-muted)]">({pcts[i]}%)</em>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </DashCard>
  );
}

export function PostureTrendCard({ series, className }: { series: SeriesPoint[]; className?: string }) {
  const movement = trendDelta(series);
  const Icon = movement == null || movement.delta === 0 ? Minus : movement.delta > 0 ? TrendingUp : TrendingDown;

  return (
    <DashCard
      title="Security posture trend"
      subtitle="30-day recorded security score trajectory"
      actions={
        movement && (
          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium" style={{ color: movement.delta < 0 ? 'var(--sev-critical)' : 'var(--status-success)' }}>
            <Icon size={13} strokeWidth={2.2} aria-hidden="true" />
            {DELTA_LABEL(movement.delta)} {fmtDelta(movement.delta)} pts
          </span>
        )
      }
      className={className}
    >
      <ScoreHistoryChart points={series} />
    </DashCard>
  );
}
