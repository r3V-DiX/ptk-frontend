'use client';
// src/features/dashboard/components/AiSummary.tsx
// AI operational briefing: posture score + 7-day movement, a typed summary,
// the root cause, the top priority and cross-asset systemic patterns. Data
// comes from GET /api/v2/dashboard/briefing and GET /api/v2/findings/correlation.

import { useEffect, useState, useCallback, useRef, useId, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { ptkClient } from '@/lib/api/client';
import { useShellStore } from '@/lib/store/shellStore';
import { useAuth } from '@/contexts/auth-context';
import { timeAgo } from '@/lib/utils/time';
import { scoreColor } from '@/components/shell/copilot-types';
import type { BriefingData } from '@/components/shell/copilot-types';
import { DashCard } from './DashCard';
import { Odometer } from './Odometer';
import { useTypewriter, stagger } from './dashboard-motion';
import type { CorrelationResponse, SystemicIssue } from '@/features/findings/services/findings.service';
import { AiAnalysisModal } from './AiAnalysisModal';

export interface AiSummaryProps {
  /** Posture score synchronized with Executive Overview. */
  score?: number | null;
  className?: string;
}

type FetchState = 'loading' | 'error' | 'done';

interface BriefingResponse {
  status: 'ready' | 'insufficient_data' | 'unavailable';
  briefing: BriefingData | null;
}

/** At most this many highlighted findings in total (the top priority counts as one). */
const MAX_HIGHLIGHTS = 2;
const HIGH_SEVERITY_FINDINGS_HREF = '/dashboard/findings?status=open&severity=high';

/** Reveal order of the card's blocks (feeds the CSS stagger delay). */
const ORDER = { header: 0, score: 1, summary: 2, rootCause: 3, priority: 4, attention: 5, list: 6, actions: 8, footer: 9 } as const;

const CAPTION = 'text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]';
const GHOST_BTN =
  'db-btn inline-flex items-center justify-center gap-1.5 rounded-[9px] border border-[var(--border-default)] bg-[var(--bg-card)] px-3.5 text-[12.5px] font-medium text-[var(--text-primary)] no-underline hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]';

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
  return HIGH_SEVERITY_FINDINGS_HREF;
}

// ─── Score maths ─────────────────────────────────────────────────────────────

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Seven-day comparison from the two real scores, rounded to the one decimal
 * that is displayed so the pill always equals `current - previous` as shown.
 * Null unless both scores exist.
 */
function weekComparison(b: BriefingData): { prev: number; cur: number; delta: number } | null {
  if (b.score_7_days_ago == null || b.current_score == null) return null;
  const prev = round1(b.score_7_days_ago);
  const cur = round1(b.current_score);
  return { prev, cur, delta: round1(cur - prev) };
}

// ─── Score gauge ─────────────────────────────────────────────────────────────

const RING_SIZE = 104;
const RING_MID = RING_SIZE / 2;
const RING_RADIUS = 34;
const RING_TICKS = 48;
const TICK_INNER = 44;
const TICK_OUTER = 49;

const TICKS = Array.from({ length: RING_TICKS }, (_, i) => {
  const a = ((i * (360 / RING_TICKS) - 90) * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return {
    x1: (RING_MID + TICK_INNER * c).toFixed(2),
    y1: (RING_MID + TICK_INNER * s).toFixed(2),
    x2: (RING_MID + TICK_OUTER * c).toFixed(2),
    y2: (RING_MID + TICK_OUTER * s).toFixed(2),
  };
});

function ScoreGauge({ score }: { score: number }) {
  const pct = Math.min(100, Math.max(0, score));
  const lit = Math.round((RING_TICKS * pct) / 100);

  return (
    <div className="db-ai-ring" role="img" aria-label={`Security score ${Math.round(pct)} out of 100`}>
      <svg viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} aria-hidden="true">
        {TICKS.map((t, i) => (
          <line key={i} className={cn('db-ai-tick', i < lit && 'is-lit')} style={stagger(i)} {...t} />
        ))}
        <circle className="db-ai-track" cx={RING_MID} cy={RING_MID} r={RING_RADIUS} />
        <circle
          className="db-ai-arc"
          cx={RING_MID}
          cy={RING_MID}
          r={RING_RADIUS}
          pathLength={100}
          transform={`rotate(-90 ${RING_MID} ${RING_MID})`}
          style={{ strokeDashoffset: 100 - pct }}
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center" aria-hidden="true">
        <b
          className="text-[40px] font-semibold leading-none tracking-[-0.045em] tabular-nums"
          style={{ color: scoreColor(score) }}
        >
          <Odometer value={score} />
        </b>
        <small className="mt-px text-xs text-[var(--text-muted)]">/100</small>
      </div>
    </div>
  );
}

