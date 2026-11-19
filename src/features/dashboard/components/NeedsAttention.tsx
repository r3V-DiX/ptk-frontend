'use client';
// src/features/dashboard/components/NeedsAttention.tsx
// FI-3.6 Section 6 — Needs Attention. The operational center: three columns
// (open critical/high findings, failed scans, at-risk assets) with exact
// count chips, severity rails, and per-column "view all" links. Critical
// findings carry a red rail + soft tint so they attract the eye first.
// Findings + targets self-fetch in parallel; failed scans and exact counts
// come from the shell via props (no duplicate requests). All data is real;
// typography follows the token-driven .dash-* scale.

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, XCircle, ShieldAlert, CheckCircle2, ChevronRight, Clock3 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { ptkClient } from '@/lib/api/client';
import { DashCard } from './DashCard';
import { MoreLink, SevBadge } from './DashBits';
import type { DashboardFinding, DashboardTarget, RecentScanItem } from './dashboard-types';

interface NeedsAttentionProps {
  /** Failed/timeout scans derived from the dashboard payload (shell-computed). */
  failedScans: RecentScanItem[];
  /** Exact open critical + high findings count from dashboard stats. */
  openFindings: number;
  /** Exact at-risk / never-scanned asset count from the target list. */
  atRiskCount: number;
  className?: string;
}

type FetchState = 'loading' | 'error' | 'done';

interface AtRiskAsset {
  id:       string;
  host:     string;
  critical: number;
  high:     number;
  total:    number;
  neverScanned: boolean;
}

const ROW_CLS =
  'group flex w-full items-center gap-2.5 rounded-md py-2 pl-2.5 pr-1 no-underline transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)]';

function RowChevron() {
  return (
    <ChevronRight
      aria-hidden="true"
      size={13}
      strokeWidth={2}
      className="shrink-0 text-muted-foreground opacity-0 transition-[opacity,transform] duration-150 ease-out group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100"
    />
  );
}

// ─── Column chrome — kicker header + count chip + footer link ────────────────

function ColumnHead({
  icon, label, count, tone,
}: {
  icon: React.ReactNode;
  label: string;
  count: number;
  /** Colors the count chip when the column is non-empty. */
  tone: 'critical' | 'high' | 'muted';
}) {
  const hot = count > 0;
  const chipCls =
    tone === 'critical' && hot
      ? 'bg-[var(--sev-critical)] text-white shadow-2xs font-bold'
      : tone === 'high' && hot
        ? 'bg-[var(--sev-high)] text-white shadow-2xs font-bold'
        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] font-medium';

  return (
    <div className="mb-2.5 flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="shrink-0">{icon}</span>
        <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] truncate">
          {label}
        </span>
      </div>
      <span className={cn('rounded-full px-2 py-0.5 font-mono text-[10.5px] tabular-nums shrink-0', chipCls)}>
        {count}
      </span>
    </div>
  );
}

function ColumnFoot({ href, label }: { href: string; label: string }) {
  return (
    <div className="mt-auto border-t border-[var(--border-subtle)] pt-2">
      <Link
        href={href}
        className="group/foot inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] no-underline transition-opacity hover:underline"
      >
        <span>View all {label}</span>
        <ChevronRight
          aria-hidden="true"
          size={11.5}
          strokeWidth={2.2}
          className="transition-transform duration-150 ease-out group-hover/foot:translate-x-0.5"
        />
      </Link>
    </div>
  );
}

// ─── Column 1 — open findings (critical gets a rail + soft tint) ─────────────

