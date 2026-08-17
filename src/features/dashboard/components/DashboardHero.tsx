'use client';
// src/features/dashboard/components/DashboardHero.tsx
// FI-3.6 Section 1 — Executive Hero. ONE cohesive surface (no internal card
// borders): a header row carries org identity + workspace + plan + health +
// last sync on the left and the primary actions on the right; the body flows
// score → posture → findings → activity → AI recommendation in a single
// glance. All data is derived from props or existing hooks — no new fetches,
// no duplicate requests (the briefing itself is fetched once by AiSummary).
// Typography follows the token-driven .dash-* scale; icons are lucide-only.

import Link from 'next/link';
import {
  TrendingUp, TrendingDown, Minus, ShieldCheck, Play, ScanSearch,
  Sparkles, ArrowUpRight, ArrowDownRight, Building2, Globe, ChevronRight, Home,
} from 'lucide-react';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';
import { useShellStore } from '@/lib/store/shellStore';
import { useWorkspaceStore } from '@/lib/store/workspaceStore';
import { getWorkspaceMeta } from '@/lib/shell/workspaces';
import ScoreArc from '@/components/ui/ScoreArc';
import { timeAgo } from '@/lib/utils/time';
import {
  POSTURE_LABEL,
  POSTURE_COLOR,
  RISK_LABEL,
  RISK_COLOR,
  TREND_LABEL,
  TREND_COLOR,
} from './dashboard-types';
import type { ScorePoint } from './dashboard-types';

