'use client';
// src/features/dashboard/components/NeedsAttention.tsx
// "What requires action right now": urgent (critical + high) findings on the
// left; failed scans and at-risk assets stacked on the right.
//
// Counts: the urgent count is vulnerability_stats.by_severity (critical +
// high) — the same source the hero, KPI and severity cards use. The rows come
// from GET /api/v2/findings (status=open) and are re-fetched whenever that
// count changes, so the list refreshes with the dashboard poll. Failed scans
// and at-risk assets are derived by the shell from the dashboard payload and
// the targets list.
//
// Finding verification semantics (highest precedence first):
//   False positive  → explicitly marked false_positive
//   Verified        → retest_result === 'FAIL' or meta_info.retest_outcome === 'STILL_VULNERABLE'
//   Evidence        → evidence text or a curl PoC is attached, not yet re-verified
//   Pending review  → none of the above

import { useEffect, useState, useCallback, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { timeAgo } from '@/lib/utils/time';
import { cn } from '@/lib/cn';
import { DashCard } from './DashCard';
import { MoreLink } from './DashBits';
import { stagger } from './dashboard-motion';
import { SEVERITY_CFG } from './dashboard-types';
import type { DashboardFinding, DashboardTarget, RecentScanItem } from './dashboard-types';

export interface NeedsAttentionProps {
  /** Failed/timeout scans derived from the dashboard payload (shell-computed). */
  failedScans: RecentScanItem[];
  /** Targets that are never-scanned or carry open critical/high findings. */
  atRiskTargets: DashboardTarget[];
  /** Open critical / high counts (vulnerability_stats.by_severity). */
  critical: number;
  high: number;
  /** scan_stats.completed_scans / failed_scans, for the all-clear read-out. */
  completedScans: number;
  failedScanCount: number;
  lastScanAt: string | null;
  className?: string;
}

type FetchState = 'loading' | 'error' | 'done';

const FINDING_ROWS = 4;
const SIDE_ROWS = 3;

type Verification = { label: string; color: string };

function classify(f: DashboardFinding): Verification {
  if (f.is_false_positive || f.status === 'false_positive') return { label: 'False positive', color: 'var(--text-muted)' };
  const meta = f.meta_info && typeof f.meta_info === 'object' ? (f.meta_info as Record<string, unknown>) : null;
  if (f.retest_result === 'FAIL' || meta?.retest_outcome === 'STILL_VULNERABLE') return { label: 'Verified', color: 'var(--sev-critical)' };
  if (f.evidence?.trim() || f.curl_poc || meta?.curl_poc) return { label: 'Evidence available', color: 'var(--accent-primary)' };
  return { label: 'Pending review', color: 'var(--status-warning)' };
}

function sevTag(severity: string) {
  return SEVERITY_CFG.find((c) => c.key === severity.toLowerCase()) ?? SEVERITY_CFG[4];
}

function riskReason(t: DashboardTarget): string {
  const s = t.stats;
  if ((s?.total_scans ?? 0) === 0) return 'Not scanned';
  const crit = s?.open_findings_critical ?? 0;
  const high = s?.open_findings_high ?? 0;
  return [crit > 0 ? `${crit} critical` : null, high > 0 ? `${high} high` : null].filter(Boolean).join(' · ');
}

const rowClass = 'db-row db-in -mx-2.5 flex items-center gap-3 px-2.5 py-2 no-underline';
const badgeClass = 'shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide';

function SectionHeader({ title, count }: { title: string; count: number }) {
  return (
    <h3 className="m-0 mb-2 flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
      {title}
      <em className="rounded-full bg-[var(--bg-elevated)] px-2 py-px text-[11px] font-semibold normal-case not-italic tracking-normal tabular-nums text-[var(--text-primary)] ring-1 ring-inset ring-[var(--border-subtle)]">
        {count}
      </em>
    </h3>
  );
}

function SectionLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="db-lnk mt-auto inline-flex items-center gap-1.5 pt-2.5 text-xs font-medium text-[var(--text-muted)] no-underline hover:text-[var(--accent-primary)]">
      {children}
      <ArrowRight size={13} strokeWidth={2} className="db-arr" aria-hidden="true" />
    </Link>
  );
}

