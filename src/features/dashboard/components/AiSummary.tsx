'use client';
// src/features/dashboard/components/AiSummary.tsx
// CHUNK 4 — AI Security Intelligence & Contextual Analysis.
// Transforms the legacy AiSummary card into an authoritative, evidence-backed
// security intelligence console for PenToolKit.
//
// Key Architectural Features:
// 1. Executive Security Insight: Factual synthesis explaining what changed,
//    affected assets, and technical risk impact.
// 2. Emerging Security Patterns: Real cross-asset pattern detection powered by
//    findings correlation (e.g. DMARC across 4 targets, CSP headers on web origins).
// 3. Factual Posture Movement: Score delta grounded strictly in 7-day historical
//    baselines — zero fabricated recovery projections or Math.abs() forecasts.
// 4. Prioritized Recommendations: Grounded security actions with affected hosts
//    and direct deep links into investigation workflows.
// 5. Preserves Copilot drawer integration and deep AI analysis modal.

import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Lightbulb,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  RotateCcw,
  Layers,
  Globe,
  Clock3,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { ptkClient } from '@/lib/api/client';
import { useShellStore } from '@/lib/store/shellStore';
import { timeAgo } from '@/lib/utils/time';
import { scoreColor } from '@/components/shell/copilot-types';
import type { BriefingData } from '@/components/shell/copilot-types';
import type { ScorePoint } from './dashboard-types';
import type { CorrelationResponse, SystemicIssue } from '@/features/findings/services/findings.service';
import { AiAnalysisModal } from './AiAnalysisModal';

export interface AiSummaryProps {
  /** Posture score synchronized with Executive Overview. */
  score?: number | null;
  /** 30-day historical score points. */
  scoreHistory?: ScorePoint[];
  className?: string;
}

type FetchState = 'loading' | 'error' | 'done';

interface BriefingResponse {
  status: 'ready' | 'insufficient_data' | 'unavailable';
  briefing: BriefingData | null;
}

// ─── Emerging Pattern Mapping Helper ─────────────────────────────────────────

function getPatternToolLink(title: string): string {
  const t = title.toLowerCase();
  if (t.includes('email') || t.includes('dmarc') || t.includes('spf') || t.includes('spoofing')) {
    return '/dashboard/findings?status=open&tool=dmarc';
  }
  if (t.includes('header') || t.includes('csp') || t.includes('hsts') || t.includes('frame')) {
    return '/dashboard/findings?status=open&tool=headers';
  }
  if (t.includes('dns') || t.includes('mx') || t.includes('ttl') || t.includes('caa')) {
    return '/dashboard/findings?status=open&tool=dns';
  }
  if (t.includes('waf') || t.includes('origin')) {
    return '/dashboard/findings?status=open&tool=waf';
  }
  return '/dashboard/findings?status=open&severity=high';
}

// ─── Loading Skeleton ────────────────────────────────────────────────────────

