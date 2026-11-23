'use client';
// src/features/dashboard/components/DashboardHero.tsx
// Executive posture hero: score ring, risk read-out, severity strip and the
// score-trend sparkline. Every value comes from the dashboard payload,
// the real score series and session context — nothing is hard-coded.

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { cn } from '@/lib/cn';
import { timeAgo } from '@/lib/utils/time';
import { useDecode, useReducedMotion, stagger } from './dashboard-motion';
import { Odometer } from './Odometer';
import { ScoreHistoryChart } from './ScoreHistoryChart';
import {
  DELTA_LABEL,
  RISK_COLOR,
  RISK_LABEL,
  fmtDelta,
  fmtScore,
  trendDelta,
} from './dashboard-types';
import type { SeriesPoint } from './dashboard-types';

export interface DashboardHeroProps {
  fullName:     string;
  /** Active organization name from the V2 session (null in personal context). */
  orgName:      string | null;
  /** Display role for the active organization (null when unknown). */
  roleLabel:    string | null;
  /** Subscription plan name from the organization policy (null until loaded). */
  planName:     string | null;
  score:        number | null;
  critical:     number;
  high:         number;
  totalV:       number;
  activeScans:  number;
  lastScanAt:   string | null;
  /** Real score series (recorded snapshots + live today point). */
  series:       SeriesPoint[];
  className?:   string;
}

// ─── Score ring: 60 gauge ticks + animated arc ───────────────────────────────

