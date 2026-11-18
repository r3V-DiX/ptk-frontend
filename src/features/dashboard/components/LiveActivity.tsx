'use client';
// src/features/dashboard/components/LiveActivity.tsx
// FI-4.5 — Live Activity refined SOC feed. Improved spacing, typography,
// and tool chip compression while preserving the three-tier architecture.
// Icons: lucide-react only, strokeWidth={2}, tokens only.

import Link from 'next/link';
import {
  Activity, AlertTriangle, Ban, ChevronRight, Clock3, FileSearch, Globe,
  Loader2, ScanSearch, Search, Server, ShieldCheck, Timer,
} from 'lucide-react';
import { DashCard } from './DashCard';
import { MoreLink, EmptyState } from './DashBits';
import { timeAgo } from '@/lib/utils/time';
import type { RecentScanItem, ScanStatus } from './dashboard-types';

interface LiveActivityProps {
  recentScans: RecentScanItem[];
  className?: string;
}

interface StatusCfg {
  label: string;
  color: string;
  icon: typeof Clock3;
  pulse?: boolean;
}

interface GroupedScan {
  key: string;
  scan: RecentScanItem;
  target: string;
  count: number;
}

function groupConsecutiveByTarget(scans: RecentScanItem[]): GroupedScan[] {
  const groups: GroupedScan[] = [];
  for (const scan of scans) {
    const last = groups[groups.length - 1];
    if (last && last.target === scan.target) {
      last.count += 1;
      // keep `last.scan` as the most recent (first-seen) one — recentScans
      // is assumed newest-first, so don't overwrite it
    } else {
      groups.push({ key: scan.id, scan, target: scan.target, count: 1 });
    }
  }
  return groups;
}

const STATUS_CFG: Record<ScanStatus, StatusCfg> = {
  completed:    { label: 'Completed',    color: 'var(--status-success)', icon: ShieldCheck },
  running:      { label: 'Running',      color: 'var(--score-up)',       icon: Loader2, pulse: true },
  queued:       { label: 'Queued',       color: 'var(--text-muted)',     icon: FileSearch },
  initializing: { label: 'Initializing', color: 'var(--accent-primary)', icon: ScanSearch, pulse: true },
  cancelling:   { label: 'Cancelling',   color: 'var(--sev-medium)',     icon: Clock3, pulse: true },
  failed:       { label: 'Failed',       color: 'var(--sev-critical)',   icon: AlertTriangle },
  timeout:      { label: 'Timeout',      color: 'var(--sev-critical)',   icon: AlertTriangle },
  cancelled:    { label: 'Cancelled',    color: 'var(--text-muted)',     icon: Ban },
};