function AllClear({ message, detail }: { message: string; detail?: string }) {
  return (
    <div className="flex items-start gap-2.5 py-1.5">
      <span className="mt-px grid size-6 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--status-success)_12%,transparent)] text-[var(--status-success)]">
        <CheckCircle2 size={13} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="m-0 text-[12.5px] font-medium text-[var(--status-success)]">{message}</p>
        {detail && <p className="m-0 mt-0.5 text-xs text-[var(--text-muted)]">{detail}</p>}
      </div>
    </div>
  );
}

export function NeedsAttention({
  failedScans,
  atRiskTargets,
  critical,
  high,
  completedScans,
  failedScanCount,
  lastScanAt,
  className,
}: NeedsAttentionProps) {
  const [findings, setFindings] = useState<DashboardFinding[]>([]);
  const [state, setState] = useState<FetchState>('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const urgent = critical + high;

  // `urgent` is a dependency so the list refreshes together with the dashboard poll.
  useEffect(() => {
    let cancelled = false;

    const fetchBySev = async (severity: string): Promise<DashboardFinding[]> => {
      const res = await ptkClient.get('/api/v2/findings', {
        params: { severity, status: 'open', limit: FINDING_ROWS, offset: 0, sort_by: 'created_at', sort_order: 'desc' },
      });
      const body = res.data;
      if (Array.isArray(body)) return body as DashboardFinding[];
      if (Array.isArray(body?.data)) return body.data as DashboardFinding[];
      if (Array.isArray(body?.items)) return body.items as DashboardFinding[];
      return (body?.findings ?? []) as DashboardFinding[];
    };

    Promise.all([fetchBySev('critical'), fetchBySev('high')])
      .then(([crits, highs]) => {
        if (cancelled) return;
        setFindings([...crits, ...highs].slice(0, FINDING_ROWS));
        setState('done');
      })
      .catch(() => {
        if (!cancelled) setState('error');
      });

    return () => { cancelled = true; };
  }, [reloadKey, urgent]);

  const retry = useCallback(() => {
    setState('loading');
    setReloadKey((k) => k + 1);
  }, []);

  const finished = completedScans + failedScanCount;
  const successRate = finished > 0 ? Math.round((completedScans / finished) * 100) : null;
  const failedDetail = [lastScanAt ? `Last scan ${timeAgo(lastScanAt)}` : null, successRate != null ? `${successRate}% success rate` : null]
    .filter(Boolean)
    .join(' · ');

  // The findings page filters one severity at a time: open it on the most severe level present.
  const findingsHref = `/dashboard/findings?status=open&severity=${critical > 0 ? 'critical' : 'high'}`;
  const findingsLabel = critical > 0 ? 'View critical findings' : 'View high findings';

  const failed = failedScans.slice(0, SIDE_ROWS);
  const atRisk = atRiskTargets.slice(0, SIDE_ROWS);

  return (
    <DashCard
      title="Needs attention"
      subtitle="What requires action right now"
      actions={<MoreLink href="/dashboard/findings?status=open" label="Review all" />}
      className={className}
    >
      <div className="grid flex-1 grid-cols-1 gap-6 lg:grid-cols-[3fr_2fr] lg:gap-0">
        {/* ── Urgent findings ─────────────────────────────────────────────── */}
        <section className="flex min-w-0 flex-col lg:pr-6" aria-label="Urgent findings">
          <SectionHeader title="Urgent findings" count={urgent} />
          {state === 'loading' && (
            <div aria-hidden="true" className="flex animate-pulse flex-col gap-2 py-1">
              {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-12 rounded-lg bg-[var(--bg-elevated)]" />)}
            </div>
          )}
          {state === 'error' && (
            <div className="flex items-center justify-between gap-2 py-2 text-xs text-[var(--text-muted)]">
              <span>Could not load findings.</span>
              <button type="button" onClick={retry} className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline">
                <RotateCcw size={11} aria-hidden="true" /> Retry
              </button>
            </div>
          )}
          {state === 'done' && findings.length === 0 && <AllClear message="No open critical or high findings" />}
          {state === 'done' &&
            findings.map((f, i) => {
              const cfg = sevTag(f.severity);
              const v = classify(f);
              return (
                <Link key={f.id} href={`/dashboard/findings/${f.id}`} style={stagger(i)} className={rowClass}>
                  <span className={cn(badgeClass, 'w-[58px] text-center')} style={{ color: cfg.text, background: cfg.bg }}>{cfg.label}</span>
                  <span className="min-w-0 flex-1">
                    <b className="line-clamp-2 text-[12.5px] font-medium leading-snug text-[var(--text-primary)]" title={f.title}>{f.title}</b>
                    <small className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11.5px] text-[var(--text-muted)]">
                      <span className="min-w-0 truncate" title={f.target}>{f.target}</span>
                      <span aria-hidden="true">·</span>
                      <span className="shrink-0 font-medium" style={{ color: v.color }}>{v.label}</span>
                    </small>
                  </span>
                </Link>
              );
            })}
          <SectionLink href={findingsHref}>{findingsLabel}</SectionLink>
        </section>

        {/* ── Failed scans + at-risk assets ───────────────────────────────── */}
        <div className="flex min-w-0 flex-col gap-5 border-[var(--border-subtle)] lg:border-l lg:pl-6">
          <section className="flex min-w-0 flex-1 flex-col" aria-label="Failed scans">
            <SectionHeader title="Failed scans" count={failedScans.length} />
            {failed.length === 0 ? (
              <AllClear message="No recent failures" detail={failedDetail || undefined} />
            ) : (
              failed.map((s, i) => {
                const when = s.completed_at ?? s.started_at;
                return (
                  <Link key={s.id} href={`/dashboard/scans/${s.id}`} style={stagger(i)} className={rowClass}>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate font-mono text-[12.5px] font-medium text-[var(--text-primary)]" title={s.target}>{s.target}</b>
                      {when && <small className="block truncate text-[11.5px] text-[var(--text-muted)]">{s.status === 'timeout' ? 'Timed out' : 'Failed'} · {timeAgo(when)}</small>}
                    </span>
                    <span className={cn(badgeClass, 'bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)]')}>{s.status === 'timeout' ? 'Timeout' : 'Failed'}</span>
                  </Link>
                );
              })
            )}
            <SectionLink href="/dashboard/scans">View all scans</SectionLink>
          </section>

          <section className="flex min-w-0 flex-1 flex-col border-t border-[var(--border-subtle)] pt-5" aria-label="At-risk assets">
            <SectionHeader title="At-risk assets" count={atRiskTargets.length} />
            {atRisk.length === 0 ? (
              <AllClear message="All assets assessed" />
            ) : (
              atRisk.map((t, i) => {
                const name = t.name || t.host;
                return (
                  <Link key={t.id} href={`/dashboard/targets/${t.id}`} style={stagger(i)} className={rowClass}>
                    <b className="min-w-0 flex-1 truncate font-mono text-[12.5px] font-medium text-[var(--text-primary)]" title={name}>{name}</b>
                    <span className={cn(badgeClass, 'bg-[var(--bg-elevated)] text-[var(--text-muted)] ring-1 ring-inset ring-[var(--border-subtle)]')}>{riskReason(t)}</span>
                  </Link>
                );
              })
            )}
            <SectionLink href="/dashboard/targets">View all targets</SectionLink>
          </section>
        </div>
      </div>
    </DashCard>
  );
}
