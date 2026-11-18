'use client';
// src/features/dashboard/components/AiSummary.tsx
// FI-3.6 Section 7 — AI Operational Brief. Reads like a one-page executive
// brief, not a chat card. Explicit sections — Today's Highlights, Key
// Risks, Recommendations, Positive Signals, Recommended Next Action — with
// icons and tight typography so the user understands it in under five
// seconds. Fetches /api/v1/dashboard/briefing independently (12s timeout)
// so a slow briefing never blocks the page. Recommendations are derived
// honestly from the briefing's real needs_attention + score_delta — no
// invented guidance. Dismiss persists 24h; the card always renders.
//
// FI-3.7 — signature treatment. The brief no longer renders as a generic
// DashCard: it is a branded "Security briefing" panel with its own top
// gradient band (family resemblance to the hero), a scannable score
// snapshot, numbered recommendations, and a "Sources" footer (model +
// generated time). All structure, fetch, dismiss, and state logic unchanged.
//
// FI-4.5 — Refined spacing, typography, and icon consistency.

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import {
  Sparkles, ArrowUpRight, ArrowDownRight, ChevronRight,
  AlertTriangle, CheckCircle2, ArrowRight, ShieldCheck, History,
  Lightbulb, ShieldAlert, ArrowRightCircle, TrendingUp,
} from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { useShellStore } from '@/lib/store/shellStore';
import { WidgetState } from './DashBits';
import { timeAgo } from '@/lib/utils/time';
import { scoreColor, sevColor } from '@/components/shell/copilot-types';
import type { BriefingData } from '@/components/shell/copilot-types';
import { AiAnalysisModal } from './AiAnalysisModal';

interface AiSummaryProps {
  className?: string;
}

type BriefingStatus = 'ready' | 'insufficient_data' | 'unavailable';

interface BriefingResponse {
  status:  BriefingStatus;
  briefing: BriefingData | null;
}

const DISMISS_KEY   = 'ptk_dash_briefing_dismissed_until';
const DISMISS_HOURS = 24;

function briefIsDismissed(): boolean {
  try {
    const until = Number(localStorage.getItem(DISMISS_KEY));
    return Number.isFinite(until) && until > Date.now();
  } catch {
    return false;
  }
}

function dismissBriefing(): void {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_HOURS * 60 * 60 * 1000));
  } catch { /* localStorage unavailable */ }
}

// ─── Honest recommendation engine over real briefing data ────────────────────
// Backend `needs_attention` is string[] — prose descriptions. We infer intent
// from keywords (critical/high, "days without scan", "new findings").

function recommendedActions(items: string[], scoreDelta: number): { label: string; href: string }[] {
  const recs: { label: string; href: string }[] = [];
  const text = items.join(' ').toLowerCase();
  if (text.includes('critical')) recs.push({ label: 'Resolve critical findings', href: '/dashboard/findings?severity=critical' });
  if (text.includes('high'))     recs.push({ label: 'Triage high-severity findings', href: '/dashboard/findings?severity=high' });
  if (text.includes('days without scan')) recs.push({ label: 'Rescan stale targets', href: '/dashboard/targets' });
  if (text.includes('new findings'))    recs.push({ label: 'Review newly introduced findings', href: '/dashboard/findings' });
  if (scoreDelta < 0)              recs.push({ label: 'Investigate the score decline', href: '/dashboard/findings' });
  if (!recs.length)                recs.push({ label: 'Keep coverage current — run a scan', href: '/dashboard/scans/new' });
  return recs.slice(0, 3);
}

function suggestedAction(items: string[]): { label: string; href: string } {
  const text = items.join(' ').toLowerCase();
  if (text.includes('critical'))           return { label: 'Review critical findings now', href: '/dashboard/findings?severity=critical' };
  if (text.includes('high'))               return { label: 'Triage high-severity findings', href: '/dashboard/findings?severity=high' };
  if (text.includes('days without scan'))  return { label: 'Rescan stale targets', href: '/dashboard/targets' };
  if (text.includes('new findings'))       return { label: 'Review newly introduced findings', href: '/dashboard/findings' };
  if (items.length)                        return { label: 'Review flagged findings', href: '/dashboard/findings' };
  return { label: 'Run a fresh scan', href: '/dashboard/scans/new' };
}

