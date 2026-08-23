'use client';
// src/features/dashboard/components/LiveActivity.tsx
// FI-4.5 — Live Activity refined SOC feed. Improved spacing, typography,
// and tool chip compression while preserving the three-tier architecture.
// Icons: lucide-react only, strokeWidth={2}, tokens only.

import Link from 'next/link';
import {
  Activity, AlertTriangle, Ban, Clock3, FileSearch, Globe,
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
  const cfg = STATUS_CFG[scan.status] ?? STATUS_CFG.completed;
  const Icon = cfg.icon;
  const isRunning = scan.status === 'running' || scan.status === 'initializing';
  const duration = fmtDuration(scan.duration_seconds);
  const hasFindings = (scan.vulnerabilities_found ?? 0) > 0;
  const TargetIcon = targetKind(scan.target) === 'ip' ? Server : Globe;

  return (
    <li className="relative flex gap-3 pl-1">
      {/* Rail — status node + connector. The connector stops before the last
          row so the timeline never dangles an open line at the bottom. */}
      <div className="flex flex-col items-center">
        <span
          aria-hidden="true"
          className="flex size-7 shrink-0 items-center justify-center rounded-full"
          style={{ color: cfg.color, backgroundColor: `color-mix(in srgb, ${cfg.color} 12%, transparent)` }}
        >
          <Icon size={14} strokeWidth={2} className={cfg.pulse ? 'animate-spin' : undefined} />
        </span>
        {!isLast && <span aria-hidden="true" className="mt-1 w-px flex-1 bg-border" />}
      </div>

      {/* Content — whole row links to the scan detail */}
      <div className="min-w-0 flex-1 pb-4">
        <Link
          href={`/dashboard/scans/${scan.id}`}
          className="group/link -mx-1.5 flex flex-col gap-1.5 rounded-md px-1.5 py-1 no-underline transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)]"
        >
          {/* PRIMARY — target + status */}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="flex min-w-0 items-center gap-2">
              <TargetIcon
                aria-hidden="true"
                size={13}
                strokeWidth={2}
                className="shrink-0 text-muted-foreground"
              />
              <span className="truncate font-mono text-xs font-medium text-foreground">{scan.target}</span>
              {count > 1 && (
                <span className="rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-mono text-muted-foreground">
                  · {count} scans
                </span>
              )}
            </span>
            {/* Status pill — tinted dot + sentence-case label on a color-mix surface */}
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"
              style={{
                color: cfg.color,
                backgroundColor: `color-mix(in srgb, ${cfg.color} 10%, transparent)`,
                border: `1px solid color-mix(in srgb, ${cfg.color} 28%, transparent)`,
              }}
            >
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full"
                style={{ backgroundColor: cfg.color }}
              />
              {cfg.label}
            </span>
          </div>

          {/* SECONDARY — duration · completion time · findings */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {duration && (
              <span className="inline-flex items-center gap-1">
                <Timer aria-hidden="true" size={12} strokeWidth={2} className="shrink-0" />
                <span className="tabular-nums font-medium text-foreground">{duration}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock3 aria-hidden="true" size={12} strokeWidth={2} className="shrink-0" />
              <span title={new Date(scan.started_at).toLocaleString()}>{timeAgo(scan.started_at)}</span>
            </span>
            {scan.status === 'completed' && (
              <span
                className="inline-flex items-center gap-1"
                style={{ color: hasFindings ? 'var(--sev-medium)' : 'var(--status-success)' }}
              >
                {hasFindings ? (
                  <AlertTriangle aria-hidden="true" size={12} strokeWidth={2} className="shrink-0" />
                ) : (
                  <ShieldCheck aria-hidden="true" size={12} strokeWidth={2} className="shrink-0" />
                )}
                <span className={hasFindings ? 'font-semibold text-foreground' : 'font-medium'}>
                  {scan.vulnerabilities_found} {scan.vulnerabilities_found === 1 ? 'finding' : 'findings'}
                </span>
              </span>
            )}
          </div>

          {/* TERTIARY — tools, compressed with "+N tools" tooltip */}
          {scan.tools_used && scan.tools_used.length > 0 && (
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
              <ScanSearch aria-hidden="true" size={12} strokeWidth={2} className="shrink-0 text-muted-foreground" />
              {scan.tools_used.slice(0, MAX_TOOLS).map((tool) => (
                <span
                  key={tool}
                  className="rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[11px] text-secondary-foreground"
                >
                  {tool}
                </span>
              ))}
              {scan.tools_used.length > MAX_TOOLS && (
                <span
                  className="rounded border border-dashed border-[var(--border-default)] px-2 py-0.5 font-mono text-[11px] text-muted-foreground"
                  title={scan.tools_used.join(', ')}
                >
                  +{scan.tools_used.length - MAX_TOOLS} {scan.tools_used.length - MAX_TOOLS === 1 ? 'tool' : 'tools'}
                </span>
              )}
            </div>
          )}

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
  return (
    <DashCard
      title="Recent security activity"
      subtitle="Operational scan execution & audit event feed"
      actions={<MoreLink href="/dashboard/scans" label="All scans" />}
      className={`motion-safe:animate-[ptk-slide-up_350ms_ease-out_both] [animation-delay:200ms] ${className ?? ''}`}
      bodyClassName="pt-2"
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
        <ul className="flex flex-col pt-1 list-none m-0 p-0">
          {groupConsecutiveByTarget(recentScans).slice(0, 3).map((group, i, groups) => (
            <ScanRow
              key={group.key}
              scan={group.scan}
              count={group.count}
              isLast={i === groups.length - 1}
            />
          ))}
        </ul>
      )}
    </DashCard>
  );
}