function IntelligenceSkeleton() {
  return (
    <div className="flex flex-col gap-3.5 animate-pulse py-1">
      <div className="flex items-center justify-between gap-2">
        <div className="h-5 w-32 rounded bg-[var(--border-subtle)]" />
        <div className="h-4 w-20 rounded-full bg-[var(--border-subtle)]" />
      </div>
      <div className="h-16 w-full rounded-xl bg-[var(--border-subtle)]/60" />
      <div className="flex flex-col gap-2 pt-2 border-t border-[var(--border-subtle)]/40">
        <div className="h-4 w-36 rounded bg-[var(--border-subtle)]" />
        <div className="h-12 w-full rounded-lg bg-[var(--border-subtle)]/40" />
        <div className="h-12 w-full rounded-lg bg-[var(--border-subtle)]/40" />
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function AiSummary({ score, className }: AiSummaryProps) {
  const openCopilot = useShellStore((s) => s.openCopilot);
  const [state, setState] = useState<FetchState>('loading');
  const [briefing, setBriefing] = useState<BriefingData | null>(null);
  const [correlation, setCorrelation] = useState<CorrelationResponse | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const viewAnalysisBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchAll = async () => {
      try {
        const [briefingRes, correlationRes] = await Promise.allSettled([
          ptkClient.get('/api/v2/dashboard/briefing', { timeout: 12000 }),
          ptkClient.get('/api/v2/findings/correlation', { timeout: 10000 }).catch(() => null),
        ]);

        if (cancelled) return;

        if (briefingRes.status === 'fulfilled' && briefingRes.value?.data) {
          const data = briefingRes.value.data as BriefingResponse;
          if (data.status === 'ready' && data.briefing) {
            setBriefing(data.briefing);
          } else {
            setBriefing(null);
          }
        }

        if (correlationRes.status === 'fulfilled' && correlationRes.value?.data) {
          const corrData = correlationRes.value.data;
          const payload = corrData?.data ?? corrData;
          if (payload?.available && Array.isArray(payload?.systemic_issues)) {
            setCorrelation(payload as CorrelationResponse);
          }
        }

        setState('done');
      } catch {
        if (!cancelled) setState('error');
      }
    };

    fetchAll();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleRetry = useCallback(() => {
    setState('loading');
    setReloadKey((k) => k + 1);
  }, []);

  // Posture score synchronized with Executive Overview
  const displayScore = score ?? briefing?.current_score ?? null;
  const scoreDelta = briefing?.score_delta ?? 0;
  const hasHistoricalBaseline = briefing?.score_7_days_ago != null;
  const isScoreDown = scoreDelta < 0;
  const isScoreUp = scoreDelta > 0;

  // Systemic patterns from backend correlation engine (top 2 issues)
  const systemicIssues: SystemicIssue[] = correlation?.systemic_issues?.slice(0, 2) ?? [];

  return (
    <>
      <section
        className={cn(
          'relative flex flex-col justify-between rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs transition-all hover:border-[var(--border-strong)]',
          className
        )}
        aria-labelledby="ai-intelligence-heading"
      >
        {/* ── 1. Section Header: Title, Telemetry Scope & Copilot Action ────── */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex size-7 items-center justify-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] shadow-2xs shrink-0">
              <Sparkles size={15} strokeWidth={2.4} />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="ai-intelligence-heading"
                  className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 truncate"
                >
                  AI Security Intelligence
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.2 text-[10px] font-mono font-medium text-[var(--text-secondary)]">
                  7-Day Context
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0 truncate">
                Cross-asset correlation & systemic exposure analysis.
              </p>
            </div>
          </div>

          {/* Ask Copilot Drawer Trigger */}
          <button
            type="button"
            onClick={openCopilot}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-inverse)] shadow-2xs transition-all hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
            title="Open conversational Copilot console"
          >
            <Sparkles size={12} strokeWidth={2.4} />
            <span>Ask Copilot</span>
          </button>
        </div>

        {/* ── 2. Intelligence Body ─────────────────────────────────────────── */}
        <div className="my-3 flex-1 min-h-0 flex flex-col justify-between gap-3">
          {state === 'loading' && <IntelligenceSkeleton />}

          {state === 'error' && (
            <div className="flex flex-col items-center justify-center p-6 text-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/20 my-auto">
              <AlertTriangle size={24} className="text-amber-500 mb-2" />
              <p className="text-xs font-medium text-[var(--text-secondary)] m-0">
                AI intelligence synthesis temporarily unavailable.
              </p>
              <button
                type="button"
                onClick={handleRetry}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
              >
                <RotateCcw size={12} strokeWidth={2.2} />
                <span>Retry synthesis</span>
              </button>
            </div>
          )}

          {state === 'done' && !briefing && (
            <div className="flex flex-col items-center justify-center p-6 text-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/20 my-auto">
              <div className="flex size-9 items-center justify-center rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary)] mb-2 border border-[var(--accent-border)]">
                <Clock3 size={18} strokeWidth={2.2} />
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                Insufficient Scan Baseline
              </h3>
              <p className="text-xs text-[var(--text-muted)] max-w-xs mt-1 mb-3">
                AI correlation requires at least 3 completed scans across targets to generate meaningful pattern synthesis.
              </p>
              <Link
                href="/dashboard/scans"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors no-underline shadow-2xs"
              >
                <span>Launch assessments</span>
              </Link>
            </div>
          )}

          {state === 'done' && briefing && (
            <div className="flex flex-col gap-3">
              {/* ── B. Executive Security Insight & Posture Delta ─────────────── */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Executive Observation
                    </span>
                    {hasHistoricalBaseline && (
                      <span
                        className={cn(
                          'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-mono font-bold',
                          isScoreDown
                            ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300'
                            : isScoreUp
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        )}
                      >
                        {isScoreDown && <ArrowDownRight size={10} strokeWidth={2.6} />}
                        {isScoreUp && <ArrowUpRight size={10} strokeWidth={2.6} />}
                        <span>
                          {isScoreUp ? `+${scoreDelta}` : scoreDelta} pts vs 7d baseline
                        </span>
                      </span>
                    )}
                  </div>

                  {displayScore != null && (
                    <span
                      className="font-mono text-xs font-bold"
                      style={{ color: scoreColor(displayScore) }}
                      title="Current Security Posture Score"
                    >
                      Posture: {displayScore}
                    </span>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-[var(--text-primary)] m-0">
                  {briefing.score_summary}
                </p>

                {briefing.change_reason && (
                  <p className="text-[11px] leading-relaxed text-[var(--text-secondary)] m-0 pt-1 border-t border-[var(--border-subtle)]/60">
                    <strong className="font-semibold text-[var(--text-primary)]">Root Cause: </strong>
                    {briefing.change_reason}
                  </p>
                )}
              </div>

              {/* ── C. Emerging Security Patterns (Cross-Asset Intelligence) ── */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    <Layers size={11} strokeWidth={2.4} />
                    <span>Emerging Systemic Patterns</span>
                  </div>
                  <span className="text-[10px] font-mono text-[var(--text-muted)]">
                    Cross-Target Correlation
                  </span>
                </div>

                {systemicIssues.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {systemicIssues.map((issue, idx) => {
                      const isHigh = issue.severity === 'high';
                      const linkHref = getPatternToolLink(issue.title);
                      return (
                        <Link
                          key={idx}
                          href={linkHref}
                          className="group flex flex-col gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/25 hover:bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] p-2.5 transition-all no-underline shadow-2xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={cn(
                                  'inline-flex items-center rounded px-1.5 py-0.2 text-[9px] font-mono font-bold uppercase tracking-wider shrink-0',
                                  isHigh
                                    ? 'bg-[var(--sev-high)] text-white'
                                    : 'bg-[var(--sev-medium)] text-white'
                                )}
                              >
                                {issue.severity}
                              </span>
                              <h4 className="text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors truncate m-0">
                                {issue.title}
                              </h4>
                            </div>
                            <ChevronRight
                              size={12}
                              strokeWidth={2.2}
                              className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all shrink-0"
                            />
                          </div>

                          <div className="flex items-center justify-between gap-2 text-[10.5px] text-[var(--text-muted)]">
                            <span className="flex items-center gap-1 truncate">
                              <Globe size={10} strokeWidth={2} className="shrink-0" />
                              <span>{issue.affected_count} targets affected</span>
                            </span>
                            <span className="font-semibold text-[var(--accent-primary)] shrink-0">
                              View affected findings &rarr;
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : briefing.needs_attention && briefing.needs_attention.length > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    {briefing.needs_attention.slice(0, 2).map((item, idx) => (
                      <Link
                        key={idx}
                        href="/dashboard/findings?status=open&severity=high"
                        className="group flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/25 hover:bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] px-2.5 py-2 text-xs transition-all no-underline shadow-2xs"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="size-1.5 rounded-full bg-[var(--sev-high)] shrink-0" />
                          <span className="truncate text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                            {item}
                          </span>
                        </div>
                        <ChevronRight
                          size={12}
                          strokeWidth={2.2}
                          className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all shrink-0"
                        />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--status-success)] flex items-center gap-1.5 m-0 py-1">
                    <CheckCircle2 size={12} strokeWidth={2.2} />
                    <span>No repeating systemic vulnerabilities identified.</span>
                  </p>
                )}
              </div>

              {/* ── E. Recommended Actions (Prioritized Remediation) ───────── */}
              {correlation?.priority_fix ? (
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--accent-subtle)]/30 p-2.5 flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                    <Lightbulb size={11} strokeWidth={2.4} />
                    <span>Priority Strategic Recommendation</span>
                  </div>
                  <p className="text-[11.5px] leading-relaxed text-[var(--text-primary)] m-0">
                    {correlation.priority_fix}
                  </p>
                </div>
              ) : briefing.positive_note ? (
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2.5 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 size={13} strokeWidth={2.4} className="shrink-0 text-emerald-600" />
                  <span className="text-[11px] leading-snug">{briefing.positive_note}</span>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* ── 3. Section Footer: Modal Launch & Analysis Metadata ───────────── */}
        <div className="mt-3.5 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 text-xs">
          <button
            ref={viewAnalysisBtnRef}
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            <Sparkles size={12} strokeWidth={2.2} />
            <span>View deep analysis</span>
          </button>

          <span className="text-[10px] font-mono text-[var(--text-muted)]">
            {briefing?.generated_at ? `Updated ${timeAgo(briefing.generated_at)}` : 'Continuous synthesis'}
          </span>
        </div>
      </section>

      {/* Deep Analysis Center Modal */}
      <AiAnalysisModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        briefing={briefing}
        triggerRef={viewAnalysisBtnRef}
      />
    </>
  );
}
