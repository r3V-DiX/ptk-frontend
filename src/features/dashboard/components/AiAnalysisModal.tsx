'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  X,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  ArrowRightCircle,
  History,
  Cpu,
  ChevronRight,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { scoreColor, scoreLabel } from '@/components/shell/copilot-types';
import type { BriefingData } from '@/components/shell/copilot-types';
import { timeAgo } from '@/lib/utils/time';
import { useShellStore } from '@/lib/store/shellStore';

function formatModelName(model?: string): string {
  if (!model) return 'AI Engine';
  if (model.includes('claude-3-5-sonnet') || model.includes('claude-3.5-sonnet')) return 'Claude 3.5 Sonnet';
  if (model.includes('claude-3-sonnet')) return 'Claude 3 Sonnet';
  if (model.includes('claude-3-haiku')) return 'Claude 3 Haiku';
  if (model.includes('claude-3-opus')) return 'Claude 3 Opus';
  if (model.includes('gpt-4o')) return 'GPT-4o';
  if (model.includes('gpt-4')) return 'GPT-4';
  return model.replace(/^us\.anthropic\./, '').replace(/^anthropic\./, '');
}

interface AiAnalysisModalProps {
  open: boolean;
  onClose: () => void;
  briefing: BriefingData | null;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
}

export function AiAnalysisModal({ open, onClose, briefing, triggerRef }: AiAnalysisModalProps) {
  const openCopilot = useShellStore((s) => s.openCopilot);
  const modalRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  // Focus management: move focus into modal on open, trap focus, return focus on close
  useEffect(() => {
    if (!open) return;

    // Focus close button on mount
    const timer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      // Return focus to trigger button
      triggerRef?.current?.focus();
    };
  }, [open, onClose, triggerRef]);

  if (!open || !briefing) return null;

  const score = briefing.current_score;
  const delta = briefing.score_delta;
  const up = delta >= 0;
  const DeltaIcon = up ? ArrowUpRight : ArrowDownRight;
  const deltaColor = up ? 'var(--score-up)' : 'var(--score-down)';

  // Analyze needs_attention to detect severity presence
  const items = briefing.needs_attention ?? [];
  const hasCritical = items.some((item) => /critical/i.test(item));
  const hasHigh = items.some((item) => /high/i.test(item));

  const risksHeading = hasCritical
    ? 'Critical & High Risks Requiring Immediate Triage'
    : hasHigh
    ? 'High-Severity Risks Requiring Attention'
    : 'Identified Risk Factors';

  const ctaSeverityParam = hasCritical ? 'critical' : hasHigh ? 'high' : '';
  const ctaLabel = hasCritical
    ? 'Triage Critical Findings'
    : hasHigh
    ? 'Review High Findings'
    : 'Review All Findings';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-analysis-modal-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/50 [backdrop-filter:blur(2px)] animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="relative flex flex-col w-full max-w-[880px] max-h-[85vh] rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
      >
        {/* Modal Header */}
        <header className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-6 py-4 bg-[var(--bg-elevated)]/50 shrink-0">
          <div className="flex items-center gap-3">
            <span className="flex size-8 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] shadow-2xs">
              <Sparkles size={16} strokeWidth={2.2} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="ai-analysis-modal-title" className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
                  AI Security Analysis
                </h2>
                <span className="rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-1.5 py-0.2 text-[10px] font-mono font-bold text-[var(--accent-primary)]">
                  AI GENERATED
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5">
                Executive interpretation of vulnerabilities, asset exposure, and posture trajectory
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close AI analysis modal"
            className="flex size-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </header>

        {/* Modal Body — Scrollable */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 text-sm text-[var(--text-primary)]">
          {/* Posture Score Snapshot Box */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60">
            <div className="flex items-center gap-4">
              <span className="font-mono text-4xl font-black tracking-tight" style={{ color: scoreColor(score) }}>
                {score}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-[var(--text-primary)]">
                    {scoreLabel(score)} Posture
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-mono font-bold text-white shadow-xs ${
                        up ? 'bg-[var(--status-success)]' : 'bg-[var(--status-error)]'
                      }`}
                    >
                      <DeltaIcon size={12} strokeWidth={2.6} className="text-white" />
                      <span>{up ? '+' : ''}{delta}</span>
                    </span>
                    <span className="font-medium text-[var(--text-muted)] text-xs">vs last briefing</span>
                  </div>
                </div>
                <span className="text-xs text-[var(--text-muted)] mt-0.5 block">
                  Security rating derived from active scan findings and asset exposure
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/dashboard/findings"
                onClick={onClose}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline no-underline"
              >
                <span>View all findings</span>
                <ChevronRight size={12} strokeWidth={2.2} />
              </Link>
            </div>
          </div>

          {/* Executive Summary */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <Sparkles size={13} className="text-[var(--accent-primary)]" />
              <span>Executive Summary</span>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-primary)] m-0">
              {briefing.score_summary}
            </p>
          </div>

          {/* Key Risks */}
          {items.length > 0 && (
            <div className={`flex flex-col gap-2.5 p-4 rounded-xl border ${
              hasCritical
                ? 'border-[var(--sev-critical-border)]/40 bg-[var(--sev-critical-bg)]/10'
                : 'border-[var(--sev-high-border)]/40 bg-[var(--sev-high-bg)]/10'
            }`}>
              <div className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${
                hasCritical ? 'text-[var(--sev-critical-text)]' : 'text-[var(--sev-high-text)]'
              }`}>
                <ShieldAlert size={14} />
                <span>{risksHeading}</span>
              </div>
              <ul className="flex flex-col gap-2 list-none p-0 m-0">
                {items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs sm:text-[13px] leading-snug">
                    <span className={`mt-1.5 size-1.5 shrink-0 rounded-full ${hasCritical ? 'bg-[var(--sev-critical)]' : 'bg-[var(--sev-high)]'}`} />
                    <span className="text-[var(--text-primary)] font-medium">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Recommended Next Action */}
          {items.length > 0 && (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-subtle)]/30">
              <div className="flex items-start gap-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white shadow-2xs">
                  <ArrowRightCircle size={15} strokeWidth={2.2} />
                </span>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-primary)] block">
                    Recommended Next Action
                  </span>
                  <p className="text-xs text-[var(--text-primary)] font-medium mt-0.5 m-0">
                    {hasCritical
                      ? 'Remediate critical CVEs on exposed targets to improve your security score.'
                      : 'Review and patch identified high-severity findings across assets.'}
                  </p>
                </div>
              </div>

              <Link
                href={ctaSeverityParam ? `/dashboard/findings?severity=${ctaSeverityParam}` : '/dashboard/findings'}
                onClick={onClose}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white no-underline shadow-2xs hover:bg-[var(--accent-primary-hover)] transition-all"
              >
                <span>{ctaLabel}</span>
                <ChevronRight size={13} strokeWidth={2.2} />
              </Link>
            </div>
          )}

          {/* Positive Signals (if available) */}
          {briefing.positive_note && (
            <div className="flex flex-col gap-2 p-3 rounded-xl border border-[var(--status-success)]/20 bg-[var(--status-success-bg)]/20">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--status-success)]">
                <ShieldCheck size={14} />
                <span>Positive Security Signals</span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--status-success)] m-0">
                {briefing.positive_note}
              </p>
            </div>
          )}

          {/* Recent Changes Story */}
          {briefing.change_reason && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <History size={13} />
                <span>Recent Posture Trajectory Changes</span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)] m-0">
                {briefing.change_reason}
              </p>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-6 py-3 bg-[var(--bg-elevated)]/50 shrink-0 text-xs">
          <div className="flex items-center gap-3 text-[var(--text-muted)]">
            <span className="flex items-center gap-1">
              <Cpu size={12} />
              <span>Model: <strong className="font-mono text-[var(--text-secondary)]">{formatModelName(briefing.model)}</strong></span>
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Clock size={12} />
              <span>Generated {briefing.generated_at ? timeAgo(briefing.generated_at) : 'recently'}</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                openCopilot();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-inverse)] shadow-2xs hover:bg-[var(--accent-primary-hover)] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <Sparkles size={12} />
              <span>Ask Copilot</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
            >
              Close
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}