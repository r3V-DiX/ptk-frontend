'use client';
// src/features/dashboard/components/DashBits.tsx
// Tiny shared bits used by several dashboard sections: the "view all"
// link, the empty-state block, a severity badge, and the inline widget
// status (loading / unavailable). Token-driven via Tailwind + FI-1 vars.

import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  Activity,
  ShieldCheck,
  Clock3,
  Layers,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { timeAgo } from '@/lib/utils/time';
import type { DashboardTarget } from './dashboard-types';

// ─── MoreLink — "View all →" header action ─────────────────────────────────

export function MoreLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      className="group/ml inline-flex items-center gap-0.5 whitespace-nowrap text-xs font-medium text-[var(--accent-primary)] transition-opacity hover:underline"
    >
      {label}
      <ChevronRight
        aria-hidden="true"
        size={12}
        strokeWidth={2}
        className="transition-transform duration-150 ease-out group-hover/ml:translate-x-0.5"
      />
    </a>
  );
}

// ─── Severity badge ─────────────────────────────────────────────────────────

const SEV_MAP: Record<string, { bg: string }> = {
  critical: { bg: 'var(--sev-critical)' },
  high:     { bg: 'var(--sev-high)' },
  medium:   { bg: 'var(--sev-medium)' },
  low:      { bg: 'var(--sev-low)' },
  info:     { bg: 'var(--sev-info)' },
};

export function SevBadge({ severity, className }: { severity: string; className?: string }) {
  const sevKey = severity?.toLowerCase();
  const cfg = SEV_MAP[sevKey] ?? SEV_MAP.info;
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-white shadow-2xs',
        className,
      )}
      style={{ backgroundColor: cfg.bg }}
    >
      {severity}
    </span>
  );
}

// ─── Empty state ────────────────────────────────────────────────────────────

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: string;
  ctaLabel?: string;
  ctaHref?: string;
  className?: string;
}

export function EmptyState({ icon, title, description, ctaLabel, ctaHref, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2.5 px-5 py-9 text-center', className)}>
      <div className="flex size-11 items-center justify-center rounded-md border border-border bg-[var(--bg-elevated)] text-muted-foreground">
        {icon}
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {description && <p className="mt-0 max-w-[300px] text-xs leading-relaxed text-muted-foreground">{description}</p>}
      {ctaLabel && ctaHref && (
        <a
          href={ctaHref}
          className="mt-1 inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-inverse)] no-underline"
        >
          {ctaLabel}
        </a>
      )}
    </div>
  );
}

// ─── Widget inline status (self-fetching widgets) ───────────────────────────

export function WidgetState({ loading, message }: { loading: boolean; message?: string }) {
  return (
    <div className="flex items-center gap-2 px-4 py-4 text-xs text-muted-foreground">
      {loading && <span className="size-3 rounded-full border-[1.5px] border-[var(--accent-primary)] border-t-transparent animate-[ptk-spin_0.7s_linear_infinite]" />}
      {message}
    </div>
  );
}

// ─── Scan Health & Asset Coverage (Chunk 3 Security Foundation) ───────────────

interface ScanHealthAndCoverageProps {
  totalScans: number;
  completedScans: number;
  failedScans: number;
  activeScans: number;
  lastScanAt: string | null;
  targets: DashboardTarget[];
}

