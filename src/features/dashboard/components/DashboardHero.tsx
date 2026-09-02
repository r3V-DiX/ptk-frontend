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
  TrendingUp, TrendingDown, Minus, ShieldCheck, Play, ScanSearch,
  Sparkles, ArrowUpRight, ArrowDownRight, Building2, Globe, ChevronRight, Home, Plus,
} from 'lucide-react';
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

function formatScoreVal(v: number): string {
  const rounded = Math.round(v * 10) / 10;
  return Number.isInteger(rounded) ? rounded.toString() : rounded.toFixed(1);
}

function ScoreDelta({ score, prevScore }: { score: number; prevScore: number | null }) {
  if (prevScore == null) return null;
  const rawDelta = score - prevScore;
  const roundedDelta = Math.round(rawDelta * 10) / 10;
  const up = roundedDelta >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  const color = up ? 'var(--score-up)' : 'var(--score-down)';
  const deltaStr = (up ? '+' : '') + (Number.isInteger(roundedDelta) ? roundedDelta.toString() : roundedDelta.toFixed(1));

  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold"
      style={{ color, backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)` }}
    >
      <Icon size={13} strokeWidth={2} />
      {deltaStr}
      <span className="font-medium text-muted-foreground">vs {formatScoreVal(prevScore)}</span>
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
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon
        points={`${P},${H - P} ${pts.join(' ')} ${W - P},${H - P}`}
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

            <div className="flex items-center gap-2 min-w-0 truncate">
              <h1 className="text-sm sm:text-base font-black text-[var(--text-primary)] tracking-tight m-0 truncate">
                {isPersonalContext ? 'Personal Workspace' : (activeOrg?.name || 'Security Organization')}
              </h1>
              {!isPersonalContext && <RoleBadge role={role} />}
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <p className="text-xs text-[var(--text-secondary)] m-0 flex items-center flex-wrap gap-1 font-medium">
            <span>Welcome back, <strong className="text-[var(--text-primary)] font-semibold">{displayName}</strong></span>
            <span className="text-[var(--text-muted)]">•</span>
            <span className="text-[var(--text-muted)]">{isPersonalContext ? 'Individual Scope' : 'Posture Overview'}</span>
          </p>

          <div className="flex items-center flex-wrap gap-2 flex-shrink-0">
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

            <span className="inline-flex items-center gap-1 rounded-lg bg-[color-mix(in_srgb,var(--status-success)_12%,transparent)] border border-[color-mix(in_srgb,var(--status-success)_20%,transparent)] px-2 py-0.5 text-[10px] font-bold text-[var(--status-success)] shadow-2xs">
              <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[var(--status-success)]" />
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

export function DashboardHero({
  score, trend, prevScore, critical, high, totalV,
  newThisWeek, fixedTotal, scansThisWeek, activeScans, lastScanAt,
  assetsScanned, assetsTotal, scoreHistory, className,
}: DashboardHeroProps & { className?: string }) {
  const { user } = useAuth();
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
    critical > 0 ? `${critical} critical issue${critical !== 1 ? 's' : ''} require immediate action`
    : high > 0   ? `${high} high-severity issue${high !== 1 ? 's' : ''} need attention`
    : totalV > 0 ? `${totalV} open findings — no critical flaws`
    :              'No open vulnerabilities detected';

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
    <section className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 shadow-xs transition-all hover:border-[var(--border-strong)] motion-safe:animate-[ptk-slide-up_350ms_ease-out_both] ${className ?? ''}`}>
      <h2 className="sr-only">Security Posture</h2>

      {/* Header — Org Identity & Quick View */}
      <div className="border-b border-[var(--border-subtle)] pb-3">
        <OrgStrip lastScanAt={lastScanAt} actionLink={actionLink} />
      </div>

      {/* Body — Score Arc + Posture Summary */}
      <div className="mt-4 flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
        {/* Score Visual */}
        <div className="relative flex shrink-0 items-center justify-center">
          <ScoreArc score={score} radius={44} />
        </div>

        {/* Narrative & Metrics */}
        <div className="flex flex-col min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wide"
              style={{ color: riskClr, backgroundColor: `color-mix(in srgb, ${riskClr} 14%, transparent)` }}
            >
              {RISK_LABEL(score)}
            </span>
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <TrendIcon size={13} strokeWidth={2} style={{ color: trendClr }} />
              <span style={{ color: trendClr }}>{TREND_LABEL(trend)}</span>
              <span>·</span>
              <span style={{ color }}>{label}</span>
            </div>
            <ScoreDelta score={score} prevScore={prevScore} />
          </div>

          <p className={`mt-2 font-medium text-xs sm:text-sm text-[var(--text-primary)] leading-snug truncate ${critical > 0 ? '!text-[var(--sev-critical-text)] font-semibold' : ''}`}>
            {headline}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sev-critical-text)]">
              {critical} critical
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--sev-high-border)] bg-[var(--sev-high-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sev-high-text)]">
              {high} high
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
              {totalV} open
            </span>
          </div>

          {scoreHistory.length >= 2 && (
            <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <ScoreSparkline data={scoreHistory} />
              <span className="text-[10px] text-[var(--text-muted)] font-mono">30d trend</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