function fmtDuration(seconds: number | null): string | null {
  if (seconds == null || seconds <= 0) return null;
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

/** Globe for hostnames/domains, Server for IP literals. */
function targetKind(target: string): 'domain' | 'ip' {
  return /^(\d{1,3}\.){3}\d{1,3}$/.test(target) || target.includes(':') ? 'ip' : 'domain';
}

// Tools are tertiary metadata. Show at most two chips, then collapse the rest
// behind a "+N tools" chip whose native tooltip expands the full list.
const MAX_TOOLS = 2;

function ScanRow({ scan, count = 1, isLast }: { scan: RecentScanItem; count?: number; isLast: boolean }) {
  const normStatus = (scan.status || '').toLowerCase();
  const cfg = STATUS_CFG[normStatus as ScanStatus] ?? STATUS_CFG[scan.status] ?? STATUS_CFG.completed;
  const Icon = cfg.icon;
  const isRunning = normStatus === 'running' || normStatus === 'initializing';
  const duration = fmtDuration(scan.duration_seconds);
  const findingsCount = (scan as any).findings_count ?? scan.vulnerabilities_found ?? 0;
  const hasFindings = findingsCount > 0;
  const TargetIcon = targetKind(scan.target) === 'ip' ? Server : Globe;

  return (
    <li className="relative flex gap-3 pl-1">
      {/* Rail — status node + connector. The connector stops before the last
          row so the timeline never dangles an open line at the bottom. */}
      <div className="flex flex-col items-center">
        <span
          aria-hidden="true"
          className="flex size-7 shrink-0 items-center justify-center rounded-full text-white shadow-xs"
          style={{ backgroundColor: cfg.color }}
        >
          <Icon size={13} strokeWidth={2.4} className="text-white" />
        </span>
        {!isLast && <span aria-hidden="true" className="mt-1 w-px flex-1 bg-[var(--border-subtle)]" />}
      </div>

      {/* Content — whole row links to the scan detail */}
      <div className="min-w-0 flex-1 pb-3.5">
        <Link
          href={`/dashboard/scans/${scan.id}`}
          className="group/link -mx-1.5 flex flex-col gap-1.5 rounded-xl px-2.5 py-1.5 no-underline transition-all hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)]"
        >
          {/* Main Row: Responsive 3-Column Balanced Layout */}
          <div className="flex flex-col sm:grid sm:grid-cols-12 sm:items-center gap-2">
            {/* Col 1: Target domain + Tools (sm:col-span-6) */}
            <div className="sm:col-span-6 flex flex-col min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <TargetIcon
                  aria-hidden="true"
                  size={13.5}
                  strokeWidth={2}
                  className="shrink-0 text-[var(--text-muted)] group-hover/link:text-[var(--accent-primary)] transition-colors"
                />
                <span className="truncate font-mono text-xs sm:text-[13px] font-bold text-[var(--text-primary)] group-hover/link:text-[var(--accent-primary)] transition-colors">
                  {scan.target}
                </span>
                {count > 1 && (
                  <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[var(--text-secondary)] shadow-2xs shrink-0">
                    · {count} scans
                  </span>
                )}
              </div>

              {/* Tools chips directly below target */}
              {scan.tools_used && scan.tools_used.length > 0 && (
                <div className="mt-1 flex flex-wrap items-center gap-1.5 min-w-0">
                  <ScanSearch aria-hidden="true" size={11} strokeWidth={2} className="shrink-0 text-[var(--text-muted)]" />
                  {scan.tools_used.slice(0, MAX_TOOLS).map((tool) => (
                    <span
                      key={tool}
                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.2 font-mono text-[10px] text-[var(--text-secondary)]"
                    >
                      {tool}
                    </span>
                  ))}
                  {scan.tools_used.length > MAX_TOOLS && (
                    <span
                      className="rounded border border-dashed border-[var(--border-default)] px-1.5 py-0.2 font-mono text-[10px] text-[var(--text-muted)]"
                      title={scan.tools_used.join(', ')}
                    >
                      +{scan.tools_used.length - MAX_TOOLS} tools
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Col 2: Telemetry (Findings + Duration) (sm:col-span-3) */}
            <div className="sm:col-span-3 flex sm:flex-col items-center sm:items-start gap-2 sm:gap-1 text-xs">
              {(normStatus === 'completed' || normStatus === 'success') && (
                hasFindings ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[color-mix(in_srgb,var(--sev-high)_12%,transparent)] border border-[color-mix(in_srgb,var(--sev-high)_25%,transparent)] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[var(--sev-high)] shadow-2xs">
                    <AlertTriangle aria-hidden="true" size={11} strokeWidth={2.4} className="shrink-0" />
                    <span>{findingsCount} {findingsCount === 1 ? 'flaw' : 'flaws'}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[color-mix(in_srgb,var(--status-success)_10%,transparent)] border border-[color-mix(in_srgb,var(--status-success)_20%,transparent)] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--status-success)]">
                    <ShieldCheck aria-hidden="true" size={11} strokeWidth={2.4} className="shrink-0" />
                    <span>0 flaws</span>
                  </span>
                )
              )}
              {duration && (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)]">
                  <Timer aria-hidden="true" size={11} strokeWidth={2} className="shrink-0" />
                  <span className="tabular-nums font-semibold text-[var(--text-secondary)]">{duration}</span>
                </span>
              )}
            </div>

            {/* Col 3: Status Pill + Timestamp + Chevron (sm:col-span-3 sm:justify-self-end) */}
            <div className="sm:col-span-3 flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <Clock3 aria-hidden="true" size={11} strokeWidth={2} className="shrink-0" />
                <span title={new Date(scan.started_at).toLocaleString()}>{timeAgo(scan.started_at)}</span>
              </span>

              {normStatus === 'failed' || normStatus === 'timeout' ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-error)] px-2.5 py-0.5 text-[10.5px] font-mono font-bold text-white shadow-2xs whitespace-nowrap">
                  {cfg.label}
                </span>
              ) : normStatus === 'completed' || normStatus === 'success' ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-success)] px-2.5 py-0.5 text-[10.5px] font-mono font-bold text-white shadow-2xs whitespace-nowrap">
                  {cfg.label}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] shadow-2xs whitespace-nowrap">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full"
                    style={{ backgroundColor: cfg.color }}
                  />
                  <span className="font-semibold">{cfg.label}</span>
                </span>
              )}

              <ChevronRight
                size={13}
                strokeWidth={2.2}
                className="text-[var(--text-muted)] group-hover/link:text-[var(--text-primary)] group-hover/link:translate-x-0.5 transition-all"
              />
            </div>
          </div>

          {/* Running — pulsing Activity indicator + shimmer progress bar */}
          {isRunning && scan.progress && (
            <div className="mt-1.5 pt-1.5 border-t border-[var(--border-default)]">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex min-w-0 items-center gap-1.5">
                  <Activity
                    aria-hidden="true"
                    size={12}
                    strokeWidth={2}
                    className="shrink-0 animate-pulse text-[var(--accent-primary)]"
                  />
                  <span className="truncate">
                    {scan.progress.current_tool ? `Scanning with ${scan.progress.current_tool}` : 'Preparing…'}
                  </span>
                </span>
                <span className="font-semibold tabular-nums">{scan.progress.percent}%</span>
              </div>
              <div className="relative mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-hover)]">
                <div
                  className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-500 ease-out"
                  style={{ width: `${scan.progress.percent}%` }}
                />
                <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1/3 animate-shimmer bg-gradient-to-r from-transparent via-[color-mix(in_srgb,var(--text-inverse)_20%,transparent)] to-transparent" />
              </div>
            </div>
          )}
        </Link>
      </div>
    </li>
  );
}

