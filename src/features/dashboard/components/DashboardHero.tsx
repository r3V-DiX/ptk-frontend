'use client';
// src/features/dashboard/components/DashboardHero.tsx
// FI-3.6 Section 1 — Executive Hero. ONE cohesive surface (no internal card
// borders): a header row carries org identity + workspace + plan + health +
// last sync on the left and the primary actions on the right; the body flows
// score → posture → findings → activity → AI recommendation in a single
// glance. All data is derived from props or existing hooks — no new fetches,
// no duplicate requests (the briefing itself is fetched once by AiSummary).
// Typography follows the token-driven .dash-* scale; icons are lucide-only.

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight, ArrowDownRight, Building2, Globe, ChevronRight, Home, Plus,
  TrendingUp, TrendingDown, Minus, ShieldCheck,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';
import { useShellStore } from '@/lib/store/shellStore';
import { useWorkspaceStore } from '@/lib/store/workspaceStore';
import { getWorkspaceMeta } from '@/lib/shell/workspaces';
import { OrgAvatar } from '@/components/ui/ptk/OrgAvatar';
import { RoleBadge } from '@/components/ui/ptk/badges/OrgBadges';
import { CreateOrgModal } from '@/components/shell/CreateOrgModal';
import ScoreArc from '@/components/ui/ScoreArc';
import { timeAgo } from '@/lib/utils/time';
import {
  POSTURE_COLOR,
  RISK_LABEL,
  RISK_COLOR,
  TREND_LABEL,
  TREND_COLOR,
} from './dashboard-types';
import type { ScorePoint } from './dashboard-types';

interface DashboardHeroProps {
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
  /** 30-day score history — powers the hero sparkline (no new fetch). */
  scoreHistory:  ScorePoint[];
}

// ─── Score delta — "Δ +3 vs previous 79" ─────────────────────────────────────

function formatScoreVal(v: number): string {
  const rounded = Math.round(v * 10) / 10;
  return Number.isInteger(rounded) ? rounded.toString() : rounded.toFixed(1);
}

