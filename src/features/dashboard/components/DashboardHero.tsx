'use client';
// src/features/dashboard/components/DashboardHero.tsx
// CHUNK 1 — Executive Security Posture Command Surface.
// Primary visual centerpiece of the dashboard: communicates overall security
// posture, deterministic score, grade classification, executive risk narrative,
// and 30-day historical trajectory. Clean enterprise SaaS styling with zero
// decorative gradients or oversized workspace onboarding chrome.

import Link from 'next/link';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  ShieldCheck,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import ScoreArc from '@/components/ui/ScoreArc';
import { timeAgo } from '@/lib/utils/time';
import {
  POSTURE_COLOR,
  TREND_LABEL,
  TREND_COLOR,
} from './dashboard-types';
import type { ScorePoint } from './dashboard-types';

export interface DashboardHeroProps {
  score:         number | null;
  trend?:        string;
  /** Previous score point (second-to-last of the 30-day history) — null when <2 points exist. */
  prevScore:     number | null;
  critical:      number;
  high:          number;
  totalV:        number;
  newThisWeek:   number;
  fixedTotal:    number;
  scansThisWeek: number;
  activeScans:   number;
  lastScanAt:    string | null;
  /** Coverage = assets that have ever been scanned ÷ total tracked assets. */
  assetsScanned: number;
  assetsTotal:   number;
  /** 30-day score history — powers the hero sparkline. */
  scoreHistory:  ScorePoint[];
  className?:    string;
}

// ─── Score Grade & Semantic Classification ──────────────────────────────────

interface GradeInfo {
  grade: string;
  label: string;
  badgeClasses: string;
}

function getGradeInfo(score: number | null): GradeInfo {
  if (score == null) {
    return {
      grade: 'N/A',
      label: 'UNASSESSED',
      badgeClasses: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    };
  }
  if (score >= 90) {
    return {
      grade: 'A',
      label: 'EXCELLENT',
      badgeClasses: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    };
  }
  if (score >= 80) {
    return {
      grade: 'B',
      label: 'MODERATE RISK',
      badgeClasses: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    };
  }
  if (score >= 70) {
    return {
      grade: 'C',
      label: 'ELEVATED RISK',
      badgeClasses: 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800',
    };
  }
  if (score >= 50) {
    return {
      grade: 'D',
      label: 'HIGH RISK',
      badgeClasses: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
    };
  }
  return {
    grade: 'F',
    label: 'CRITICAL RISK',
    badgeClasses: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800',
  };
}

function formatScoreVal(v: number): string {
  const rounded = Math.round(v * 10) / 10;
  return Number.isInteger(rounded) ? rounded.toString() : rounded.toFixed(1);
}

// ─── Score Sparkline (Real 30-day history) ───────────────────────────────────

function ScoreSparkline({ data, currentScore }: { data: ScorePoint[]; currentScore?: number | null }) {
  const W = 148, H = 28, P = 2;
  const values = data.map((d) => d.score);
  const fallbackScore = currentScore ?? (values[0] ?? 75);
  const color = POSTURE_COLOR(values.length > 0 ? values[values.length - 1] : fallbackScore);

  let pts: string[];
  let polygonPts: string;

  if (values.length >= 2) {
    const min = Math.min(...values);
    const max = Math.max(...values);
    if (min === max) {
      const midY = (H / 2).toFixed(1);
      pts = data.map((_, i) => `${(P + (i / (data.length - 1)) * (W - P * 2)).toFixed(1)},${midY}`);
      polygonPts = `${P},${H - P} ${pts.join(' ')} ${W - P},${H - P}`;
    } else {
      const span = max - min;
      const x = (i: number) => P + (i / (data.length - 1)) * (W - P * 2);
      const y = (v: number) => H - P - ((v - min) / span) * (H - P * 2);
      pts = data.map((d, i) => `${x(i).toFixed(1)},${y(d.score).toFixed(1)}`);
      polygonPts = `${P},${H - P} ${pts.join(' ')} ${W - P},${H - P}`;
    }
  } else {
    const midY = (H / 2).toFixed(1);
    pts = [`${P},${midY}`, `${W - P},${midY}`];
    polygonPts = `${P},${H - P} ${P},${midY} ${W - P},${midY} ${W - P},${H - P}`;
  }

  const gradientId = 'hero-posture-spark-grad';

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block w-full max-w-[148px] h-[28px]" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <polygon points={polygonPts} fill={`url(#${gradientId})`} />
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ─── 30-Day Score Trajectory Section ─────────────────────────────────────────

function ScoreTrendSection({
  score,
  trend,
  prevScore,
  scoreHistory,
}: {
  score: number | null;
  trend?: string;
  prevScore: number | null;
  scoreHistory: ScorePoint[];
}) {
  if (score == null) return null;

  const trendLabel = TREND_LABEL(trend);
  const trendColor = TREND_COLOR(trend);
  const TrendIcon =
    trend === 'improving'
      ? TrendingUp
      : trend === 'declining' || trend === 'worsening'
      ? TrendingDown
      : Minus;

  const historyPoints =
    scoreHistory && scoreHistory.length > 0
      ? scoreHistory
      : [{ score, recorded_at: new Date().toISOString() }];

  const rawDelta = prevScore != null ? score - prevScore : null;
  const roundedDelta = rawDelta != null ? Math.round(rawDelta * 10) / 10 : null;
  const up = roundedDelta != null && roundedDelta >= 0;
  const deltaStr =
    roundedDelta != null
      ? `${up ? '+' : ''}${Number.isInteger(roundedDelta) ? roundedDelta.toString() : roundedDelta.toFixed(1)}`
      : null;

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3 sm:px-3.5 sm:py-2.5">
      <div className="flex flex-col gap-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            30-Day Posture Trajectory
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)] shadow-2xs">
            <TrendIcon size={11} strokeWidth={2.4} style={{ color: trendColor }} />
            <span>{trendLabel}</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          {deltaStr != null && prevScore != null ? (
            <>
              <span
                className={cn(
                  'font-mono font-bold text-[11px] px-1.5 py-0.2 rounded',
                  up
                    ? 'text-[var(--status-success)] bg-[var(--status-success-bg)]'
                    : 'text-[var(--status-error)] bg-[var(--status-error-bg)]'
                )}
              >
                {deltaStr} pts
              </span>
              <span className="text-[var(--text-muted)] text-[11px]">
                vs 30d baseline ({formatScoreVal(prevScore)})
              </span>
            </>
          ) : (
            <span className="text-[var(--text-muted)] text-[11px]">
              Baseline established · {formatScoreVal(score)}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-3.5 w-full sm:w-auto justify-between sm:justify-end shrink-0">
        <ScoreSparkline data={historyPoints} currentScore={score} />
        <span className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-wider shrink-0 hidden sm:inline-block">
          30d
        </span>
      </div>
    </div>
  );
}