export function LiveActivity({ recentScans, className }: LiveActivityProps) {
  const grouped = groupConsecutiveByTarget(recentScans).slice(0, 4);

  return (
    <DashCard
      title="Recent security activity"
      subtitle="Operational scan execution & audit event feed"
      actions={<MoreLink href="/dashboard/scans" label="All scans" />}
      className={`motion-safe:animate-[ptk-slide-up_350ms_ease-out_both] [animation-delay:200ms] flex flex-col justify-between ${className ?? ''}`}
      bodyClassName="pt-2 flex-1 flex flex-col justify-between"
    >
      {recentScans.length === 0 ? (
        <EmptyState
          icon={<Search size={20} strokeWidth={2} />}
          title="No security activity yet"
          description="Security scan execution events and discovered vulnerability alerts will appear here."
          ctaLabel="Start a scan"
          ctaHref="/dashboard/scans/new"
        />
      ) : (
        <div className="flex flex-col justify-between h-full gap-2.5">
          <ul className="flex flex-col pt-1 list-none m-0 p-0">
            {grouped.map((group, i, groups) => (
              <ScanRow
                key={group.key}
                scan={group.scan}
                count={group.count}
                isLast={i === groups.length - 1}
              />
            ))}
          </ul>

          {/* Activity Telemetry Dock */}
          <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)] mt-auto">
            <div className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-[var(--status-success)] animate-pulse" />
              <span className="font-mono text-[11px] text-[var(--text-secondary)]">SOC execution stream synced</span>
            </div>
            <Link
              href="/dashboard/scans"
              className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[var(--accent-primary)] hover:underline no-underline"
            >
              <span>Scan telemetry ({recentScans.length} total)</span>
              <ChevronRight size={11.5} strokeWidth={2.2} />
            </Link>
          </div>
        </div>
      )}
    </DashCard>
  );
}