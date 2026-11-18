'use client';
// src/features/dashboard/components/RiskDistribution.tsx
// FI-3 Section 4 — Risk Distribution. Three cards: severity breakdown
// (animated token-colored bars), assets by type, and the 30-day posture
// trend (ScoreHistoryChart). All colors/spacing via FI-1 tokens.

import Link from 'next/link';
import { Radar, TrendingUp, ShieldAlert, ArrowRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/cn';
import { DashCard } from './DashCard';
import { EmptyState } from './DashBits';
import { ScoreHistoryChart } from './ScoreHistoryChart';
import { SEVERITY_CFG } from './dashboard-types';
import type { ScorePoint } from './dashboard-types';

interface SeverityCounts {
  critical: number;
  high:     number;
  medium:   number;
  low:      number;
  info:     number;
}

interface AssetTypeCount {
  type:  string;
  count: number;
}

interface RiskDistributionProps {
  bySeverity:   SeverityCounts;
  assetTypes:   AssetTypeCount[];
  scoreHistory: ScorePoint[];
}

export function SeverityDistributionCard({
  bySeverity,
  className,
}: {
  bySeverity: SeverityCounts;
  className?: string;
}) {
  const severityRows = SEVERITY_CFG.map((cfg) => ({
    cfg,
    count: bySeverity[cfg.key] ?? 0,
  }));
  const total = severityRows.reduce((sum, row) => sum + row.count, 0);

  const urgentCount = (bySeverity.critical ?? 0) + (bySeverity.high ?? 0);
  const hygieneCount = (bySeverity.low ?? 0) + (bySeverity.info ?? 0);
  const hygienePct = total > 0 ? Math.round((hygieneCount / total) * 100) : 0;
  const criticalCount = bySeverity.critical ?? 0;
  const highCount = bySeverity.high ?? 0;

  return (
    <DashCard
      title="Severity distribution"
      subtitle={`${total} active finding${total !== 1 ? 's' : ''} by risk`}
      actions={
        <Link
          href="/dashboard/findings"
          className="inline-flex items-center gap-0.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline no-underline"
        >
          <span>All findings</span>
          <ArrowRight size={12} strokeWidth={2.2} />
        </Link>
      }
      className={cn('motion-safe:animate-[ptk-fade-in_300ms_ease-out_both] [animation-delay:150ms] flex flex-col justify-between', className)}
      bodyClassName="flex-1 flex flex-col justify-between min-h-0"
    >
      {total === 0 ? (
        <EmptyState
          icon={<Radar size={18} />}
          title="No findings detected"
          description="Run a security scan across targets to discover vulnerabilities."
        />
      ) : (
        <div className="flex flex-col justify-between h-full gap-3.5">
          {/* 1. Progress Bar List */}
          <ul className="flex flex-col gap-2.5 list-none m-0 p-0">
            {severityRows.map(({ cfg, count }) => {
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              const isUrgent = (cfg.key === 'critical' || cfg.key === 'high') && count > 0;
              return (
                <li key={cfg.key}>
                  <Link
                    href={`/dashboard/findings?severity=${cfg.key}`}
                    className="group flex flex-col gap-1 no-underline"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="size-2 rounded-full shrink-0"
                          style={{ backgroundColor: cfg.color }}
                        />
                        <span className={`font-bold text-[11px] sm:text-xs transition-colors ${
                          isUrgent ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                        } group-hover:text-[var(--accent-primary)]`}>
                          {cfg.label}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-1.5 tabular-nums">
                        <span className={`font-mono font-bold ${
                          isUrgent ? 'text-[var(--text-primary)] text-xs' : 'text-[var(--text-secondary)] text-xs'
                        }`}>
                          {count}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)] font-medium">
                          ({pct}%)
                        </span>
                      </div>
                    </div>

                    <div
                      className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                      role="progressbar"
                      aria-valuenow={count}
                      aria-valuemin={0}
                      aria-valuemax={total}
                      aria-label={`${cfg.label} findings`}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-500 ease-out group-hover:brightness-110"
                        style={{ width: `${pct}%`, backgroundColor: cfg.color }}
                      />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* 2. Executive Composition & SLA Telemetry Dock */}
          <div className="border-t border-[var(--border-subtle)] pt-3 flex flex-col gap-2.5">
            <div className="grid grid-cols-2 gap-2">
              {/* Urgent Flaws */}
              <div className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-2.5 shadow-2xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Urgent Remediation
                </span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className={`font-mono text-base font-bold ${
                    urgentCount > 0 ? 'text-[var(--sev-high)]' : 'text-[var(--status-success)]'
                  }`}>
                    {urgentCount}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {urgentCount === 0 ? 'All clear' : `${criticalCount} crit · ${highCount} high`}
                  </span>
                </div>
              </div>

              {/* Security Hygiene Ratio */}
              <div className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-2.5 shadow-2xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Security Hygiene
                </span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-mono text-base font-bold text-[var(--text-primary)]">
                    {hygienePct}%
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {hygieneCount} low & info
                  </span>
                </div>
              </div>
            </div>

            {/* SLA / Operational Triage Shortcut */}
            <div className="flex items-center justify-between text-xs pt-0.5">
              <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                {criticalCount === 0 ? (
                  <>
                    <CheckCircle2 size={12} strokeWidth={2.4} className="text-[var(--status-success)] shrink-0" />
                    <span>0 Critical flaws blocking release</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle size={12} strokeWidth={2.4} className="text-[var(--sev-critical)] shrink-0" />
                    <span>{criticalCount} Critical flaw{criticalCount !== 1 ? 's' : ''} require immediate SLA fix</span>
                  </>
                )}
              </span>

              {urgentCount > 0 && (
                <Link
                  href={criticalCount > 0 ? '/dashboard/findings?severity=critical' : '/dashboard/findings?severity=high'}
                  className="font-bold text-[11px] text-[var(--accent-primary)] hover:underline no-underline shrink-0"
                >
                  Triage {urgentCount} urgent &rarr;
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </DashCard>
  );
}

export function PostureTrendCard({
  scoreHistory,
  className,
}: {
  scoreHistory: ScorePoint[];
  className?: string;
}) {
  const hasHistory = scoreHistory.length >= 2;
  const currentScore = hasHistory ? scoreHistory[scoreHistory.length - 1].score : null;
  const initialScore = hasHistory ? scoreHistory[0].score : null;
  const rawDiff = currentScore !== null && initialScore !== null ? currentScore - initialScore : null;
  const roundedDiff = rawDiff !== null ? Math.round(rawDiff * 10) / 10 : null;
  const diffStr = roundedDiff !== null
    ? (roundedDiff >= 0 ? `+${Number.isInteger(roundedDiff) ? roundedDiff : roundedDiff.toFixed(1)}` : `${Number.isInteger(roundedDiff) ? roundedDiff : roundedDiff.toFixed(1)}`)
    : null;

  const formattedCurrentScore = currentScore !== null
    ? (Number.isInteger(currentScore) ? currentScore.toString() : (Math.round(currentScore * 10) / 10).toFixed(1))
    : null;

  return (
    <DashCard
      title="Security posture trend"
      subtitle="30-day recorded security score trajectory"
      actions={
        roundedDiff !== null && diffStr !== null && (
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
            roundedDiff >= 0
              ? 'bg-[var(--status-success)]/10 text-[var(--status-success)]'
              : 'bg-[var(--status-error)]/10 text-[var(--status-error)]'
          }`}>
            <TrendingUp size={12} strokeWidth={2.2} className={roundedDiff < 0 ? 'rotate-180' : ''} />
            <span>{diffStr} pts (30d)</span>
          </span>
        )
      }
      className={`motion-safe:animate-[ptk-fade-in_300ms_ease-out_both] [animation-delay:190ms] ${className ?? ''}`}
    >
      {scoreHistory.length < 2 ? (
        <EmptyState
          icon={<Radar size={18} />}
          title="Insufficient trend data"
          description="Security score trajectory builds automatically as periodic scans are executed."
        />
      ) : (
        <div className="w-full flex flex-col justify-between h-full">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="font-medium">Score Trajectory</span>
            {formattedCurrentScore !== null && (
              <span className="font-mono font-bold text-[var(--text-primary)]">
                {formattedCurrentScore}/100
              </span>
            )}
          </div>
          <div className="w-full pt-2">
            <ScoreHistoryChart data={scoreHistory} />
          </div>
        </div>
      )}
    </DashCard>
  );
}

export function RiskDistribution({ bySeverity, assetTypes, scoreHistory }: RiskDistributionProps) {
  return (
    <section aria-label="Security Telemetry" className="grid min-w-0 gap-4 lg:grid-cols-2">
      <SeverityDistributionCard bySeverity={bySeverity} />
      <PostureTrendCard scoreHistory={scoreHistory} />
    </section>
  );
}
