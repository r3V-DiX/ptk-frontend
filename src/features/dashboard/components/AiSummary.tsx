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

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Sparkles, ArrowUpRight, ArrowDownRight, ChevronRight, Cpu,
  AlertTriangle, CheckCircle2, ArrowRight, ShieldCheck, History,
  Lightbulb, ShieldAlert, ArrowRightCircle,
} from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { useShellStore } from '@/lib/store/shellStore';
import { WidgetState } from './DashBits';
import { timeAgo } from '@/lib/utils/time';
import { scoreColor, sevColor } from '@/components/shell/copilot-types';
import type { BriefingData } from '@/components/shell/copilot-types';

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
    return <span className="rounded-full bg-[var(--bg-hover)] px-2 py-0.5 text-xs font-semibold text-muted-foreground">No change</span>;
  }
  const up = delta > 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  const color = up ? 'var(--score-up)' : 'var(--score-down)';
  return (
    <span
      className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold"
      style={{ color, backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)` }}
    >
      <Icon size={13} strokeWidth={2} />
      {up ? '+' : ''}{delta}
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
    <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
      <div className="min-w-0">
        <p className="dash-kicker inline-flex items-center gap-1.5">
          <Sparkles size={12} strokeWidth={2} className="text-[var(--accent-primary)]" />
          Security briefing
        </p>
        <h2 className="dash-card-title">AI operational brief</h2>
      </div>
      <button
        type="button"
        onClick={onOpenCopilot}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-inverse)] transition-[background-color,transform] duration-150 ease-out hover:bg-[color-mix(in_srgb,var(--accent-primary)_88%,white)] motion-safe:active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
      >
        <Sparkles size={13} strokeWidth={2} /> Open Copilot
      </button>
    </header>
  );
}

export function AiSummary({ className }: AiSummaryProps) {
  const openCopilot = useShellStore((s) => s.openCopilot);
  const [dismissed, setDismissed] = useState(false);
  const [status, setStatus] = useState<'loading' | 'unavailable' | 'done'>('loading');
  const [briefing, setBriefing] = useState<BriefingData | null>(null);

  useEffect(() => {
    let cancelled = false;

    ptkClient
      .get('/api/v1/dashboard/briefing', { timeout: 12000 })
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
    <section className={`dash-briefing motion-safe:animate-[ptk-slide-up_350ms_ease-out_both] [animation-delay:230ms] ${className ?? ''}`}>
      <BriefHeader onOpenCopilot={openCopilot} />

      <div className="flex flex-col gap-4 px-5 py-4">
        {status === 'loading' ? (
          <WidgetState loading message="Preparing your briefing…" />
        ) : (
          briefing && (
            <>
              {/* Score snapshot — the anchor of the brief */}
              <div className="flex items-center gap-3">
                <span className="dash-metric-lg" style={{ color: scoreColor(briefing.current_score) }}>
                  {briefing.current_score}
                </span>
                <div className="flex flex-col gap-1">
                  <DeltaChip delta={briefing.score_delta} />
                  <span className="dash-caption">vs last briefing</span>
                </div>
              </div>

              {/* Today's Highlights */}
              <div className="flex flex-col gap-2 rounded-lg border border-border bg-[var(--bg-elevated)] px-3.5 py-3">
                <SectionLabel icon={SECTION_ICONS.highlights}>Today&apos;s highlights</SectionLabel>
                <p className="m-0 text-sm leading-relaxed text-foreground">{briefing.score_summary}</p>
              </div>

              {/* Key Risks */}
              <div className="flex flex-col gap-2">
                <SectionLabel icon={SECTION_ICONS.risks}>Key risks</SectionLabel>
                <AttentionList items={briefing.needs_attention} />
              </div>

              {/* Recommendations — numbered for scannability */}
              {recs.length > 0 && (
                <div className="flex flex-col gap-2">
                  <SectionLabel icon={SECTION_ICONS.recommendations}>Recommendations</SectionLabel>
                  <ul className="flex flex-col gap-1">
                    {recs.map((r, i) => (
                      <li key={r.label}>
                        <Link
                          href={r.href}
                          className="group/rec inline-flex w-full items-center gap-2 rounded-md px-1 py-1.5 text-xs font-medium text-secondary-foreground no-underline transition-colors hover:bg-[var(--bg-elevated)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)]"
                        >
                          <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center rounded-full bg-[var(--accent-subtle)] text-xs font-bold text-[var(--accent-primary)]">
                            {i + 1}
                          </span>
                          <span className="min-w-0 flex-1">{r.label}</span>
                          <ChevronRight size={12} strokeWidth={2} className="shrink-0 text-muted-foreground opacity-0 transition-[opacity,transform] duration-150 ease-out group-hover/rec:translate-x-0.5 group-hover/rec:opacity-100" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Positive Signals */}
              {briefing.positive_note && (
                <div className="flex flex-col gap-2 rounded-lg border border-border bg-[var(--bg-elevated)] px-3.5 py-3">
                  <SectionLabel icon={SECTION_ICONS.positive}>Positive signals</SectionLabel>
                  <p className="m-0 text-xs leading-relaxed text-[var(--status-success)]">{briefing.positive_note}</p>
                </div>
              )}

              {/* Recent changes — only when there's a story to tell */}
              {briefing.change_reason && (
                <div className="flex flex-col gap-2">
                  <SectionLabel icon={SECTION_ICONS.changes}>Recent changes</SectionLabel>
                  <p className="m-0 text-xs leading-relaxed text-muted-foreground">{briefing.change_reason}</p>
                </div>
              )}

              {/* Recommended Next Action */}
              {next && (
                <div className="flex flex-col gap-2 border-t border-border pt-3.5">
                  <SectionLabel icon={SECTION_ICONS.nextAction}>Recommended next action</SectionLabel>
                  <Link
                    href={next.href}
                    className="group/next inline-flex items-center justify-between gap-2 rounded-md bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-[var(--text-inverse)] no-underline transition-[background-color,box-shadow,transform] duration-150 ease-out hover:bg-[color-mix(in_srgb,var(--accent-primary)_88%,white)] hover:shadow-md motion-safe:active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                  >
                    {next.label}
                    <ChevronRight size={13} strokeWidth={2} className="transition-transform duration-150 ease-out group-hover/next:translate-x-0.5" />
                  </Link>
                </div>
              )}

              {/* Sources — model + generated time (honest provenance) */}
              <div className="flex items-center justify-between gap-3 border-t border-border pt-2.5">
                <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                  <Cpu size={12} strokeWidth={2} className="shrink-0" />
                  <span className="truncate">{briefing.model}</span>
                </span>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-xs text-muted-foreground">
                    Updated {briefing.generated_at ? timeAgo(briefing.generated_at) : 'recently'}
                  </span>
                  <button
                    type="button"
                    onClick={() => { dismissBriefing(); setDismissed(true); }}
                    className="text-xs text-muted-foreground underline-offset-2 transition-colors hover:text-secondary-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)]"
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
  );
}