function SeverityFeed({ fullWidth = false }: { fullWidth?: boolean }) {
  const [findings, setFindings] = useState<DashboardFinding[]>([]);
  const [state, setState] = useState<FetchState>('loading');

  useEffect(() => {
    const fetchSev = (severity: string) =>
      ptkClient
        .get('/api/v2/findings', { params: { severity, status: 'open', limit: fullWidth ? 4 : 3, offset: 0 } })
        .then((res) => {
          const raw = res.data;
          return (Array.isArray(raw) ? raw : raw?.items ?? raw?.findings ?? []) as DashboardFinding[];
        });

    Promise.all([fetchSev('critical'), fetchSev('high')])
      .then(([crits, highs]) => {
        const merged = [...crits, ...highs].sort((a, b) => (a.severity === 'critical' ? -1 : 1) - (b.severity === 'critical' ? -1 : 1));
        setFindings(merged.slice(0, fullWidth ? 4 : 3));
        setState('done');
      })
      .catch(() => setState('error'));
  }, [fullWidth]);

  if (state === 'loading') return <p className="dash-caption px-1 py-2">Loading findings…</p>;
  if (state === 'error') return <p className="dash-caption px-1 py-2">Could not load findings.</p>;

  if (findings.length === 0) {
    return (
      <p className="flex items-center gap-1.5 px-1 py-2 text-xs text-[var(--status-success)]">
        <CheckCircle2 size={14} strokeWidth={2} /> No open critical or high findings
      </p>
    );
  }

  if (fullWidth) {
    return (
      <ul className="flex flex-col gap-2 list-none p-0 m-0">
        {findings.map((f) => {
          const critical = f.severity === 'critical';
          return (
            <li key={f.id}>
              <Link
                href={`/dashboard/findings?scan=${f.scan_id}`}
                className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 hover:bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] px-3.5 py-2.5 transition-all no-underline shadow-2xs"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full shrink-0"
                    style={{ backgroundColor: critical ? 'var(--sev-critical)' : 'var(--sev-high)' }}
                  />
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                      {f.title}
                    </span>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[var(--text-muted)] font-mono">
                      <span className="font-semibold text-[var(--text-secondary)] truncate">{f.target}</span>
                      {f.tool && (
                        <>
                          <span>•</span>
                          <span className="truncate">{f.tool}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <SevBadge severity={f.severity} />
                  <ChevronRight size={13} strokeWidth={2.2} className="text-[var(--text-muted)] group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className="flex flex-col gap-1.5 overflow-y-auto max-h-[175px] list-none p-0 m-0">
      {findings.map((f) => {
        const critical = f.severity === 'critical';
        return (
          <li key={f.id}>
            <Link
              href={`/dashboard/findings?scan=${f.scan_id}`}
              className={cn(
                'group flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 no-underline transition-all shadow-2xs',
                critical
                  ? 'border-[color-mix(in_srgb,var(--sev-critical)_30%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--sev-critical)_6%,var(--bg-card))] hover:bg-[color-mix(in_srgb,var(--sev-critical)_12%,var(--bg-card))]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 hover:bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
              )}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-1.5 shrink-0 rounded-full',
                    critical ? 'bg-[var(--sev-critical)]' : 'bg-[var(--sev-high)]'
                  )}
                />
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                    {f.title}
                  </span>
                  <span className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                    {f.target}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <SevBadge severity={f.severity} className="text-[10px] px-1.5 py-0.2" />
                <ChevronRight size={12} strokeWidth={2.2} className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all" />
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

// ─── Column 2 — failed scans (pure, from shell props) ─────────────────────────

function FailedFeed({ failed }: { failed: RecentScanItem[] }) {
  if (failed.length === 0) {
    return (
      <p className="flex items-center gap-1.5 px-1 py-2 text-xs text-[var(--status-success)]">
        <CheckCircle2 size={14} strokeWidth={2} /> No recent failures
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-1.5 overflow-y-auto max-h-[175px] list-none p-0 m-0">
      {failed.map((s) => (
        <li key={s.id}>
          <Link
            href={`/dashboard/scans/${s.id}`}
            className="group flex w-full items-center justify-between gap-2 rounded-lg border border-[color-mix(in_srgb,var(--status-error)_30%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--status-error)_6%,var(--bg-card))] hover:bg-[color-mix(in_srgb,var(--status-error)_12%,var(--bg-card))] px-2.5 py-1.5 no-underline transition-all shadow-2xs"
          >
            <span className="min-w-0 flex-1 truncate font-mono text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
              {s.target}
            </span>
            <span className="shrink-0 rounded-md bg-[var(--status-error)] px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-white shadow-2xs">
              {s.status}
            </span>
            <ChevronRight size={12} strokeWidth={2.2} className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all shrink-0" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

// ─── Column 3 — at-risk / never-scanned assets ────────────────────────────────

function AssetFeed() {
  const [assets, setAssets] = useState<AtRiskAsset[]>([]);
  const [state, setState] = useState<FetchState>('loading');

  useEffect(() => {
    ptkClient
      .get('/api/v2/targets', { params: { limit: 200 } })
      .then((res) => {
        const raw = res.data;
        // V2 /targets has no is_group param yet — filter client-side (same
        // is_group=false behavior as before).
        const items = (
          (Array.isArray(raw) ? raw : raw?.items ?? raw?.targets ?? []) as DashboardTarget[]
        ).filter((t) => !t.is_group);
        const atRisk: AtRiskAsset[] = items
          .map((t) => ({
            id: t.id,
            host: t.host,
            critical: t.stats?.open_findings_critical ?? 0,
            high: t.stats?.open_findings_high ?? 0,
            total: t.stats?.open_findings ?? 0,
            neverScanned: (t.stats?.total_scans ?? 0) === 0,
          }))
          .filter((a) => a.neverScanned || a.critical > 0 || a.high > 0)
          .slice(0, 4);
        setAssets(atRisk);
        setState('done');
      })
      .catch(() => setState('error'));
  }, []);

  if (state === 'loading') return <p className="dash-caption px-1 py-2">Checking assets…</p>;
  if (state === 'error') return <p className="dash-caption px-1 py-2">Could not load assets.</p>;

  if (assets.length === 0) {
    return <p className="px-1 py-2 text-xs text-[var(--status-success)]">All tracked assets are healthy and scanned.</p>;
  }

  return (
    <ul className="flex flex-col gap-1.5 overflow-y-auto max-h-[175px] list-none p-0 m-0">
      {assets.map((a) => (
        <li key={a.id}>
          <Link
            href={`/dashboard/targets/${a.id}`}
            className="group flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 hover:bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] px-2.5 py-1.5 no-underline transition-all shadow-2xs"
          >
            <span className="min-w-0 flex-1 truncate font-mono text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
              {a.host}
            </span>
            {a.neverScanned ? (
              <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[color-mix(in_srgb,#F59E0B_30%,transparent)] bg-[color-mix(in_srgb,#F59E0B_12%,transparent)] px-2 py-0.5 font-mono text-[10px] font-bold text-[#F59E0B] shadow-2xs">
                <Clock3 size={10} strokeWidth={2.4} />
                <span>Never scanned</span>
              </span>
            ) : (
              <span className="flex shrink-0 items-center gap-1.5 font-mono">
                {a.critical > 0 && (
                  <span className="rounded-md bg-[var(--sev-critical)] px-1.5 py-0.5 text-[10px] font-bold text-white shadow-2xs">
                    {a.critical} crit
                  </span>
                )}
                {a.high > 0 && (
                  <span className="rounded-md bg-[var(--sev-high)] px-1.5 py-0.5 text-[10px] font-bold text-white shadow-2xs">
                    {a.high} high
                  </span>
                )}
              </span>
            )}
            <ChevronRight size={12} strokeWidth={2.2} className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all shrink-0" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

// ─── Section ──────────────────────────────────────────────────────────────────

export function NeedsAttention({ failedScans, openFindings, atRiskCount, className }: NeedsAttentionProps) {
  const failed = failedScans.filter((s) => s.status === 'failed' || s.status === 'timeout').slice(0, 3);
  const hasFailed = failed.length > 0;
  const hasAtRisk = atRiskCount > 0;
  const isDedicatedFindings = !hasFailed && !hasAtRisk;

  return (
    <DashCard
      title="Needs attention"
      subtitle={
        isDedicatedFindings
          ? `${openFindings} high-priority finding${openFindings !== 1 ? 's' : ''} require immediate triage`
          : 'What requires action right now'
      }
      actions={<MoreLink href="/dashboard/findings?severity=critical" label="Review all" />}
      className={cn('motion-safe:animate-[ptk-slide-up_350ms_ease-out_both] [animation-delay:120ms] flex flex-col h-auto md:h-[340px]', className)}
      bodyClassName="flex-1 min-h-0 flex flex-col"
    >
      {isDedicatedFindings ? (
        <div className="flex flex-col justify-between h-full">
          {/* Operational Health Quick Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5 mb-2.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="flex size-2 rounded-full bg-[var(--sev-high)] animate-pulse" />
              <span className="font-bold text-[var(--text-primary)] text-xs">
                Active Vulnerability Queue
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard/scans"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--status-success)] hover:bg-[var(--bg-hover)] transition-colors no-underline shadow-2xs"
              >
                <CheckCircle2 size={11} strokeWidth={2.5} />
                <span>0 Failed Scans</span>
              </Link>
              <Link
                href="/dashboard/targets"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--status-success)] hover:bg-[var(--bg-hover)] transition-colors no-underline shadow-2xs"
              >
                <CheckCircle2 size={11} strokeWidth={2.5} />
                <span>Assets Healthy</span>
              </Link>
            </div>
          </div>

          {/* Full-Width Finding Triage Queue */}
          <div className="flex-1 min-h-0 overflow-y-auto">
            <SeverityFeed fullWidth />
          </div>

          {/* Footer */}
          <div className="mt-auto border-t border-[var(--border-subtle)] pt-2.5 flex items-center justify-between text-xs">
            <Link
              href="/dashboard/findings?severity=critical"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline no-underline"
            >
              <span>View all {openFindings} open findings</span>
              <ChevronRight size={13} strokeWidth={2.2} />
            </Link>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Sorted by severity & impact
            </span>
          </div>
        </div>
      ) : (
        <div className={`grid h-full gap-3.5 ${
          hasFailed && hasAtRisk ? 'md:grid-cols-3' : 'md:grid-cols-2'
        }`}>
          <div className="flex flex-col justify-between min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/25 p-3">
            <div className="min-h-0">
              <ColumnHead icon={<AlertTriangle size={13} strokeWidth={2.2} className="text-[var(--sev-critical)]" />} label="Open findings" count={openFindings} tone="critical" />
              <SeverityFeed />
            </div>
            <ColumnFoot href="/dashboard/findings?severity=critical" label="critical findings" />
          </div>

          {hasFailed && (
            <div className="flex flex-col justify-between min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/25 p-3">
              <div className="min-h-0">
                <ColumnHead icon={<XCircle size={13} strokeWidth={2.2} className="text-[var(--status-error)]" />} label="Failed scans" count={failed.length} tone="critical" />
                <FailedFeed failed={failed} />
              </div>
              <ColumnFoot href="/dashboard/scans" label="scans" />
            </div>
          )}

          {hasAtRisk && (
            <div className="flex flex-col justify-between min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/25 p-3">
              <div className="min-h-0">
                <ColumnHead icon={<ShieldAlert size={13} strokeWidth={2.2} className="text-[var(--sev-high)]" />} label="At-risk assets" count={atRiskCount} tone="high" />
                <AssetFeed />
              </div>
              <ColumnFoot href="/dashboard/targets" label="targets" />
            </div>
          )}
        </div>
      )}
    </DashCard>
  );
}
