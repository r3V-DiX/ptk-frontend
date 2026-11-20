'use client';
// src/features/dashboard/components/NeedsAttention.tsx
// CHUNK 3 — Vulnerability Action Center.
// Transforms the legacy NeedsAttention component into an authoritative,
// enterprise-grade vulnerability triage and action console.
//
// Security Verification & Classification Semantics:
// 1. False Positive: Explicitly classified as false_positive (highest precedence).
// 2. Verified: Backend-supported, reproducible verification confirms vulnerability
//    (retest_result === 'FAIL' or meta_info.retest_outcome === 'STILL_VULNERABLE').
// 3. Evidence Available: Supporting technical evidence or PoC command is attached,
//    but active verification has not been re-executed.
// 4. Pending Review: Verification is incomplete, unavailable, or non-reproducible.
//
// Operational Separation:
// Scan pipeline health (failed scans) and coverage status (targets assessed) are
// surfaced as factual infrastructure telemetry, strictly separate from vulnerability posture.

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronRight,
  Clock3,
  Globe,
  Terminal,
  FileText,
  Flag,
  RotateCcw,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { ptkClient } from '@/lib/api/client';
import { timeAgo } from '@/lib/utils/time';
import type { DashboardFinding, RecentScanItem } from './dashboard-types';

export interface NeedsAttentionProps {
  /** Failed/timeout scans derived from the dashboard payload (shell-computed). */
  failedScans: RecentScanItem[];
  /** Exact open critical + high findings count from dashboard stats. */
  openFindings: number;
  /** Exact critical count from dashboard stats. */
  criticalCount?: number;
  /** Exact high count from dashboard stats. */
  highCount?: number;
  /** Exact at-risk / never-scanned asset count from the target list. */
  atRiskCount: number;
  className?: string;
}

type FetchState = 'loading' | 'error' | 'done';

export type VerificationStatusType =
  | 'false_positive'
  | 'verified'
  | 'evidence_available'
  | 'pending_review';

export interface VerificationClassification {
  status: VerificationStatusType;
  label: string;
  badgeClass: string;
  icon: 'shield-alert' | 'file-text' | 'flag' | 'clock';
}

/**
 * Deterministically classifies a finding's verification status
 * strictly adhering to backend contract semantics:
 * - False Positive: Explicitly marked as false_positive (highest precedence).
 * - Verified: Confirmed through backend retest (retest_result === 'FAIL' or meta_info.retest_outcome === 'STILL_VULNERABLE').
 * - Evidence Available: Technical proof or PoC exists, but verification re-execution is unconfirmed.
 * - Pending Review: No evidence attached, or retest outcome was NOT_REPRODUCIBLE / PARTIAL.
 */
export function getVerificationClassification(
  finding: DashboardFinding
): VerificationClassification {
  // Precedence 1: False Positive
  if (finding.is_false_positive || finding.status === 'false_positive') {
    return {
      status: 'false_positive',
      label: 'False Positive',
      badgeClass:
        'border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
      icon: 'flag',
    };
  }

  // Precedence 2: Backend-verified vulnerability
  // In PTK retest semantics:
  // - FindingRetest: result === 'FAIL' indicates remediation failed (vulnerability reproduced & still present).
  // - AI Retest: outcome === 'STILL_VULNERABLE' indicates targeted retest reproduced the vulnerability.
  const metaOutcome =
    finding.meta_info &&
    typeof finding.meta_info === 'object' &&
    'retest_outcome' in finding.meta_info
      ? (finding.meta_info as Record<string, unknown>).retest_outcome
      : null;

  const isConfirmedStillVulnerable =
    finding.retest_result === 'FAIL' || metaOutcome === 'STILL_VULNERABLE';

  if (isConfirmedStillVulnerable) {
    return {
      status: 'verified',
      label: 'Verified',
      badgeClass:
        'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
      icon: 'shield-alert',
    };
  }

  // Precedence 3: Supporting technical evidence or PoC command exists
  const hasEvidence = Boolean(finding.evidence && finding.evidence.trim().length > 0);
  const hasPoc = Boolean(
    finding.curl_poc ||
      (finding.meta_info &&
        typeof finding.meta_info === 'object' &&
        'curl_poc' in finding.meta_info &&
        Boolean((finding.meta_info as Record<string, unknown>).curl_poc))
  );

  if (hasEvidence || hasPoc) {
    return {
      status: 'evidence_available',
      label: 'Evidence Available',
      badgeClass:
        'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
      icon: 'file-text',
    };
  }

  // Precedence 4: Pending review
  return {
    status: 'pending_review',
    label: 'Pending Review',
    badgeClass:
      'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    icon: 'clock',
  };
}

// ─── Skeleton Row ────────────────────────────────────────────────────────────

