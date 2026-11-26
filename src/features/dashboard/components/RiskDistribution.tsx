'use client';
// src/features/dashboard/components/RiskDistribution.tsx
// Severity distribution (animated ring + legend rows) and the 30-day posture
// trend card. Counts come from vulnerability_stats.by_severity; the trend from
// the real score series (score-history + live score). Percentages use
// largest-remainder rounding so they always add up to 100.

import { useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { Check, Minus, Radar, TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/cn';
import { DashCard } from './DashCard';
import { EmptyState, MoreLink } from './DashBits';
import { Odometer } from './Odometer';
import { ScoreHistoryChart, fmtDay } from './ScoreHistoryChart';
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

// ─── Severity ring ───────────────────────────────────────────────────────────
// Segment lengths use pathLength=100, so a length is simply a percentage.

const RING_R = 40;
const RING_STROKE = 9;
const RING_SIZE = 124;
const RING_GAP = 1.6;                                              // visible gap between neighbours
const RING_CAP = (RING_STROKE / (2 * Math.PI * RING_R)) * 100;     // length the round caps add in total

interface RingSegment {
  key:   string;
  value: number;
  color: string;
}

function SeverityRing({ segments, active, onActive, label, children }: {
  segments: RingSegment[];
  active: string | null;
  onActive: (key: string | null) => void;
  label: string;
  children: ReactNode;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const gapped = segments.filter((s) => s.value > 0).length > 1;
  const sig = segments.map((s) => s.value).join('-');
  const arcs = segments
    .filter((s) => s.value > 0)
    .reduce<{ seg: RingSegment; len: number; from: number }[]>((acc, seg) => {
      const prev = acc[acc.length - 1];
      return [...acc, { seg, len: (seg.value / total) * 100, from: prev ? prev.from + prev.len : 0 }];
    }, []);

  return (
    <div className="relative shrink-0" style={{ width: RING_SIZE, height: RING_SIZE }} role="img" aria-label={label}>
      <svg viewBox="0 0 100 100" className={cn('db-sev-ring size-full -rotate-90', active && 'is-dim')}>
        <circle cx="50" cy="50" r={RING_R} fill="none" stroke="var(--border-subtle)" strokeWidth={RING_STROKE} />
        {/* Keyed on the counts: the sweep replays only when the data really changes. */}
        <g key={sig}>
          {arcs.map(({ seg: s, len, from }) => {
            const dash = gapped ? Math.max(0.01, len - RING_GAP - RING_CAP) : len;
            const start = from + (gapped ? (RING_GAP + RING_CAP) / 2 : 0);
            return (
              <circle
                key={s.key}
                className={cn('db-sev-seg', active === s.key && 'is-on')}
                style={{ strokeDasharray: `${dash} ${100 - dash}`, strokeDashoffset: -start, '--l': len / 100, '--s': from / 100, '--seg': s.color } as CSSProperties}
                cx="50"
                cy="50"
                r={RING_R}
                pathLength={100}
                fill="none"
                stroke={s.color}
                strokeWidth={RING_STROKE}
                strokeLinecap={gapped ? 'round' : 'butt'}
                onPointerEnter={() => onActive(s.key)}
                onPointerLeave={() => onActive(null)}
              />
            );
          })}
        </g>
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  );
}

export function SeverityDistributionCard({ bySeverity, className }: { bySeverity: SeverityCounts; className?: string }) {
  const [active, setActive] = useState<string | null>(null);

  const rows = SEVERITY_CFG.map((cfg) => ({ cfg, count: bySeverity[cfg.key] ?? 0 }));
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  const pcts = allocatePercents(rows.map((r) => r.count));
  const focus = rows.findIndex((r) => r.cfg.key === active);

  return (
    <DashCard
      title="Severity distribution"
      subtitle={`${total} active finding${total === 1 ? '' : 's'} by risk`}
      actions={<MoreLink href="/dashboard/findings" label="All findings" />}
      className={cn('p-4!', className)}
      bodyClassName="justify-center"
    >
      {total === 0 ? (
        <EmptyState
          icon={<Radar size={18} />}
          title="No findings detected"
          description="Run a security scan across targets to discover vulnerabilities."
          className="py-3!"
        />
      ) : (
        <div className="@container">
          <div className="flex flex-col items-center gap-4 @md:flex-row @md:gap-8">
            <SeverityRing
              segments={rows.map(({ cfg, count }) => ({ key: cfg.key, value: count, color: cfg.color }))}
              active={active}
              onActive={setActive}
              label={`${total} findings by severity`}
            >
              <b className="text-[26px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-[var(--text-primary)]">
                <Odometer value={focus >= 0 ? rows[focus].count : total} />
              </b>
              <small className="mt-1 text-[10.5px] text-[var(--text-muted)]">
                {focus >= 0 ? `${rows[focus].cfg.label} · ${pcts[focus]}%` : 'findings'}
              </small>
            </SeverityRing>

            <ul className={cn('db-sev-list m-0 flex w-full min-w-0 flex-1 list-none flex-col p-0', active && 'is-dim')}>
              {rows.map(({ cfg, count }, i) => (
                <li key={cfg.key} style={stagger(i)} className="db-in">
                  <Link
                    href={`/dashboard/findings?severity=${cfg.key}`}
                    onMouseEnter={() => setActive(cfg.key)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(cfg.key)}
                    onBlur={() => setActive(null)}
                    className={cn(
                      'db-row db-row-static db-sev-row -mx-2 grid grid-cols-[auto_3.75rem_minmax(0,1fr)_auto] items-center gap-x-2.5 px-2 py-1.5 text-[13px] no-underline',
                      active === cfg.key && 'is-on',
                      count === 0 && 'is-none',
                    )}
                  >
                    <i aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: cfg.color }} />
                    <span className="truncate text-[var(--text-secondary)]">{cfg.label}</span>
                    <span className="h-1.5 overflow-hidden rounded-full bg-[var(--border-subtle)]" aria-hidden="true">
                      <span className="db-sev-fill block h-full rounded-full" style={{ ...stagger(i), width: `${(count / total) * 100}%`, background: cfg.color }} />
                    </span>
                    {count === 0 ? (
                      <span className="inline-flex w-[5.5rem] items-center justify-end gap-1 text-xs text-[var(--text-muted)]">
                        <Check size={12} strokeWidth={2.4} aria-hidden="true" />
                        None
                      </span>
                    ) : (
                      <span className="flex w-[5.5rem] items-baseline justify-end gap-1.5">
                        <b className="font-semibold tabular-nums text-[var(--text-primary)]"><Odometer value={count} /></b>
                        <em className="w-9 text-right text-xs not-italic tabular-nums text-[var(--text-muted)]">({pcts[i]}%)</em>
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </DashCard>
  );
}

// ─── Posture trend ───────────────────────────────────────────────────────────

/** "+1.2 pts since Oct 25" — delta from the first and last real points; the number counts up. */
function TrendDelta({ delta, since }: { delta: number; since: number }) {
  const Icon = delta === 0 ? Minus : delta > 0 ? TrendingUp : TrendingDown;
  const tenths = Math.round(Math.abs(delta) * 10);
  const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
  const color = delta < 0 ? 'var(--sev-critical)' : delta > 0 ? 'var(--status-success)' : 'var(--text-muted)';

  return (
    <span
      role="img"
      aria-label={`${DELTA_LABEL(delta)} ${fmtDelta(delta)} points since ${fmtDay(since)}`}
      className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12.5px] font-medium tabular-nums"
    >
      <span aria-hidden="true" className="inline-flex items-center gap-1.5" style={{ color }}>
        <Icon size={13} strokeWidth={2.2} />
        <span className="inline-flex items-center">{sign}<Odometer value={Math.trunc(tenths / 10)} />.<Odometer value={tenths % 10} />&nbsp;pts</span>
      </span>
      <span aria-hidden="true" className="font-normal text-[var(--text-muted)]">since {fmtDay(since)}</span>
    </span>
  );
}

export function PostureTrendCard({ series, className }: { series: SeriesPoint[]; className?: string }) {
  const movement = trendDelta(series);

  return (
    <DashCard
      title="Security posture trend"
      subtitle="30-day recorded security score trajectory"
      actions={movement && <TrendDelta delta={movement.delta} since={series[0].t} />}
      className={cn('p-4!', className)}
    >
      <ScoreHistoryChart points={series} />
    </DashCard>
  );
}