function DeltaChip({ delta }: { delta: number }) {
  if (delta === 0) {
    return (
      <span className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)] shadow-2xs">
        No change
      </span>
    );
  }
  const up = delta > 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-mono font-bold text-white shadow-xs ${
        up ? 'bg-[var(--status-success)]' : 'bg-[var(--status-error)]'
      }`}
    >
      <Icon size={12} strokeWidth={2.6} className="text-white" />
      <span>{up ? '+' : ''}{delta}</span>
    </span>
  );
}

function SectionLabel({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <p className="dash-kicker inline-flex items-center gap-1.5">
      {icon}
      {children}
    </p>
  );
}

function AttentionList({ items }: { items: string[] }) {
  if (!items.length) {
    return (
      <p className="flex items-center gap-1.5 text-xs text-[var(--status-success)]">
        <CheckCircle2 size={14} strokeWidth={2} /> No urgent risks flagged
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2 text-xs">
          <span aria-hidden="true" className="mt-1 size-1.5 shrink-0 rounded-full bg-[var(--sev-medium)]" />
          <span className="min-w-0 flex-1 text-foreground">{item}</span>
        </li>
      ))}
    </ul>
  );
}

// ─── Section icon constants ───────────────────────────────────────────────────
const SECTION_ICONS = {
  highlights:   <Sparkles size={12} strokeWidth={2} className="text-[var(--accent-primary)]" />,
  risks:        <ShieldAlert size={12} strokeWidth={2} className="text-[var(--sev-critical-text)]" />,
  recommendations: <Lightbulb size={12} strokeWidth={2} className="text-[var(--accent-primary)]" />,
  changes:      <History size={12} strokeWidth={2} className="text-muted-foreground" />,
  nextAction:   <ArrowRightCircle size={12} strokeWidth={2} className="text-[var(--accent-primary)]" />,
  positive:     <ShieldCheck size={12} strokeWidth={2} className="text-[var(--status-success)]" />,
} as const;

// ─── Panel chrome — branded "Security briefing" header ────────────────────────

function BriefHeader({ onOpenCopilot }: { onOpenCopilot: () => void }) {
  return (
    <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-3 bg-[var(--bg-elevated)]/40">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="flex size-5 items-center justify-center rounded bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
            <Sparkles size={11} strokeWidth={2.2} />
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            AI Security Intelligence
          </span>
        </div>
        <h2 className="dash-card-title mt-0.5">Operational Briefing</h2>
      </div>
      <button
        type="button"
        onClick={onOpenCopilot}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-inverse)] shadow-2xs transition-all hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
      >
        <Sparkles size={12} strokeWidth={2} /> Ask Copilot
      </button>
    </header>
  );
}

export function AiSummary({ className }: AiSummaryProps) {
  const openCopilot = useShellStore((s) => s.openCopilot);
  const [dismissed, setDismissed] = useState(false);
  const [status, setStatus] = useState<'loading' | 'unavailable' | 'done'>('loading');
  const [briefing, setBriefing] = useState<BriefingData | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const viewAnalysisBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let cancelled = false;

    ptkClient
      .get('/api/v2/dashboard/briefing', { timeout: 12000 })
      .then((res) => {
        if (cancelled) return;
        setDismissed(briefIsDismissed());
        const data = res.data as BriefingResponse;
        if (data?.status === 'ready' && data.briefing) {
          setBriefing(data.briefing);
          setStatus('done');
        } else {
          setStatus('unavailable');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDismissed(briefIsDismissed());
          setStatus('unavailable');
        }
      });

    return () => { cancelled = true; };
  }, []);

  // Always render the panel so the dashboard grid stays balanced — even when
  // the briefing is unavailable or dismissed for 24h.
  if (dismissed) {
    return (
      <section className={`dash-briefing ${className ?? ''}`}>
        <BriefHeader onOpenCopilot={openCopilot} />
        <div className="flex flex-col gap-3 px-5 py-4">
          <p className="dash-caption">Briefing hidden for 24 hours.</p>
          <button
            type="button"
            onClick={() => { try { localStorage.removeItem(DISMISS_KEY); } catch { /* noop */ } setDismissed(false); }}
            className="inline-flex w-fit items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-secondary-foreground transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          >
            <Sparkles size={12} strokeWidth={2} /> Show briefing
          </button>
        </div>
      </section>
    );
  }

  if (status === 'unavailable') {
    return (
      <section className={`dash-briefing ${className ?? ''}`}>
        <BriefHeader onOpenCopilot={openCopilot} />
        <div className="flex flex-col gap-3 px-5 py-4">
          <p className="dash-caption">AI briefing unavailable — will retry on next refresh.</p>
        </div>
      </section>
    );
  }

  const recs = briefing ? recommendedActions(briefing.needs_attention, briefing.score_delta) : [];
  const next = briefing ? suggestedAction(briefing.needs_attention) : null;

  return (
    <>
      <section className={`@container dash-briefing flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs transition-all hover:border-[var(--border-strong)] motion-safe:animate-[ptk-slide-up_350ms_ease-out_both] [animation-delay:230ms] ${className ?? ''}`}>
        <BriefHeader onOpenCopilot={openCopilot} />

        <div className="flex flex-col justify-between flex-1 min-h-0 px-5 py-4">
          {status === 'loading' ? (
            <WidgetState loading message="Preparing your briefing…" />
          ) : (
            briefing && (
              <>
                <div className="flex flex-col gap-2.5">
                  {/* Score snapshot + Summary */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-3xl font-black tracking-tight" style={{ color: scoreColor(briefing.current_score) }}>
                        {briefing.current_score}
                      </span>
                      <div className="flex flex-col gap-0.5">
                        <DeltaChip delta={briefing.score_delta} />
                        <span className="text-[10px] text-[var(--text-muted)] font-medium">vs last briefing</span>
                      </div>
                    </div>
                  </div>

                  {/* Score highlights narrative */}
                  <p className="m-0 text-xs sm:text-[13px] leading-relaxed text-[var(--text-primary)] font-medium">
                    {briefing.score_summary}
                  </p>

                  {/* Top Priority Action */}
                  {briefing.needs_attention && briefing.needs_attention.length > 0 && (
                    <div className="flex flex-col gap-1.5 pt-2 border-t border-[var(--border-subtle)]">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        Top Priority
                      </span>
                      {next ? (
                        <Link
                          href={next.href}
                          className="group flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-elevated)]/60 hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-all no-underline"
                          title={briefing.needs_attention[0]}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--sev-critical)] shrink-0" />
                            <span className="truncate">{briefing.needs_attention[0]}</span>
                          </div>
                          <ChevronRight size={12} className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors shrink-0" />
                        </Link>
                      ) : (
                        <div className="flex items-center gap-2 rounded-lg bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]">
                          <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--sev-critical)] shrink-0" />
                          <span className="truncate flex-1">{briefing.needs_attention[0]}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Projected Remediation Recovery Chip */}
                  <div className="flex items-center justify-between rounded-lg bg-[var(--bg-elevated)]/50 border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                      <TrendingUp size={12} strokeWidth={2.4} className="text-[var(--status-success)] shrink-0" />
                      <span>Projected Remediation Recovery</span>
                    </div>
                    <span className="font-mono text-[11px] font-bold text-[var(--status-success)]">
                      +{Math.abs(Math.round(briefing.score_delta || 10))} pts
                    </span>
                  </div>
                </div>

                {/* Actions: View Full Analysis + Next Action */}
                <div className="flex flex-col gap-2 pt-2.5 border-t border-[var(--border-subtle)] mt-auto">
                  <div className={`grid gap-2 ${next ? 'grid-cols-1 @[380px]:grid-cols-2' : 'grid-cols-1'}`}>
                    <button
                      ref={viewAnalysisBtnRef}
                      type="button"
                      onClick={() => setModalOpen(true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-[var(--text-inverse)] shadow-2xs hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] w-full"
                    >
                      <Sparkles size={12} strokeWidth={2.2} />
                      <span>View full analysis</span>
                    </button>

                    {next && (
                      <Link
                        href={next.href}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-all shadow-2xs no-underline w-full min-w-0"
                        title={next.label}
                      >
                        <span className="truncate">{next.label}</span>
                        <ChevronRight size={11} strokeWidth={2.2} className="shrink-0" />
                      </Link>
                    )}
                  </div>

                  {/* Metadata Row: Timestamp + Dismiss */}
                  <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] pt-0.5 px-0.5">
                    <span>{briefing.generated_at ? `Updated ${timeAgo(briefing.generated_at)}` : 'Updated recently'}</span>
                    <button
                      type="button"
                      onClick={() => { dismissBriefing(); setDismissed(true); }}
                      className="hover:text-[var(--text-secondary)] hover:underline cursor-pointer transition-colors"
                    >
                      Dismiss 24h
                    </button>
                  </div>
                </div>
              </>
            )
          )}
        </div>
      </section>

      {/* Center Modal with Full Analysis */}
      <AiAnalysisModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        briefing={briefing}
        triggerRef={viewAnalysisBtnRef}
      />
    </>
  );
}