interface DashboardHeroProps {
  score:         number;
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

function ScoreDelta({ score, prevScore }: { score: number; prevScore: number | null }) {
  if (prevScore == null) return null;
  const delta = score - prevScore;
  const up = delta >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  const color = up ? 'var(--score-up)' : 'var(--score-down)';
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold"
      style={{ color, backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)` }}
    >
      <Icon size={13} strokeWidth={2} />
      {up ? '+' : ''}{delta}
      <span className="font-medium text-muted-foreground">vs {prevScore}</span>
    </span>
  );
}

// ─── Score sparkline — real 30-day history; answers "what changed" at a glance
//     without any new fetch (the shell already loads score-history). ──────────

function ScoreSparkline({ data }: { data: ScorePoint[] }) {
  const W = 148, H = 34, P = 3;
  const values = data.map((d) => d.score);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 10);
  const x = (i: number) => P + (i / (data.length - 1)) * (W - P * 2);
  const y = (v: number) => H - P - ((v - min) / span) * (H - P * 2);
  const pts = data.map((d, i) => `${x(i).toFixed(1)},${y(d.score).toFixed(1)}`);
  const color = POSTURE_COLOR(values[values.length - 1]);

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="hero-score-spark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={`M ${pts.join(' L ')} L ${x(data.length - 1).toFixed(1)},${H - P} L ${x(0).toFixed(1)},${H - P} Z`}
        fill="url(#hero-score-spark)"
      />
      <path
        d={`M ${pts.join(' L ')}`}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ─── Asset coverage — honest proxy for confidence ────────────────────────────

function Coverage({ scanned, total }: { scanned: number; total: number }) {
  if (total === 0) return null;
  const pct = Math.round((scanned / total) * 100);
  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-medium">Asset coverage</span>
        <span className="font-semibold tabular-nums text-secondary-foreground">{scanned}/{total} · {pct}%</span>
      </div>
      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-hover)]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[var(--accent-primary)] to-[color-mix(in_srgb,var(--accent-primary)_55%,var(--status-success))] transition-[width] duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ─── Org context strip — identity + workspace + plan + health + sync ─────────

function OrgStrip({ lastScanAt }: { lastScanAt: string | null }) {
  const { activeOrg } = useOrgs();
  const { isPersonalContext } = usePersonalContext();
  const ws = useWorkspaceStore((s) => s.active);
  const wsLabel = getWorkspaceMeta(ws)?.label;
  const plan = activeOrg?.plan
    ? activeOrg.plan.charAt(0).toUpperCase() + activeOrg.plan.slice(1)
    : null;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
      <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
        {isPersonalContext ? (
          <>
            <Home size={15} strokeWidth={2} className="text-[var(--accent-primary)]" />
            Personal Workspace
          </>
        ) : (
          <>
            <ShieldCheck size={15} strokeWidth={2} className="text-[var(--accent-primary)]" />
            {activeOrg?.name || 'Your organization'}
          </>
        )}
      </span>

      {!isPersonalContext && wsLabel && (
        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-[var(--bg-elevated)] px-2 py-0.5 text-xs font-medium text-secondary-foreground">
          <Building2 size={12} strokeWidth={2} /> {wsLabel}
        </span>
      )}

      {!isPersonalContext && plan && (
        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-[var(--bg-elevated)] px-2 py-0.5 text-xs font-medium text-secondary-foreground">
          <Globe size={12} strokeWidth={2} /> Plan: {plan}
        </span>
      )}

      <span className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--status-success)_12%,transparent)] px-2 py-0.5 text-xs font-semibold text-[var(--status-success)]">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--status-success)]" />
        Operational
      </span>

      <span className="text-xs text-muted-foreground">
        {lastScanAt ? `Synced ${timeAgo(lastScanAt)}` : 'No scans yet'}
      </span>
    </div>
  );
}

// ─── Executive Hero ───────────────────────────────────────────────────────────

export function DashboardHero({
  score, trend, prevScore, critical, high, totalV,
  newThisWeek, fixedTotal, scansThisWeek, activeScans, lastScanAt,
  assetsScanned, assetsTotal, scoreHistory,
}: DashboardHeroProps) {
  const { user } = useAuth();
  const openCopilot = useShellStore((s) => s.openCopilot);
  const fullName = getFullName(user);
  const firstName = fullName.split(' ')[0] || 'there';

  const color    = POSTURE_COLOR(score);
  const label    = POSTURE_LABEL(score);
  const riskClr  = RISK_COLOR(score);
  const trendClr = TREND_COLOR(trend);
  const TrendIcon = trend === 'improving'
    ? TrendingUp
    : trend === 'declining' || trend === 'worsening' ? TrendingDown : Minus;

  const headline =
    critical > 0 ? `${critical} critical issue${critical !== 1 ? 's' : ''} require${critical === 1 ? 's' : ''} immediate action`
    : high > 0   ? `${high} high-severity issue${high !== 1 ? 's' : ''} need${high === 1 ? 's' : ''} attention`
    : totalV > 0 ? `${totalV} open findings — no critical issues`
    :              'No open vulnerabilities detected';

  return (
    <section className="dash-hero relative min-w-0 overflow-hidden rounded-lg border border-border bg-card shadow-card motion-safe:animate-[ptk-slide-up_350ms_ease-out_both]">
      {/* Section heading — the page's single h1 ("Security Dashboard") is
          owned by DashboardShell; the hero contributes the first h2. */}
      <h2 className="sr-only">Security Overview</h2>

      {/* ── Header — org identity + actions ─────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-border px-5 py-3.5">
        <OrgStrip lastScanAt={lastScanAt} />

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/scans/new"
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3.5 py-2 text-sm font-semibold text-[var(--text-inverse)] no-underline transition-[background-color,box-shadow,transform] duration-150 ease-out hover:bg-[color-mix(in_srgb,var(--accent-primary)_88%,white)] hover:shadow-md motion-safe:active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          >
            <Play size={14} fill="currentColor" /> New Scan
          </Link>
          {critical > 0 ? (
            <Link
              href="/dashboard/findings?severity=critical"
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] px-3.5 py-2 text-sm font-medium text-[var(--sev-critical-text)] no-underline transition-colors hover:border-[var(--sev-critical-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sev-critical-text)]"
            >
              <ScanSearch size={14} strokeWidth={2} /> View critical
            </Link>
          ) : (
            <Link
              href="/dashboard/findings"
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-border px-3.5 py-2 text-sm text-secondary-foreground no-underline transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              All findings →
            </Link>
          )}
        </div>
      </div>

      {/* ── Body — score flows into the narrative, no dividers ─────── */}
      <div className="grid gap-6 px-5 py-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.6fr)] lg:gap-10 lg:px-6 lg:py-6">
        {/* Score — halo + arc + trend + 30-day sparkline */}
        <div className="flex min-w-0 flex-col items-center justify-center gap-3 lg:flex-row lg:items-center lg:gap-6">
          <div className="dash-score-halo relative flex shrink-0 items-center justify-center">
            <ScoreArc score={score} radius={46} />
          </div>
          <div className="flex min-w-0 flex-col items-center gap-2 lg:items-start">
            <span
              className="rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wide"
              style={{ color: riskClr, backgroundColor: `color-mix(in srgb, ${riskClr} 14%, transparent)` }}
            >
              {RISK_LABEL(score)}
            </span>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <TrendIcon size={13} strokeWidth={2} style={{ color: trendClr }} />
              <span style={{ color: trendClr }}>{TREND_LABEL(trend)}</span>
              <span>·</span>
              <span style={{ color }}>{label}</span>
            </div>
            <ScoreDelta score={score} prevScore={prevScore} />

            {scoreHistory.length >= 2 && (
              <div className="mt-0.5 flex flex-col items-center gap-1 lg:items-start">
                <ScoreSparkline data={scoreHistory} />
                <span className="dash-caption">Score · last 30 days</span>
              </div>
            )}
          </div>
        </div>

        {/* Narrative + findings + activity + AI recommendation */}
        <div className="flex min-w-0 flex-col justify-center gap-3">
          <p
            className={`dash-narrative ${critical > 0 ? '!text-[var(--sev-critical-text)]' : ''}`}
          >
            {firstName}, {headline.charAt(0).toLowerCase() + headline.slice(1)}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--sev-critical-text)]">
              {critical} critical
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--sev-high-border)] bg-[var(--sev-high-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--sev-high-text)]">
              {high} high
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-secondary-foreground">
              {totalV} open
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            <span><b className="font-semibold text-secondary-foreground">{newThisWeek}</b> new this week</span>
            <span><b className="font-semibold text-secondary-foreground">{fixedTotal}</b> resolved</span>
            <span><b className="font-semibold text-secondary-foreground">{scansThisWeek}</b> scans this week</span>
            {activeScans > 0 && (
              <span className="inline-flex items-center gap-1.5 text-[var(--score-up)]">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--score-up)] opacity-70 motion-reduce:hidden" />
                  <span className="relative inline-flex size-2 rounded-full bg-[var(--score-up)]" />
                </span>
                {activeScans} running
              </span>
            )}
          </div>

          <Coverage scanned={assetsScanned} total={assetsTotal} />

          {lastScanAt && (
            <span className="dash-caption">
              Updated <b className="font-semibold text-secondary-foreground">{timeAgo(lastScanAt)}</b>
            </span>
          )}

          {/* AI recommendation affordance — no fetch, opens the drawer */}
          <button
            type="button"
            onClick={openCopilot}
            className="inline-flex w-fit items-center gap-1.5 rounded-md border border-border bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-[var(--accent-border)] hover:text-secondary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          >
            <Sparkles size={13} strokeWidth={2} className="text-[var(--accent-primary)]" />
            <span className="font-medium">AI operational briefing</span>
            <span className="inline-flex items-center text-[var(--accent-primary)]">
              Open <ChevronRight size={12} strokeWidth={2} />
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