function ScoreDelta({ score, prevScore }: { score: number | null; prevScore: number | null }) {
  if (score == null || prevScore == null) return null;
  const rawDelta = score - prevScore;
  const roundedDelta = Math.round(rawDelta * 10) / 10;
  const up = roundedDelta >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  const color = up ? 'var(--score-up)' : 'var(--score-down)';
  const deltaStr = (up ? '+' : '') + (Number.isInteger(roundedDelta) ? roundedDelta.toString() : roundedDelta.toFixed(1));

  return (
    <div className="flex items-center gap-1">
      <span
        className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-mono font-bold text-white shadow-2xs ${
          up ? 'bg-[var(--status-success)]' : 'bg-[var(--status-error)]'
        }`}
      >
        <Icon size={10} strokeWidth={2.8} className="text-white" />
        {deltaStr}
      </span>
      <span className="font-medium text-[var(--text-muted)] text-[10px]">vs {formatScoreVal(prevScore)}</span>
    </div>
  );
}

// ─── Score sparkline — real 30-day history; answers "what changed" at a glance
//     without any new fetch (the shell already loads score-history). ──────────

function ScoreSparkline({ data, currentScore }: { data: ScorePoint[]; currentScore?: number | null }) {
  const W = 132, H = 28, P = 2.5;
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
    // Single baseline score or fallback: draw a clean steady line across the sparkline
    const midY = (H / 2).toFixed(1);
    pts = [`${P},${midY}`, `${W - P},${midY}`];
    polygonPts = `${P},${H - P} ${P},${midY} ${W - P},${midY} ${W - P},${H - P}`;
  }

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block w-full max-w-[132px] h-[28px]" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="hero-score-spark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <polygon
        points={polygonPts}
        fill="url(#hero-score-spark)"
      />
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {values.length <= 1 && (
        <circle cx={W - P - 2} cy={H / 2} r="2.5" fill={color} />
      )}
    </svg>
  );
}

// ─── Compact Security Score Trend Section ─────────────────────────────────────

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

  return (
    <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-2 sm:px-2.5 sm:py-2 w-full @[480px]:w-auto min-w-[145px] max-w-full @[480px]:max-w-[165px] shrink-0 shadow-2xs">
      {/* Header: Label + Trend indicator */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[var(--text-secondary)]">Score Trend</span>
        <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)] shadow-2xs">
          <TrendIcon size={11} strokeWidth={2.4} style={{ color: trendColor }} />
          <span>{trendLabel}</span>
        </div>
      </div>

      {/* Sparkline visualization */}
      <div className="my-1 flex items-center justify-center">
        <ScoreSparkline data={historyPoints} currentScore={score} />
      </div>

      {/* Footer: Delta vs previous or Baseline + Window */}
      <div className="flex items-center justify-between gap-1 text-[10px]">
        {prevScore != null ? (
          <ScoreDelta score={score} prevScore={prevScore} />
        ) : (
          <span className="font-medium text-[var(--text-muted)] truncate">
            Baseline · {formatScoreVal(score)}
          </span>
        )}
        <span className="font-mono text-[10px] text-[var(--text-muted)] shrink-0">30d window</span>
      </div>
    </div>
  );
}

// ─── Executive Welcome & Organization Strip ──────────────────────────────────

function OrgStrip({
  lastScanAt,
  actionLink,
}: {
  lastScanAt: string | null;
  actionLink?: React.ReactNode;
}) {
  const { user } = useAuth();
  const { activeOrg, switchOrg } = useOrgs();
  const { isPersonalContext } = usePersonalContext();
  const [showCreateOrg, setShowCreateOrg] = useState(false);
  const ws = useWorkspaceStore((s) => s.active);
  const wsLabel = getWorkspaceMeta(ws)?.label;
  const fullName = getFullName(user);
  const displayName = fullName || user?.email || 'there';
  const role = isPersonalContext
    ? 'personal'
    : (activeOrg?.my_role ? activeOrg.my_role.replace('role_', '') : 'member');
  const plan = activeOrg?.plan
    ? activeOrg.plan.charAt(0).toUpperCase() + activeOrg.plan.slice(1)
    : null;

  return (
    <>
      <div className="flex flex-col gap-2.5 w-full">
        {/* Row 1: Workspace/Org Identity on left + Action Link on right */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {isPersonalContext ? (
              <div className="w-8 h-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center flex-shrink-0 text-[var(--accent-primary)] shadow-2xs">
                <Home size={16} strokeWidth={2} />
              </div>
            ) : (
              <OrgAvatar
                name={activeOrg?.name || 'Organization'}
                logoUrl={activeOrg?.logo_url}
                size={34}
                showDot={false}
                className="rounded-xl shadow-2xs"
              />
            )}

            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-sm sm:text-base font-black text-[var(--text-primary)] tracking-tight m-0 truncate">
                {isPersonalContext ? 'Personal Workspace' : (activeOrg?.name || 'Security Organization')}
              </h1>
              {isPersonalContext ? (
                <span className="hidden sm:inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)] shadow-2xs">
                  Individual Scope
                </span>
              ) : (
                <RoleBadge role={role} />
              )}
              {!isPersonalContext && wsLabel && (
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                  <Building2 size={10} strokeWidth={2} /> {wsLabel}
                </span>
              )}
            </div>
          </div>

          {actionLink && <div className="flex-shrink-0">{actionLink}</div>}
        </div>

        {/* Row 2: Welcome greeting on left + Actions & Status badges on right */}
        <div className="flex flex-col @[480px]:flex-row @[480px]:items-center justify-between gap-1.5 text-xs">
          <p className="text-xs text-[var(--text-secondary)] m-0 font-medium whitespace-nowrap truncate min-w-0">
            <span>Welcome back, <strong className="text-[var(--text-primary)] font-semibold">{displayName}</strong></span>
          </p>

          <div className="flex items-center flex-wrap gap-1.5 shrink-0">
            {isPersonalContext && (
              <button
                type="button"
                onClick={() => setShowCreateOrg(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] font-bold text-[11px] shadow-xs cursor-pointer transition-all"
              >
                <Plus size={11} strokeWidth={2.5} />
                <span>Create Organization</span>
              </button>
            )}

            {!isPersonalContext && plan && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)] shadow-2xs">
                <Globe size={10} strokeWidth={2} /> {plan}
              </span>
            )}

            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--status-success)] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
              <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              Operational
            </span>

            <span className="text-[10px] text-[var(--text-muted)] font-medium">
              {lastScanAt ? `Synced ${timeAgo(lastScanAt)}` : 'No scans yet'}
            </span>
          </div>
        </div>
      </div>

      {showCreateOrg && (
        <CreateOrgModal
          onClose={() => setShowCreateOrg(false)}
          onCreated={async (newOrgId) => {
            setShowCreateOrg(false);
            await switchOrg(newOrgId);
          }}
        />
      )}
    </>
  );
}

// ─── Executive Hero ───────────────────────────────────────────────────────────

function getGrade(score: number | null): { grade: string; label: string } {
  if (score == null) return { grade: 'N/A', label: 'UNASSESSED' };
  if (score >= 90) return { grade: 'A', label: 'SECURE' };
  if (score >= 80) return { grade: 'B', label: 'MODERATE' };
  if (score >= 70) return { grade: 'C', label: 'ELEVATED' };
  if (score >= 50) return { grade: 'D', label: 'HIGH RISK' };
  return { grade: 'F', label: 'CRITICAL' };
}

export function DashboardHero({
  score, trend, prevScore, critical, high, totalV,
  newThisWeek, fixedTotal, scansThisWeek, activeScans, lastScanAt,
  assetsScanned, assetsTotal, scoreHistory, className,
}: DashboardHeroProps & { className?: string }) {
  const { user } = useAuth();
  const fullName = getFullName(user);
  const firstName = fullName.split(' ')[0] || 'there';

  const riskClr  = RISK_COLOR(score);
  const { grade, label: gradeLabel } = getGrade(score);

  const headline =
    critical > 0
      ? `${critical} critical issue${critical !== 1 ? 's' : ''} require immediate action`
      : high > 0
      ? `${high} high-priority finding${high !== 1 ? 's' : ''} require triage`
      : totalV > 0
      ? `${totalV} open finding${totalV !== 1 ? 's' : ''} — no critical flaws`
      : 'No open vulnerabilities detected';

  const actionLink = critical > 0 ? (
    <Link
      href="/dashboard/findings?severity=critical"
      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sev-critical-text)] hover:underline no-underline"
    >
      <span>Critical triage</span>
      <ChevronRight size={13} strokeWidth={2.2} />
    </Link>
  ) : (
    <Link
      href="/dashboard/findings"
      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline no-underline"
    >
      <span>All findings</span>
      <ChevronRight size={13} strokeWidth={2.2} />
    </Link>
  );

  return (
    <section
      className={cn(
        '@container relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-default)] p-4 sm:p-5 shadow-xs transition-all hover:border-[var(--border-strong)] motion-safe:animate-[ptk-slide-up_350ms_ease-out_both]',
        'bg-gradient-to-b from-[color-mix(in_srgb,var(--status-success)_2.5%,var(--bg-card))] to-[var(--bg-card)]',
        'before:absolute before:top-0 before:left-0 before:right-0 before:h-[2px] before:bg-gradient-to-r before:from-[var(--status-success)]/40 before:via-[var(--accent-primary)]/60 before:to-transparent',
        className
      )}
    >
      <h2 className="sr-only">Security Posture</h2>

      {/* Header — Org Identity & Quick View */}
      <div className="border-b border-[var(--border-subtle)] pb-3">
        <OrgStrip lastScanAt={lastScanAt} actionLink={actionLink} />
      </div>

      {/* Body — Score Arc + Posture Summary + Score Trend Section */}
      <div className="mt-4 flex flex-col @[480px]:flex-row @[480px]:items-center justify-between gap-3 @[480px]:gap-3.5">
        {/* Left: Score Visual & Narrative */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {/* Score Visual */}
          <div className="relative flex shrink-0 items-center justify-center">
            <ScoreArc score={score} radius={38} />
          </div>

          {/* Narrative & Metrics */}
          <div className="flex flex-col min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-mono font-bold text-white shadow-xs tracking-wide"
                style={{ backgroundColor: riskClr }}
              >
                <span className="font-black bg-white/20 px-1 py-0.2 rounded text-[9.5px]">GRADE {grade}</span>
                <span>{gradeLabel}</span>
              </span>
            </div>

            <p className={`mt-1.5 font-bold text-xs sm:text-[13px] text-[var(--text-primary)] leading-tight ${critical > 0 ? '!text-[var(--sev-critical-text)]' : ''}`}>
              {headline}
            </p>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {critical > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-[var(--sev-critical)] px-2 py-0.5 font-mono text-[10.5px] font-bold text-white shadow-xs">
                  {critical} critical
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[var(--text-muted)]">
                  0 critical
                </span>
              )}
              {high > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-[var(--sev-high)] px-2 py-0.5 font-mono text-[10.5px] font-bold text-white shadow-xs">
                  {high} high
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[var(--text-muted)]">
                  0 high
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[var(--text-secondary)]">
                <strong className="font-mono text-[var(--text-primary)]">{totalV}</strong> open
              </span>
            </div>
          </div>
        </div>

        {/* Right: Compact Security Score Trend Section */}
        <div className="w-full @[480px]:w-auto shrink-0 flex justify-center @[480px]:justify-end">
          <ScoreTrendSection
            score={score}
            trend={trend}
            prevScore={prevScore}
            scoreHistory={scoreHistory}
          />
        </div>
      </div>
    </section>
  );
}
