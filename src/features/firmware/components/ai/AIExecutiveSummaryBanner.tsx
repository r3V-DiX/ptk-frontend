'use client';

import React from 'react';
import {
  Sparkles,
  Zap,
  MessageSquareCode,
  RefreshCw,
} from 'lucide-react';
import type { FirmwareAIInsight } from '../../types';

interface AIExecutiveSummaryBannerProps {
  insights: FirmwareAIInsight;
  regenerating?: boolean;
  onRegenerate?: () => void;
  onOpenCopilot?: (initialPrompt?: string) => void;
}

export function AIExecutiveSummaryBanner({
  insights,
  regenerating,
  onRegenerate,
  onOpenCopilot,
}: AIExecutiveSummaryBannerProps) {
  const {
    executive_summary,
    overall_risk_verdict,
    model_used,
    tokens_used,
  } = insights;

  const isCriticalRisk =
    overall_risk_verdict?.toLowerCase().includes('critical') ||
    overall_risk_verdict?.toLowerCase().includes('compromise');
  const isHighRisk = overall_risk_verdict?.toLowerCase().includes('high');

  return (
    <div
      className={`rounded-2xl border p-6 sm:p-7 relative overflow-hidden transition-all shadow-sm ${
        isCriticalRisk
          ? 'border-rose-500/30 bg-gradient-to-br from-rose-500/[0.04] via-[var(--bg-card)] to-[var(--bg-card)]'
          : isHighRisk
          ? 'border-amber-500/30 bg-gradient-to-br from-amber-500/[0.04] via-[var(--bg-card)] to-[var(--bg-card)]'
          : 'border-indigo-500/30 bg-gradient-to-br from-indigo-500/[0.04] via-[var(--bg-card)] to-[var(--bg-card)]'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[var(--border-default)]">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
              <Sparkles size={12} className="text-indigo-400" />
              <span>{model_used || 'Claude Bedrock Intelligence'}</span>
            </span>

            {insights.cached ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                <Zap size={12} className="text-cyan-400" />
                <span>Cached Intelligence • 0 Tokens</span>
              </span>
            ) : tokens_used > 0 ? (
              <span className="text-[10px] font-mono text-[var(--text-muted)] bg-[var(--bg-elevated)] px-2 py-1 rounded-lg border border-[var(--border-subtle)]">
                {tokens_used.toLocaleString()} tokens
              </span>
            ) : null}

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold tracking-wide uppercase shadow-xs ${
                isCriticalRisk
                  ? 'bg-rose-500 text-white shadow-rose-500/25'
                  : isHighRisk
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-emerald-500 text-white'
              }`}
            >
              <span className="size-1.5 rounded-full bg-white animate-pulse" />
              {overall_risk_verdict || 'Security Posture Evaluated'}
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <span>Executive Security Posture Briefing</span>
          </h2>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2.5 shrink-0">
          {onOpenCopilot && (
            <button
              type="button"
              onClick={() => onOpenCopilot('Explain the strategic risk of this firmware posture.')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-primary)] hover:border-indigo-500/50 transition-all cursor-pointer shadow-xs"
            >
              <MessageSquareCode size={14} className="text-indigo-400" />
              <span>Ask Copilot</span>
            </button>
          )}

          {onRegenerate && (
            <button
              type="button"
              onClick={onRegenerate}
              disabled={regenerating}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-xs shadow-indigo-600/20 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={13} className={regenerating ? 'animate-spin' : ''} />
              <span>{regenerating ? 'Re-analyzing...' : 'Re-synthesize'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="pt-5">
        <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed m-0 whitespace-pre-wrap font-sans">
          {executive_summary}
        </p>
      </div>
    </div>
  );
}