function FindingSkeletonRow() {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 p-3 sm:px-3.5 sm:py-3 animate-pulse">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-4 w-12 rounded bg-[var(--border-subtle)]" />
          <div className="h-4 w-28 rounded-full bg-[var(--border-subtle)]" />
        </div>
        <div className="h-3 w-14 rounded bg-[var(--border-subtle)]" />
      </div>
      <div className="h-4 w-3/4 rounded bg-[var(--border-subtle)] my-0.5" />
      <div className="flex items-center justify-between pt-1 border-t border-[var(--border-subtle)]/40">
        <div className="h-3 w-32 rounded bg-[var(--border-subtle)]" />
        <div className="h-3 w-20 rounded bg-[var(--border-subtle)]" />
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function NeedsAttention({
  failedScans,
  openFindings,
  criticalCount,
  highCount,
  atRiskCount,
  className,
}: NeedsAttentionProps) {
  const [findings, setFindings] = useState<DashboardFinding[]>([]);
  const [state, setState] = useState<FetchState>('loading');
  const [reloadKey, setReloadKey] = useState(0);

  const failed = failedScans.filter((s) => s.status === 'failed' || s.status === 'timeout');
  const failedCount = failed.length;

  useEffect(() => {
    let cancelled = false;

    const fetchBySev = async (severity: string): Promise<DashboardFinding[]> => {
      try {
        const res = await ptkClient.get('/api/v2/findings', {
          params: {
            severity,
            status: 'open',
            limit: 4,
            offset: 0,
            sort_by: 'created_at',
            sort_order: 'desc',
          },
        });
        const body = res.data;
        if (Array.isArray(body)) return body as DashboardFinding[];
        if (Array.isArray(body?.data)) return body.data as DashboardFinding[];
        if (Array.isArray(body?.items)) return body.items as DashboardFinding[];
        return (body?.findings ?? []) as DashboardFinding[];
      } catch {
        return [];
      }
    };

    Promise.all([fetchBySev('critical'), fetchBySev('high')])
      .then(([crits, highs]) => {
        if (cancelled) return;
        const merged = [...crits, ...highs];
        setFindings(merged.slice(0, 4));
        setState('done');
      })
      .catch(() => {
        if (!cancelled) setState('error');
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleRetry = useCallback(() => {
    setState('loading');
    setReloadKey((k) => k + 1);
  }, []);

  // Derived priority counts
  const resolvedCritical = criticalCount ?? findings.filter((f) => f.severity === 'critical').length;
  const resolvedHigh = highCount ?? (openFindings > 0 ? openFindings - resolvedCritical : 0);

  const verifiedInQueue = findings.filter(
    (f) => getVerificationClassification(f).status === 'verified'
  ).length;

  const evidenceInQueue = findings.filter(
    (f) => getVerificationClassification(f).status === 'evidence_available'
  ).length;

  const primaryFilterUrl =
    resolvedCritical > 0
      ? '/dashboard/findings?status=open&severity=critical'
      : '/dashboard/findings?status=open&severity=high';

  return (
    <section
      className={cn(
        'relative flex flex-col justify-between rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs transition-all hover:border-[var(--border-strong)]',
        className
      )}
      aria-labelledby="action-center-heading"
    >
      {/* ── 1. Section Header: Title, Kicker & Triage Badge ────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3.5">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <span className="flex size-7 items-center justify-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] shadow-2xs shrink-0 mt-0.5 sm:mt-0">
            <ShieldAlert size={15} strokeWidth={2.4} />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2
                id="action-center-heading"
                className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 truncate"
              >
                Vulnerability Action Center
              </h2>

              {/* Triage Count Badge */}
              {openFindings > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold font-mono text-amber-700 dark:text-amber-400">
                  <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
                  <span>{openFindings} to triage</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold font-mono text-emerald-700 dark:text-emerald-400">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  <span>0 to triage</span>
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0 truncate">
              Prioritized vulnerabilities and security issues requiring attention.
            </p>
          </div>
        </div>

        {/* Global Register Link */}
        <Link
          href="/dashboard/findings?status=open"
          className="group inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline no-underline shrink-0 self-end sm:self-center"
        >
          <span>View register</span>
          <ChevronRight
            size={13}
            strokeWidth={2.2}
            className="transition-transform duration-150 ease-out group-hover:translate-x-0.5"
          />
        </Link>
      </div>

      {/* ── 2. Priority & Operational Summary Strip ───────────────────────── */}
      <div className="my-3 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-3.5 py-2 text-xs">
        {/* Left: Vulnerability Priority Counters (Direct Filters) */}
        <div className="flex items-center gap-3 flex-wrap">
          <Link
            href="/dashboard/findings?status=open&severity=critical"
            className="group/crit flex items-center gap-1.5 font-mono text-xs no-underline hover:opacity-85"
            title="Filter open critical findings"
          >
            <span className="size-2 rounded-full bg-[var(--sev-critical)] shrink-0" />
            <span className="font-bold text-[var(--text-primary)] group-hover/crit:underline">{resolvedCritical}</span>
            <span className="text-[var(--text-muted)]">Critical</span>
          </Link>

          <span className="text-[var(--border-subtle)]">|</span>

          <Link
            href="/dashboard/findings?status=open&severity=high"
            className="group/high flex items-center gap-1.5 font-mono text-xs no-underline hover:opacity-85"
            title="Filter open high findings"
          >
            <span className="size-2 rounded-full bg-[var(--sev-high)] shrink-0" />
            <span className="font-bold text-[var(--text-primary)] group-hover/high:underline">{resolvedHigh}</span>
            <span className="text-[var(--text-muted)]">High</span>
          </Link>

          {/* Queue Verification/Evidence Telemetry */}
          {verifiedInQueue > 0 ? (
            <>
              <span className="text-[var(--border-subtle)] hidden sm:inline">|</span>
              <div className="hidden sm:flex items-center gap-1 font-mono text-[11px] text-rose-700 dark:text-rose-400">
                <ShieldAlert size={12} strokeWidth={2.4} className="shrink-0" />
                <span>{verifiedInQueue} verified in queue</span>
              </div>
            </>
          ) : evidenceInQueue > 0 ? (
            <>
              <span className="text-[var(--border-subtle)] hidden sm:inline">|</span>
              <div className="hidden sm:flex items-center gap-1 font-mono text-[11px] text-[var(--text-secondary)]">
                <FileText size={12} strokeWidth={2.2} className="text-sky-600 dark:text-sky-400 shrink-0" />
                <span>{evidenceInQueue} with evidence</span>
              </div>
            </>
          ) : null}
        </div>

        {/* Right: Operational Infrastructure Rail (Factual Separation) */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] hidden md:inline">
            Pipeline:
          </span>

          {failedCount > 0 ? (
            <Link
              href="/dashboard/scans"
              className="inline-flex items-center gap-1 rounded-full border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 text-[10.5px] font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-500/20 transition-colors no-underline"
              title="Click to review failed scans in Scans console"
            >
              <XCircle size={10.5} strokeWidth={2.4} />
              <span>{failedCount} failed</span>
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 size={10.5} strokeWidth={2.2} />
              <span>Pipeline operational</span>
            </span>
          )}

          {atRiskCount > 0 ? (
            <Link
              href="/dashboard/targets"
              className="inline-flex items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[10.5px] font-semibold text-amber-700 dark:text-amber-400 hover:bg-amber-500/20 transition-colors no-underline"
              title="Click to review targets with unmitigated risk"
            >
              <AlertTriangle size={10.5} strokeWidth={2.4} />
              <span>{atRiskCount} at-risk</span>
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 size={10.5} strokeWidth={2.2} />
              <span>All targets assessed</span>
            </span>
          )}
        </div>
      </div>

      {/* ── 3. Prioritized Findings List ──────────────────────────────────── */}
      <div className="flex-1 min-h-0 flex flex-col justify-start">
        {state === 'loading' && (
          <div className="flex flex-col gap-2.5">
            <FindingSkeletonRow />
            <FindingSkeletonRow />
            <FindingSkeletonRow />
          </div>
        )}

        {state === 'error' && (
          <div className="flex flex-col items-center justify-center p-6 text-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/20 my-auto">
            <AlertTriangle size={24} className="text-amber-500 mb-2" />
            <p className="text-xs font-medium text-[var(--text-secondary)] m-0">
              Could not load active vulnerability findings.
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
            >
              <RotateCcw size={12} strokeWidth={2.2} />
              <span>Retry</span>
            </button>
          </div>
        )}

        {state === 'done' && findings.length === 0 && (
          <div className="flex flex-col items-center justify-center text-center p-6 sm:p-8 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/20 my-auto">
            <div className="flex size-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-3 border border-emerald-500/20">
              <CheckCircle2 size={20} strokeWidth={2.4} />
            </div>
            <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
              No Critical or High Vulnerabilities
            </h3>
            <p className="text-xs text-[var(--text-muted)] max-w-sm mt-1 mb-4">
              All monitored assets currently meet security baselines. No unmitigated critical or high findings require triage.
            </p>
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard/findings?status=open"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors no-underline shadow-2xs"
              >
                <span>View full register</span>
              </Link>
              <Link
                href="/dashboard/scans"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors no-underline shadow-2xs"
              >
                <span>Run on-demand scan</span>
              </Link>
            </div>
          </div>
        )}

        {state === 'done' && findings.length > 0 && (
          <ul className="flex flex-col gap-2.5 list-none p-0 m-0">
            {findings.map((f) => {
              const critical = f.severity === 'critical';
              const verification = getVerificationClassification(f);
              const hasPoc = Boolean(
                f.curl_poc ||
                  (f.meta_info &&
                    typeof f.meta_info === 'object' &&
                    'curl_poc' in f.meta_info &&
                    Boolean((f.meta_info as Record<string, unknown>).curl_poc))
              );
              const hasEvidence = Boolean(f.evidence && f.evidence.trim().length > 0);

              return (
                <li key={f.id}>
                  <Link
                    href={`/dashboard/findings/${f.id}`}
                    className="group flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 hover:bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] p-3 sm:px-3.5 sm:py-3 transition-all no-underline shadow-2xs"
                  >
                    {/* Row Top: Severity Badge + Verification Chip + Category/CWE + Detection Time */}
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        {/* Severity Badge */}
                        <span
                          className={cn(
                            'inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-white shadow-2xs shrink-0',
                            critical ? 'bg-[var(--sev-critical)]' : 'bg-[var(--sev-high)]'
                          )}
                        >
                          {f.severity}
                        </span>

                        {/* Verification Status Chip */}
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium font-sans shrink-0',
                            verification.badgeClass
                          )}
                        >
                          {verification.icon === 'shield-alert' && (
                            <ShieldAlert size={10.5} strokeWidth={2.4} />
                          )}
                          {verification.icon === 'file-text' && (
                            <FileText size={10.5} strokeWidth={2.4} />
                          )}
                          {verification.icon === 'flag' && (
                            <Flag size={10.5} strokeWidth={2.4} />
                          )}
                          {verification.icon === 'clock' && (
                            <Clock3 size={10.5} strokeWidth={2.4} />
                          )}
                          <span>{verification.label}</span>
                        </span>

                        {/* Category / Standard Tag */}
                        {(f.cwe_id || f.owasp_category) && (
                          <span className="hidden sm:inline-flex items-center rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--text-secondary)]">
                            {f.cwe_id || f.owasp_category}
                          </span>
                        )}
                      </div>

                      {/* Detection Timestamp */}
                      <span className="shrink-0 font-mono text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                        <Clock3 size={10.5} strokeWidth={2} />
                        <span>{timeAgo(f.created_at)}</span>
                      </span>
                    </div>

                    {/* Row Middle: Title */}
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors line-clamp-1 m-0">
                        {f.title}
                      </h3>
                      <ChevronRight
                        size={14}
                        strokeWidth={2.2}
                        className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5"
                      />
                    </div>

                    {/* Row Bottom: Affected Asset + Tool + Evidence/PoC Indicator */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 border-t border-[var(--border-subtle)]/60 text-[var(--text-muted)]">
                      <div className="flex items-center gap-2 min-w-0">
                        {/* Affected Asset */}
                        <span className="flex items-center gap-1 font-mono font-medium text-[var(--text-secondary)] truncate">
                          <Globe size={11} strokeWidth={2} className="shrink-0 text-[var(--text-muted)]" />
                          <span className="truncate">{f.target}</span>
                        </span>

                        {/* Tool */}
                        {f.tool && (
                          <>
                            <span>•</span>
                            <span className="font-mono text-[10.5px] uppercase tracking-wider truncate">
                              {f.tool}
                            </span>
                          </>
                        )}
                      </div>

                      {/* Technical Proof Pill */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        {hasPoc ? (
                          <span className="inline-flex items-center gap-1 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                            <Terminal size={10} strokeWidth={2.2} className="text-[var(--accent-primary)]" />
                            <span>PoC Command</span>
                          </span>
                        ) : hasEvidence ? (
                          <span className="inline-flex items-center gap-1 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                            <FileText size={10} strokeWidth={2.2} className="text-sky-600 dark:text-sky-400" />
                            <span>Evidence Attached</span>
                          </span>
                        ) : null}

                        {f.cvss_score != null && (
                          <span className="font-mono text-[10px] font-bold text-[var(--text-secondary)] bg-[var(--bg-card)] border border-[var(--border-subtle)] px-1.5 py-0.5 rounded">
                            CVSS {f.cvss_score.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* ── 4. Section Footer: View All & Sorting Note ────────────────────── */}
      <div className="mt-3.5 pt-3 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
        <Link
          href={primaryFilterUrl}
          className="group/foot inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline no-underline"
        >
          <span>View all {openFindings} prioritized vulnerabilities</span>
          <ChevronRight
            size={13}
            strokeWidth={2.2}
            className="transition-transform duration-150 ease-out group-hover/foot:translate-x-0.5"
          />
        </Link>
        <span className="text-[11px] font-mono text-[var(--text-muted)]">
          Sorted by severity & detection timestamp
        </span>
      </div>
    </section>
  );
}