const TICKS = Array.from({ length: 60 }, (_, i) => {
  const a = ((i * 6 - 90) * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return {
    x1: (70 + 56 * c).toFixed(2),
    y1: (70 + 56 * s).toFixed(2),
    x2: (70 + 63 * c).toFixed(2),
    y2: (70 + 63 * s).toFixed(2),
  };
});

function ScoreRing({ score }: { score: number | null }) {
  const pct = score == null ? 0 : Math.min(100, Math.max(0, score));
  const lit = Math.round(pct * 0.6);

  return (
    <div
      className="db-ring"
      role="img"
      aria-label={score == null ? 'Security score not assessed' : `Security score ${fmtScore(score)} out of 100`}
    >
      <i className="db-ring-sweep" />
      <i className="db-ring-pulse" />
      <i className="db-ring-pulse is-b" />
      <svg viewBox="0 0 140 140" aria-hidden="true">
        {TICKS.map((t, i) => (
          <line key={i} className={cn('db-tick', i < lit && 'is-lit')} style={stagger(i)} {...t} />
        ))}
        <circle className="db-arc-track" cx="70" cy="70" r="46" />
        {score != null && (
          <circle
            className="db-arc"
            cx="70"
            cy="70"
            r="46"
            pathLength={100}
            transform="rotate(-90 70 70)"
            style={{ strokeDashoffset: 100 - pct }}
          />
        )}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <b className="text-[38px] font-semibold leading-[1.1] tracking-[-0.045em] tabular-nums">
          {score == null ? '—' : <Odometer value={score} />}
        </b>
        <small className="db-hero-muted mt-0.5 text-[11px]">{score == null ? 'Not assessed' : '/100'}</small>
      </div>
    </div>
  );
}

// ─── Pointer parallax + soft spotlight (desktop pointers only) ───────────────

function useHeroPointer(
  heroRef: React.RefObject<HTMLElement | null>,
  gridRef: React.RefObject<HTMLElement | null>,
  spotRef: React.RefObject<HTMLElement | null>,
) {
  const reduced = useReducedMotion();

  useEffect(() => {
    const hero = heroRef.current;
    const grid = gridRef.current;
    const spot = spotRef.current;
    if (!hero || !grid || !spot || reduced) return;
    if (!window.matchMedia('(hover: hover)').matches) return;

    let tx = 0, ty = 0, cx = 0, cy = 0, mx = 160, my = 160, sx = 160, sy = 160, raf = 0;

    const loop = () => {
      cx += (tx - cx) * 0.07;
      cy += (ty - cy) * 0.07;
      sx += (mx - sx) * 0.12;
      sy += (my - sy) * 0.12;
      grid.style.transform = `translate3d(${cx * -18}px,${cy * -12}px,0)`;
      spot.style.transform = `translate3d(${sx - 160}px,${sy - 160}px,0)`;
      const moving = Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001 || Math.abs(mx - sx) > 0.4 || Math.abs(my - sy) > 0.4;
      raf = moving ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

    const onMove = (e: PointerEvent) => {
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
      spot.style.opacity = '1';
      kick();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      spot.style.opacity = '0';
      kick();
    };

    hero.addEventListener('pointermove', onMove);
    hero.addEventListener('pointerleave', onLeave);
    return () => {
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf);
    };
  }, [heroRef, gridRef, spotRef, reduced]);
}

// ─── Hero ────────────────────────────────────────────────────────────────────

export function DashboardHero({
  fullName,
  orgName,
  roleLabel,
  planName,
  score,
  critical,
  high,
  totalV,
  activeScans,
  lastScanAt,
  series,
  className,
}: DashboardHeroProps) {
  const heroRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  useHeroPointer(heroRef, gridRef, spotRef);

  const displayName = useDecode(fullName || 'Operator');
  const movement = trendDelta(series);
  const TrendIcon = movement == null || movement.delta === 0 ? Minus : movement.delta > 0 ? TrendingUp : TrendingDown;
  const riskColor = RISK_COLOR(score);

  return (
    <section
      ref={heroRef}
      className={cn('db-card db-hero db-rv flex flex-col p-5 sm:p-[22px]', className)}
      aria-labelledby="security-posture-heading"
    >
      <div ref={gridRef} className="db-hero-grid" aria-hidden="true" />
      <div ref={spotRef} className="db-hero-spot" aria-hidden="true" />

      {/* Header: workspace identity + jump link */}
      <div className="relative mb-5 flex flex-wrap items-center gap-x-2.5 gap-y-2">
        {orgName && (
          <>
            <span
              aria-hidden="true"
              className="grid size-7 shrink-0 place-items-center rounded-lg bg-white/15 text-xs font-bold ring-1 ring-inset ring-white/20"
            >
              {orgName.charAt(0).toUpperCase()}
            </span>
            <b className="min-w-0 max-w-[40%] truncate text-sm font-semibold">{orgName}</b>
          </>
        )}
        {roleLabel && <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white/80">{roleLabel}</span>}
        <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white/80">Overview</span>
        <Link href="/dashboard/findings" className="db-lnk ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-white/70 no-underline hover:text-white">
          All findings
          <ArrowRight size={13} strokeWidth={2} className="db-arr" aria-hidden="true" />
        </Link>
      </div>

      {/* Score ring + identity */}
      <div className="relative my-auto flex flex-wrap items-center gap-x-6 gap-y-4 py-5">
        <ScoreRing score={score} />
        <div className="min-w-0 flex-1 basis-56">
          <p className="db-hero-muted m-0 text-[13px]">Welcome back,</p>
          <h2 id="security-posture-heading" className="m-0 mb-2.5 mt-0.5 truncate text-[clamp(1.25rem,2.2vw,1.625rem)] font-semibold leading-tight tracking-[-0.03em]">
            {displayName}
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-white/70">
            {activeScans > 0 ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--db-hero-accent)]">
                <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                {activeScans} active scan{activeScans === 1 ? '' : 's'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--db-hero-ok)]">
                <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                Operational
              </span>
            )}
            <span>{lastScanAt ? `Last scan ${timeAgo(lastScanAt)}` : 'Awaiting first scan'}</span>
            {planName && <span className="max-w-full truncate font-mono text-[11.5px]">{planName}</span>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span
              className="inline-flex h-[26px] items-center rounded-[7px] bg-white/10 px-2.5 text-[11.5px] font-semibold"
              style={{ color: score == null ? 'rgba(255,255,255,0.75)' : riskColor }}
            >
              {RISK_LABEL(score)}
            </span>
            <span className="inline-flex h-[26px] items-center rounded-[7px] bg-white/[0.08] px-2.5 text-[11.5px] font-medium text-white/75">
              {totalV} open finding{totalV === 1 ? '' : 's'}
            </span>
          </div>
        </div>
      </div>

      {/* Severity strip + 30-day trend */}
      <div className="relative mt-auto grid grid-cols-3 gap-y-4 border-t border-white/10 pt-4 sm:grid-cols-[repeat(3,auto)_minmax(0,1fr)]">
        {[
          { label: 'Critical', value: critical },
          { label: 'High', value: high },
          { label: 'Open', value: totalV },
        ].map((s, i) => (
          <div key={s.label} className={cn('min-w-0 sm:px-6', i === 0 ? 'sm:pl-0' : 'border-l border-white/10 pl-4 sm:pl-6')}>
            <small className="db-hero-muted mb-0.5 block text-[11.5px]">{s.label}</small>
            <b className="text-2xl font-semibold tracking-[-0.03em] tabular-nums">
              <Odometer value={s.value} />
            </b>
          </div>
        ))}

        <div className="col-span-3 flex min-w-0 flex-col gap-1.5 sm:col-span-1 sm:border-l sm:border-white/10 sm:pl-6">
          <div className="flex items-center justify-between gap-2 text-[11.5px]">
            <span className="flex items-center gap-2">
              <small className="db-hero-muted">Score trend</small>
              {movement && (
                <span className="inline-flex h-[18px] items-center gap-1 rounded-[5px] bg-white/10 px-1.5 text-[10.5px] font-semibold text-white/75">
                  <TrendIcon size={10} strokeWidth={2.4} aria-hidden="true" />
                  {DELTA_LABEL(movement.delta)}
                </span>
              )}
            </span>
            {movement && (
              <em className="font-semibold not-italic" style={{ color: movement.delta < 0 ? 'var(--db-hero-bad)' : 'var(--db-hero-ok)' }}>
                {fmtDelta(movement.delta)} vs {fmtScore(movement.first)}
              </em>
            )}
          </div>
          <ScoreHistoryChart points={series} compact />
        </div>
      </div>
    </section>
  );
}