function DeltaPill({ delta }: { delta: number }) {
  const base = 'inline-flex h-7 items-center gap-1 rounded-full px-3 text-[13px] font-semibold tabular-nums';
  if (delta === 0) {
    return <span className={cn(base, 'bg-[var(--bg-elevated)] text-[var(--text-muted)]')}>No change</span>;
  }
  const up = delta > 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        base,
        up
          ? 'bg-[color-mix(in_srgb,var(--status-success)_12%,transparent)] text-[var(--status-success)]'
          : 'bg-[color-mix(in_srgb,var(--sev-critical)_12%,transparent)] text-[var(--sev-critical)]',
      )}
    >
      <Icon size={12} strokeWidth={2.6} aria-hidden="true" />
      {up ? '+' : ''}{delta.toFixed(1)}
    </span>
  );
}

// ─── Summary text ────────────────────────────────────────────────────────────

const NUMBER_SPLIT = /(\d+(?:\.\d+)?)/;

/** Splits text on numbers (odd indexes) and wraps them in <mark>; never touches the DOM as HTML. */
function highlightNumbers(text: string): ReactNode[] {
  return text.split(NUMBER_SPLIT).map((part, i) =>
    i % 2 ? (
      <mark key={i} className="bg-transparent font-semibold tabular-nums text-[var(--text-primary)]">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

/** Typed briefing paragraph. The full text is laid out invisibly so the card never changes height while typing. */
function TypedSummary({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { shown, typing } = useTypewriter(text, ref);
  return (
    <p
      ref={ref}
      style={stagger(ORDER.summary)}
      className="db-ai-rv relative m-0 text-[15px] leading-[1.65] text-[var(--text-primary)]"
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="invisible">{highlightNumbers(text)}</span>
      <span aria-hidden="true" className="absolute inset-0">
        {highlightNumbers(shown)}
        {typing && <span className="db-caret" />}
      </span>
    </p>
  );
}

function RootCause({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div
      style={stagger(ORDER.rootCause)}
      className={cn(
        'db-ai-rc db-ai-rv rounded-xl bg-[var(--bg-elevated)] ring-1 ring-inset ring-[var(--border-subtle)]',
        open && 'is-open',
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
      >
        Root cause
        <ChevronDown size={15} strokeWidth={1.8} className="db-ai-chev shrink-0" aria-hidden="true" />
      </button>
      <div id={panelId} className="db-ai-rcb">
        <div>
          <p className="m-0 px-3 pb-3 text-[12.5px] leading-relaxed text-[var(--text-muted)]">{text}</p>
        </div>
      </div>
    </div>
  );
}

// ─── Loading Skeleton ────────────────────────────────────────────────────────

function IntelligenceSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-4" aria-hidden="true">
      <div className="flex items-center gap-5">
        <span className="db-ai-sk size-[120px] shrink-0 rounded-full" />
        <div className="grid flex-1 gap-2.5">
          <span className="db-ai-sk h-6 w-3/5 rounded-lg" />
          <span className="db-ai-sk h-3 w-[90%] rounded-lg" />
        </div>
      </div>
      <div className="grid gap-2">
        <span className="db-ai-sk h-3.5 rounded-lg" />
        <span className="db-ai-sk h-3.5 w-[94%] rounded-lg" />
        <span className="db-ai-sk h-3.5 w-[70%] rounded-lg" />
      </div>
      <span className="db-ai-sk h-11 rounded-lg" />
      <span className="db-ai-sk h-[58px] rounded-lg" />
      <div className="mt-auto grid grid-cols-2 gap-2">
        <span className="db-ai-sk h-[38px] rounded-lg" />
        <span className="db-ai-sk h-[38px] rounded-lg" />
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function AiSummary({ score, className }: AiSummaryProps) {
  const openCopilot = useShellStore((s) => s.openCopilot);
  const { isPlatformAdmin } = useAuth();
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
          ptkClient.get('/api/v2/dashboard/briefing', { timeout: 30000 }),
          ptkClient.get('/api/v2/findings/correlation', { timeout: 30000 }).catch(() => null),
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
  const comparison = briefing ? weekComparison(briefing) : null;
  const rootCause = briefing?.change_reason?.trim() ?? '';
  const topPriority = correlation?.priority_fix ?? briefing?.needs_attention?.[0] ?? null;
  const systemicIssues: SystemicIssue[] = correlation?.systemic_issues?.slice(0, topPriority ? MAX_HIGHLIGHTS - 1 : MAX_HIGHLIGHTS) ?? [];

  return (
    <>
      <DashCard className={className}>
        <div className="db-ai-aura" aria-hidden="true" />
        <div className="@container relative z-[1] flex min-w-0 flex-1 flex-col">
          <header style={stagger(ORDER.header)} className="db-ai-rv mb-5 flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
            <div className="min-w-0 flex-1 basis-48">
              <div className="flex items-center gap-2">
                <span className="db-ai-badge" aria-hidden="true">
                  <Sparkles size={15} strokeWidth={2.2} className="db-ai-spark" />
                </span>
                <span className="db-ai-label text-[12.5px] font-semibold tracking-[0.03em]">AI Security Intelligence</span>
              </div>
              <h2 className="m-0 mt-2.5 text-[19px] font-semibold leading-tight tracking-tight text-[var(--text-primary)]">Operational briefing</h2>
              <p className="m-0 mt-1 text-xs text-[var(--text-muted)]">
                7-day context{briefing && ` · generated ${timeAgo(briefing.generated_at)}`}
              </p>
            </div>
            <button
              type="button"
              onClick={openCopilot}
              title="Ask Copilot"
              className="db-btn db-mag group inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-card)] px-3.5 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
            >
              <Sparkles size={14} strokeWidth={2.2} className="motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:rotate-[20deg] motion-safe:group-hover:scale-110" aria-hidden="true" />
              Ask Copilot
            </button>
          </header>

          {state === 'loading' && <IntelligenceSkeleton />}

          {state === 'error' && (
            <div className="my-auto flex flex-col items-center justify-center py-6 text-center">
              <AlertTriangle size={22} className="mb-2 text-[var(--status-warning)]" aria-hidden="true" />
              <p className="m-0 text-xs font-medium text-[var(--text-secondary)]">AI briefing temporarily unavailable.</p>
              <button
                type="button"
                onClick={handleRetry}
                className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <RotateCcw size={12} strokeWidth={2.2} aria-hidden="true" />
                Retry
              </button>
            </div>
          )}

          {state === 'done' && !briefing && (
            <div className="my-auto flex flex-col items-center justify-center gap-1.5 py-6 text-center">
              <span className="db-ai-float mb-1.5 grid size-[52px] place-items-center rounded-2xl bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
                <Sparkles size={22} strokeWidth={2} aria-hidden="true" />
              </span>
              <h3 className="m-0 text-sm font-semibold text-[var(--text-primary)]">No briefing yet</h3>
              <p className="mb-2.5 mt-0 max-w-[260px] text-xs text-[var(--text-muted)]">
                The briefing needs a few completed scans before it can summarise your posture.
              </p>
              <Link
                href="/dashboard/scans"
                className="db-btn inline-flex h-[34px] items-center gap-1.5 rounded-[9px] bg-[var(--accent-primary)] px-3.5 text-[12.5px] font-semibold text-[var(--text-inverse)] no-underline"
              >
                Launch assessments
              </Link>
            </div>
          )}

          {/* Keyed on generated_at: the opening animations replay only for a genuinely new briefing, never on a re-render. */}
          {state === 'done' && briefing && (
            <div key={briefing.generated_at} className="flex flex-1 flex-col gap-3.5">
              {(displayScore != null || comparison) && (
                <section
                  style={{ ...stagger(ORDER.score), '--db-ai-score': scoreColor(displayScore ?? briefing.current_score) } as CSSProperties}
                  className={cn('db-ai-rv flex items-center gap-5', !comparison && 'justify-center')}
                >
                  {displayScore != null && <ScoreGauge score={displayScore} />}
                  {comparison && (
                    <div className="grid min-w-0 flex-1 gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <DeltaPill delta={comparison.delta} />
                        <small className="text-xs text-[var(--text-muted)]">vs 7 days ago</small>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                        <span className="sr-only">Score was {comparison.prev.toFixed(1)} seven days ago, now {comparison.cur.toFixed(1)}</span>
                        <span aria-hidden="true" className="grid gap-0.5">
                          <small className="text-[11px]">7 days ago</small>
                          <b className="text-[15px] font-semibold tabular-nums text-[var(--text-primary)]">{comparison.prev.toFixed(1)}</b>
                        </span>
                        <span className="db-ai-cmp-line mt-4" aria-hidden="true" />
                        <span aria-hidden="true" className="grid gap-0.5 text-right">
                          <small className="text-[11px]">Now</small>
                          <b className="text-[15px] font-semibold tabular-nums text-[var(--text-primary)]">{comparison.cur.toFixed(1)}</b>
                        </span>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {briefing.score_summary && <TypedSummary text={briefing.score_summary} />}

              {rootCause && <RootCause text={rootCause} />}

              {topPriority ? (
                <div style={stagger(ORDER.priority)} className="db-ai-rv grid gap-1.5">
                  <div className={CAPTION}>Top priority</div>
                  <Link
                    href={HIGH_SEVERITY_FINDINGS_HREF}
                    className="db-ai-pri relative flex items-start gap-2.5 overflow-hidden rounded-xl bg-[var(--bg-card)] py-3 pl-4 pr-3 text-[13px] font-medium leading-normal text-[var(--text-primary)] no-underline"
                  >
                    <span aria-hidden="true" className="db-acc absolute bottom-2.5 left-0 top-2.5 w-[3px] rounded-r-[3px] bg-[var(--sev-critical)]" />
                    <i aria-hidden="true" className="db-ai-dot mt-[7px] bg-[var(--sev-critical)]" />
                    <span className="line-clamp-3 min-w-0 flex-1" title={topPriority}>{topPriority}</span>
                    <ArrowRight size={15} strokeWidth={1.8} className="db-arr mt-[3px] shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                  </Link>
                </div>
              ) : briefing.positive_note ? (
                <p style={stagger(ORDER.priority)} className="db-ai-rv m-0 flex items-start gap-2 text-xs text-[var(--status-success)]">
                  <CheckCircle2 size={13} strokeWidth={2.4} className="mt-0.5 shrink-0" aria-hidden="true" />
                  {briefing.positive_note}
                </p>
              ) : null}

              {systemicIssues.length > 0 && (
                <div className="grid gap-1">
                  <div style={stagger(ORDER.attention)} className={cn('db-ai-rv', CAPTION)}>Needs attention · {systemicIssues.length}</div>
                  <ul className="m-0 flex list-none flex-col p-0">
                    {systemicIssues.map((issue, i) => (
                      <li key={`${issue.title}-${i}`} style={stagger(ORDER.list + i)} className="db-ai-rv">
                        <Link
                          href={getPatternToolLink(issue.title)}
                          className="db-row -mx-2.5 flex items-center justify-between gap-3 px-2.5 py-2.5 no-underline"
                        >
                          <span className="min-w-0">
                            <b className="line-clamp-2 text-[13px] font-medium leading-snug text-[var(--text-primary)]" title={issue.title}>{issue.title}</b>
                            <small className="block truncate text-[11.5px] text-[var(--text-muted)]">
                              {issue.affected_count} target{issue.affected_count === 1 ? '' : 's'} affected
                            </small>
                          </span>
                          <span
                            className="db-ai-sev inline-flex h-[22px] shrink-0 items-center rounded-md px-2 text-[10.5px] font-bold uppercase tracking-wide"
                            style={{
                              color: issue.severity === 'high' ? 'var(--sev-high-text)' : 'var(--sev-medium-text)',
                              background: issue.severity === 'high' ? 'var(--sev-high-bg)' : 'var(--sev-medium-bg)',
                            }}
                          >
                            {issue.severity}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div
                style={stagger(ORDER.actions)}
                className="db-ai-rv mt-auto grid grid-cols-[auto_minmax(0,1fr)] gap-2 pt-1 @max-[19rem]:grid-cols-1"
              >
                <button
                  ref={viewAnalysisBtnRef}
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="db-btn db-mag min-h-[38px] cursor-pointer rounded-[9px] bg-[var(--accent-primary)] px-3.5 text-[12.5px] font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)]"
                >
                  View full analysis
                </button>
                <Link href={HIGH_SEVERITY_FINDINGS_HREF} className={cn(GHOST_BTN, 'min-h-[38px] py-1.5 text-center leading-tight')}>
                  Triage high-severity findings
                  <ArrowRight size={14} strokeWidth={2} className="db-arr shrink-0" aria-hidden="true" />
                </Link>
              </div>

              <footer
                style={stagger(ORDER.footer)}
                className="db-ai-rv flex items-center gap-2 border-t border-[var(--border-subtle)] pt-3 text-[11.5px] text-[var(--text-muted)]"
              >
                <i aria-hidden="true" className="db-ai-dot mr-0.5 bg-[var(--status-success)]" />
                <span>Updated {timeAgo(briefing.generated_at)}</span>
                {isPlatformAdmin && <span className="ml-auto truncate" title={briefing.model}>{briefing.model}</span>}
              </footer>
            </div>
          )}
        </div>
      </DashCard>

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
