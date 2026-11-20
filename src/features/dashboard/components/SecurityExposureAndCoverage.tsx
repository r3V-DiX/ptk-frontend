'use client';
// src/features/dashboard/components/SecurityExposureAndCoverage.tsx
// CHUNK 1 — Supporting telemetry: Risk Exposure and Assessment Coverage.
// Consolidates perimeter vulnerability exposure and attack surface coverage
// into a unified, high-density supporting surface adjacent to Security Posture.
// Typography adheres to enterprise tokens; zero decorative gradients.

import Link from 'next/link';
import { AlertTriangle, ChevronRight, ShieldCheck, CheckCircle2, Clock3 } from 'lucide-react';
import CountUp from '@/components/ui/CountUp';
import { cn } from '@/lib/cn';

export interface SecurityExposureAndCoverageProps {
  totalV:        number;
  critical:      number;
  high:          number;
  newThisWeek:   number;
  assetsTotal:   number;
  assetsScanned: number;
  atRiskAssets:  number;
  className?:    string;
}

export function SecurityExposureAndCoverage({
  totalV,
  critical,
  high,
  newThisWeek,
  assetsTotal,
  assetsScanned,
  atRiskAssets,
  className,
}: SecurityExposureAndCoverageProps) {
  const medLow = Math.max(0, totalV - critical - high);
  const pendingAssets = Math.max(0, assetsTotal - assetsScanned);
  const coveragePct = assetsTotal > 0 ? Math.round((assetsScanned / assetsTotal) * 100) : null;

  return (
    <section
      className={cn(
        'relative flex flex-col justify-between rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs transition-all hover:border-[var(--border-strong)]',
        className
      )}
      aria-label="Risk Exposure and Perimeter Assessment Coverage"
    >
      {/* ── TOP SECTION: Risk Exposure ─────────────────────────────────────── */}
      <div className="flex flex-col">
        {/* Section Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-md bg-amber-500/10 text-[var(--sev-high)] border border-amber-500/20 shadow-2xs">
              <AlertTriangle size={13} strokeWidth={2.4} />
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Risk Exposure
            </span>
          </div>
          <Link
            href="/dashboard/findings?severity=critical"
            className="group inline-flex items-center gap-0.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline no-underline"
          >
            <span>Triage exposure</span>
            <ChevronRight size={13} strokeWidth={2.2} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>

        {/* Primary Metric: Total Open Findings */}
        <div className="mt-3 flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)]">
              <CountUp target={totalV} />
            </span>
            <span className="text-xs font-bold text-[var(--text-secondary)]">Open Findings</span>
          </div>
          <span className="font-mono text-[11px] text-[var(--text-muted)] font-medium">
            {newThisWeek > 0 ? `+${newThisWeek} new this wk` : 'Volume stable'}
          </span>
        </div>

        {/* Severity Telemetry Chips */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          {/* Critical Chip */}
          <div className="flex flex-col justify-between rounded-xl border border-rose-200/80 bg-rose-50/60 p-2 sm:px-2.5 sm:py-2 transition-all dark:border-rose-900/40 dark:bg-rose-950/20">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                Critical
              </span>
              <span className="size-1.5 rounded-full bg-rose-600" />
            </div>
            <span className="mt-1 font-mono text-base font-black text-rose-950 dark:text-rose-200">
              <CountUp target={critical} />
            </span>
          </div>

          {/* High Chip */}
          <div className="flex flex-col justify-between rounded-xl border border-amber-200/80 bg-amber-50/60 p-2 sm:px-2.5 sm:py-2 transition-all dark:border-amber-900/40 dark:bg-amber-950/20">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                High
              </span>
              <span className="size-1.5 rounded-full bg-amber-600" />
            </div>
            <span className="mt-1 font-mono text-base font-black text-amber-950 dark:text-amber-200">
              <CountUp target={high} />
            </span>
          </div>

          {/* Medium & Low Chip */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-2 sm:px-2.5 sm:py-2 transition-all dark:border-slate-800 dark:bg-slate-900/40">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Med / Low
              </span>
              <span className="size-1.5 rounded-full bg-slate-400" />
            </div>
            <span className="mt-1 font-mono text-base font-black text-slate-900 dark:text-slate-200">
              <CountUp target={medLow} />
            </span>
          </div>
        </div>
      </div>

      {/* ── DIVIDER ────────────────────────────────────────────────────────── */}
      <div className="my-4 border-t border-[var(--border-subtle)]" />

      {/* ── BOTTOM SECTION: Assessment Coverage ───────────────────────────── */}
      <div className="flex flex-col">
        {/* Section Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-md bg-emerald-500/10 text-[var(--status-success)] border border-emerald-500/20 shadow-2xs">
              <ShieldCheck size={13} strokeWidth={2.4} />
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Assessment Coverage
            </span>
          </div>
          <Link
            href="/dashboard/targets"
            className="group inline-flex items-center gap-0.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline no-underline"
          >
            <span>View assets</span>
            <ChevronRight size={13} strokeWidth={2.2} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>

        {/* Primary Metric: Coverage Percentage */}
        <div className="mt-3 flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)]">
              {coveragePct !== null ? (
                <>
                  <CountUp target={coveragePct} />
                  <span>%</span>
                </>
              ) : (
                'N/A'
              )}
            </span>
            <span className="text-xs font-bold text-[var(--text-secondary)]">Surface Assessed</span>
          </div>
          <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
            {assetsScanned} / {assetsTotal} Targets
          </span>
        </div>

        {/* Progress Bar */}
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shadow-inner">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out shadow-xs"
            style={{
              width: `${coveragePct ?? 0}%`,
              backgroundColor:
                (coveragePct ?? 0) >= 90
                  ? 'var(--status-success)'
                  : (coveragePct ?? 0) >= 60
                  ? 'var(--status-warning)'
                  : 'var(--status-error)',
            }}
          />
        </div>

        {/* Perimeter Telemetry Grid */}
        <div className="mt-3 flex items-center justify-between text-xs">
          {/* Assessed */}
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
            <CheckCircle2 size={12} strokeWidth={2.4} className="text-[var(--status-success)]" />
            <span><strong className="text-[var(--text-primary)] font-mono">{assetsScanned}</strong> Assessed</span>
          </span>

          {/* At-Risk Assets */}
          {atRiskAssets > 0 ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--sev-high)]">
              <AlertTriangle size={12} strokeWidth={2.4} />
              <span><strong className="font-mono">{atRiskAssets}</strong> At Risk</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--status-success)]">
              <CheckCircle2 size={12} strokeWidth={2.4} />
              <span>0 At Risk</span>
            </span>
          )}

          {/* Pending */}
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)]">
            <Clock3 size={11} strokeWidth={2} />
            <span>{pendingAssets > 0 ? `${pendingAssets} Pending` : 'Full Coverage'}</span>
          </span>
        </div>
      </div>
    </section>
  );
}
