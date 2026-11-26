'use client';
// src/features/dashboard/components/LiveActivity.tsx
// Recent security activity: a timeline of the latest scans from the
// dashboard payload (recent_scans), grouped by consecutive target.

import Link from 'next/link';
import { Search } from 'lucide-react';
import { DashCard } from './DashCard';
import { MoreLink, EmptyState } from './DashBits';
import { stagger } from './dashboard-motion';
import { timeAgo } from '@/lib/utils/time';
import type { RecentScanItem } from './dashboard-types';

interface LiveActivityProps {
  recentScans: RecentScanItem[];
  className?: string;
}

interface GroupedScan {
  scan: RecentScanItem;
  count: number;
}

/** recentScans is newest-first, so the first scan of a run represents it. */
function groupConsecutiveByTarget(scans: RecentScanItem[]): GroupedScan[] {
  const groups: GroupedScan[] = [];
  for (const scan of scans) {
    const last = groups[groups.length - 1];
    if (last && last.scan.target === scan.target) last.count += 1;
    else groups.push({ scan, count: 1 });
  }
  return groups;
}

const STATUS: Record<string, { label: string; color: string }> = {
  completed:    { label: 'Completed',    color: 'var(--status-success)' },
  running:      { label: 'Running',      color: 'var(--accent-primary)' },
  initializing: { label: 'Initializing', color: 'var(--accent-primary)' },
  queued:       { label: 'Queued',       color: 'var(--text-muted)' },
  cancelling:   { label: 'Cancelling',   color: 'var(--sev-medium)' },
  cancelled:    { label: 'Cancelled',    color: 'var(--text-muted)' },
  failed:       { label: 'Failed',       color: 'var(--sev-critical)' },
  timeout:      { label: 'Timeout',      color: 'var(--sev-critical)' },
};

function fmtDuration(seconds: number | null): string | null {
  if (seconds == null || seconds <= 0) return null;
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

const MAX_EVENTS = 5;
const MAX_TOOLS = 2;

function Event({ scan, count, index }: { scan: RecentScanItem; count: number; index: number }) {
  const cfg = STATUS[(scan.status || '').toLowerCase()] ?? STATUS.queued;
  const live = scan.status === 'running' || scan.status === 'initializing';
  const duration = fmtDuration(scan.duration_seconds);
  const tools = scan.tools_used ?? [];
  const extra = tools.length - MAX_TOOLS;

  return (
    <li style={stagger(index)} className="db-in relative list-none">
      <Link
        href={`/dashboard/scans/${scan.id}`}
        className="db-row db-row-static -mx-2.5 block py-2 pl-[26px] pr-2.5 no-underline"
      >
        {/* Node on the timeline rail */}
        <span
          aria-hidden="true"
          className="absolute left-[1px] top-[15px] size-[11px] rounded-full border-2 bg-[var(--bg-card)]"
          style={{ borderColor: cfg.color, color: cfg.color }}
        >
          {live && <i className="db-tl-ping" />}
        </span>

        <div className="flex items-center justify-between gap-2">
          <b className="min-w-0 truncate font-mono text-[13px] font-semibold text-[var(--text-primary)]">
            {scan.target}
            {count > 1 && <span className="ml-1.5 font-sans text-[11px] font-medium text-[var(--text-muted)]">· {count} scans</span>}
          </b>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium" style={{ color: cfg.color }}>
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
            {cfg.label}
          </span>
        </div>

        <small className="block truncate text-[11.5px] text-[var(--text-muted)]">
          {[duration, scan.started_at ? timeAgo(scan.started_at) : null].filter(Boolean).join(' · ')}
          {scan.status === 'completed' && ` · ${scan.vulnerabilities_found} finding${scan.vulnerabilities_found === 1 ? '' : 's'}`}
        </small>

        {tools.length > 0 && (
          <div className="mt-1 truncate font-mono text-[11px] text-[var(--text-muted)]" title={tools.join(', ')}>
            {tools.slice(0, MAX_TOOLS).join(' · ')}
            {extra > 0 && ` · +${extra} tool${extra === 1 ? '' : 's'}`}
          </div>
        )}

        {live && scan.progress && (
          <div className="mt-2">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
              <span className="truncate">{scan.progress.current_tool ? `Scanning with ${scan.progress.current_tool}` : 'Preparing…'}</span>
              <span className="font-semibold tabular-nums">{scan.progress.percent}%</span>
            </div>
            <div className="db-track mt-1" role="progressbar" aria-label="Scan progress" aria-valuenow={scan.progress.percent} aria-valuemin={0} aria-valuemax={100}>
              <div className="db-fill" style={{ width: `${scan.progress.percent}%`, background: 'var(--accent-primary)' }} />
            </div>
          </div>
        )}
      </Link>
    </li>
  );
}

export function LiveActivity({ recentScans, className }: LiveActivityProps) {
  const grouped = groupConsecutiveByTarget(recentScans).slice(0, MAX_EVENTS);

  return (
    <DashCard
      title="Recent security activity"
      subtitle="Operational scan execution & audit event feed"
      actions={<MoreLink href="/dashboard/scans" label="All scans" />}
      className={className}
    >
      {grouped.length === 0 ? (
        <EmptyState
          icon={<Search size={20} strokeWidth={2} />}
          title="No security activity yet"
          description="Scan execution events and discovered vulnerability alerts will appear here."
          ctaLabel="Start a scan"
          ctaHref="/dashboard/scans/new"
        />
      ) : (
        <ul className="relative m-0 flex list-none flex-col gap-1 p-0">
          <span aria-hidden="true" className="db-tl-line" />
          {grouped.map((g, i) => (
            <Event key={g.scan.id} scan={g.scan} count={g.count} index={i} />
          ))}
        </ul>
      )}
    </DashCard>
  );
}