export function ScanHealthCard({
  totalScans,
  completedScans,
  failedScans,
  activeScans,
  lastScanAt,
  className,
}: {
  totalScans: number;
  completedScans: number;
  failedScans: number;
  activeScans: number;
  lastScanAt: string | null;
  className?: string;
}) {
  const closedScans = completedScans + failedScans;
  const successRate = closedScans > 0 ? Math.round((completedScans / closedScans) * 100) : totalScans > 0 ? 100 : null;

  return (
    <div className={`flex flex-col justify-between rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 shadow-xs transition-all hover:border-[var(--border-strong)] ${className ?? ''}`}>
      <div>
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] shadow-2xs">
              <Activity size={14} strokeWidth={2.2} />
            </span>
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
                Scan Health
              </h2>
              <span className="text-[11px] text-[var(--text-muted)] font-medium">Pipeline reliability</span>
            </div>
          </div>
          <Link
            href="/dashboard/scans"
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline no-underline"
          >
            <span>View scans</span>
            <ChevronRight size={13} strokeWidth={2.2} />
          </Link>
        </div>

        <div className="mt-4 flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-primary)]">
              {successRate !== null ? `${successRate}%` : 'N/A'}
            </span>
            <span className="text-xs font-bold text-[var(--text-secondary)]">success rate</span>
          </div>
          {lastScanAt && (
            <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
              <Clock3 size={12} strokeWidth={2} />
              <span>Last {timeAgo(lastScanAt)}</span>
            </span>
          )}
        </div>

        {/* Health status bar */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${successRate ?? 0}%`,
              backgroundColor: (successRate ?? 0) >= 95 ? 'var(--status-success)' : (successRate ?? 0) >= 80 ? 'var(--status-warning)' : 'var(--status-error)',
            }}
          />
        </div>

        {/* Breakdown Pills */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2.5 py-2">
            <span className="flex items-center gap-1 text-[10px] font-semibold text-[var(--status-success)] truncate">
              <CheckCircle2 size={11} strokeWidth={2.2} />
              <span>Success</span>
            </span>
            <span className="mt-0.5 font-mono text-base font-bold text-[var(--text-primary)]">{completedScans}</span>
          </div>

          <div className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2.5 py-2">
            <span className="flex items-center gap-1 text-[10px] font-semibold text-[var(--status-error)] truncate">
              <XCircle size={11} strokeWidth={2.2} />
              <span>Failed</span>
            </span>
            <span className="mt-0.5 font-mono text-base font-bold text-[var(--text-primary)]">{failedScans}</span>
          </div>

          <div className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2.5 py-2">
            <span className="flex items-center gap-1 text-[10px] font-semibold text-[var(--accent-primary)] truncate">
              <Loader2 size={11} strokeWidth={2.2} className={activeScans > 0 ? 'animate-spin' : ''} />
              <span>Active</span>
            </span>
            <span className="mt-0.5 font-mono text-base font-bold text-[var(--text-primary)]">{activeScans}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SecurityCoverageCard({
  targets,
  className,
}: {
  targets: DashboardTarget[];
  className?: string;
}) {
  const totalAssets = targets.length;
  const scannedAssets = targets.filter((t) => (t.stats?.total_scans ?? 0) > 0).length;
  const atRiskAssets = targets.filter(
    (t) => (t.stats?.open_findings_critical ?? 0) > 0 || (t.stats?.open_findings_high ?? 0) > 0,
  ).length;
  const pendingAssets = totalAssets - scannedAssets;
  const coveragePct = totalAssets > 0 ? Math.round((scannedAssets / totalAssets) * 100) : null;

  return (
    <div className={`flex flex-col justify-between rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 shadow-xs transition-all hover:border-[var(--border-strong)] ${className ?? ''}`}>
      <div>
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] shadow-2xs">
              <ShieldCheck size={14} strokeWidth={2.2} />
            </span>
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
                Security Coverage
              </h2>
              <span className="text-[11px] text-[var(--text-muted)] font-medium">Attack surface depth</span>
            </div>
          </div>
          <Link
            href="/dashboard/targets"
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline no-underline"
          >
            <span>View assets</span>
            <ChevronRight size={13} strokeWidth={2.2} />
          </Link>
        </div>

        <div className="mt-4 flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-primary)]">
              {coveragePct !== null ? `${coveragePct}%` : 'N/A'}
            </span>
            <span className="text-xs font-bold text-[var(--text-secondary)]">Assets assessed</span>
          </div>
          <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
            {scannedAssets} / {totalAssets}
          </span>
        </div>

        {/* Coverage progress bar */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[var(--accent-primary)] to-[var(--status-success)] transition-all duration-500 ease-out"
            style={{ width: `${coveragePct ?? 0}%` }}
          />
        </div>

        {/* Breakdown Pills — 3-tile telemetry grid mirroring ScanHealthCard */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {/* 1. Assessed Assets */}
          <div className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2.5 py-2">
            <span className="flex items-center gap-1 text-[10px] font-semibold text-[var(--status-success)] truncate">
              <CheckCircle2 size={11} strokeWidth={2.2} />
              <span>Assessed</span>
            </span>
            <span className="mt-0.5 font-mono text-base font-bold text-[var(--text-primary)]">{scannedAssets}</span>
          </div>

          {/* 2. At Risk Assets */}
          <div className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2.5 py-2">
            <span className={`flex items-center gap-1 text-[10px] font-semibold truncate ${
              atRiskAssets > 0 ? 'text-[var(--sev-high)]' : 'text-[var(--text-muted)]'
            }`}>
              <AlertTriangle size={11} strokeWidth={2.2} />
              <span>At Risk</span>
            </span>
            <span className="mt-0.5 font-mono text-base font-bold text-[var(--text-primary)]">{atRiskAssets}</span>
          </div>

          {/* 3. Pending / Unscanned */}
          <div className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-2.5 py-2">
            <span className="flex items-center gap-1 text-[10px] font-semibold text-[var(--text-muted)] truncate">
              <Clock3 size={11} strokeWidth={2.2} />
              <span>Pending</span>
            </span>
            <span className="mt-0.5 font-mono text-base font-bold text-[var(--text-primary)]">{pendingAssets}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ScanHealthAndCoverage({
  totalScans,
  completedScans,
  failedScans,
  activeScans,
  lastScanAt,
  targets,
}: ScanHealthAndCoverageProps) {
  return (
    <section aria-label="Scan Health and Coverage" className="grid gap-4 md:grid-cols-2">
      <ScanHealthCard
        totalScans={totalScans}
        completedScans={completedScans}
        failedScans={failedScans}
        activeScans={activeScans}
        lastScanAt={lastScanAt}
      />
      <SecurityCoverageCard targets={targets} />
    </section>
  );
}