// ─── Executive Security Posture Component ────────────────────────────────────

export function DashboardHero({
  score,
  trend,
  prevScore,
  critical,
  high,
  totalV,
  activeScans,
  lastScanAt,
  assetsTotal,
  scoreHistory,
  className,
}: DashboardHeroProps) {
  const { grade, label: gradeLabel, badgeClasses } = getGradeInfo(score);

  // Executive Risk Headline based on actual severity distribution
  const headline =
    critical > 0
      ? `${critical} critical issue${critical !== 1 ? 's' : ''} require${critical === 1 ? 's' : ''} immediate action`
      : high > 0
      ? `${high} high-priority finding${high !== 1 ? 's' : ''} require${high === 1 ? 's' : ''} triage`
      : totalV > 0
      ? `${totalV} open finding${totalV !== 1 ? 's' : ''} — 0 critical vulnerabilities`
      : 'Perimeter secure — all assessed targets meet baseline standards';

  return (
    <section
      className={cn(
        'relative flex flex-col justify-between rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs transition-all hover:border-[var(--border-strong)]',
        className
      )}
      aria-labelledby="security-posture-heading"
    >
      {/* ── Top Header Row: Section Kicker & Operational Heartbeat ─────────── */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
        <div className="flex items-center gap-2">
          <span className="flex size-6 items-center justify-center rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] shadow-2xs">
            <ShieldCheck size={13} strokeWidth={2.4} />
          </span>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Security Posture
          </span>

          {/* Operational Indicator */}
          {activeScans > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold font-mono bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
              <Loader2 size={10} strokeWidth={2.5} className="animate-spin" />
              <span>{activeScans} active scan{activeScans > 1 ? 's' : ''}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold bg-[var(--status-success-bg)] text-[var(--status-success)] border border-[var(--status-success-border)]">
              <span className="size-1.5 rounded-full bg-[var(--status-success)]" />
              <span>Pipeline Operational</span>
            </span>
          )}
        </div>

        {/* Sync Status / Evaluated Timestamp */}
        <span className="text-[11px] font-medium text-[var(--text-muted)]">
          {lastScanAt ? `Evaluated ${timeAgo(lastScanAt)}` : 'Awaiting initial scan'}
        </span>
      </div>

      {/* ── Main Posture Centerpiece: Score Gauge + Narrative ──────────────── */}
      <div className="my-4 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
        {/* Score Arc Gauge */}
        <div className="relative flex shrink-0 items-center justify-center">
          <ScoreArc score={score} radius={38} showLabel={false} />
        </div>

        {/* Posture Classification & Executive Headline */}
        <div className="flex flex-col min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-mono font-bold tracking-wide border shadow-2xs',
                badgeClasses
              )}
            >
              <span className="font-black">GRADE {grade}</span>
              <span className="opacity-75">·</span>
              <span>{gradeLabel}</span>
            </span>
          </div>

          <h2
            id="security-posture-heading"
            className={cn(
              'mt-2 text-base sm:text-lg font-bold tracking-tight leading-snug',
              critical > 0 ? 'text-[var(--sev-critical-text)]' : 'text-[var(--text-primary)]'
            )}
          >
            {headline}
          </h2>

          <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
            Overall risk score calculated from verified severity, attack surface exposure, and deterministic exploitability across{' '}
            <strong className="font-semibold text-[var(--text-primary)]">{assetsTotal}</strong> tracked target{assetsTotal !== 1 ? 's' : ''}.
          </p>

          {/* Quick jump link to findings */}
          <div className="mt-2.5">
            {critical > 0 ? (
              <Link
                href="/dashboard/findings?severity=critical"
                className="group inline-flex items-center gap-1 text-xs font-semibold text-[var(--sev-critical-text)] hover:underline no-underline"
              >
                <span>Triage {critical} critical vulnerabilities</span>
                <ChevronRight size={13} strokeWidth={2.2} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : (
              <Link
                href="/dashboard/findings"
                className="group inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline no-underline"
              >
                <span>Explore all security findings</span>
                <ChevronRight size={13} strokeWidth={2.2} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* ── Bottom Section: 30-Day Posture Trajectory ──────────────────────── */}
      <ScoreTrendSection
        score={score}
        trend={trend}
        prevScore={prevScore}
        scoreHistory={scoreHistory}
      />
    </section>
  );
}
