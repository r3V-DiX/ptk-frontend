'use client';

import React from 'react';
import { Sparkles, RefreshCw } from 'lucide-react';
import type { FirmwareAIInsight } from '../../types';
import { AIExecutiveSummaryBanner } from './AIExecutiveSummaryBanner';
import { AIAttackChainsCard } from './AIAttackChainsCard';
import { AIThreatVectorsGrid } from './AIThreatVectorsGrid';
import { AIRemediationBlueprint } from './AIRemediationBlueprint';

export interface FirmwareAIInsightsViewProps {
  insights: FirmwareAIInsight | null;
  loading?: boolean;
  regenerating?: boolean;
  onRegenerate?: () => void;
  onOpenCopilot?: (initialPrompt?: string) => void;
}

export function FirmwareAIInsightsView({
  insights,
  loading,
  regenerating,
  onRegenerate,
  onOpenCopilot,
}: FirmwareAIInsightsViewProps) {
  if (loading) {
    return (
      <div className="p-16 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col items-center justify-center gap-4 text-center">
        <div className="relative">
          <div className="size-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Sparkles size={24} className="animate-pulse" />
          </div>
          <div className="absolute -inset-1 rounded-2xl border border-indigo-500/30 animate-ping pointer-events-none" />
        </div>
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
            Synthesizing AI Security Posture & Attack Chains...
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 font-mono">
            Querying Claude Bedrock intelligence models with extracted firmware telemetry & checksec metrics.
          </p>
        </div>
      </div>
    );
  }

  if (!insights) {
    return (
      <div className="p-12 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs text-center space-y-4">
        <div className="size-12 mx-auto rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
          <Sparkles size={24} />
        </div>
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
            AI Threat Intelligence Not Yet Generated
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1.5 max-w-md mx-auto">
            Synthesize compound attack chains, threat vectors, and compiler hardening blueprints using Claude Bedrock.
          </p>
        </div>
        <button
          type="button"
          onClick={onRegenerate}
          disabled={regenerating}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all shadow-md shadow-indigo-600/20 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={14} className={regenerating ? 'animate-spin' : ''} />
          <span>{regenerating ? 'Synthesizing...' : 'Generate AI Security Insights'}</span>
        </button>
      </div>
    );
  }

  const {
    attack_chains = [],
    threat_vectors = [],
    remediation_blueprint,
  } = insights;

  return (
    <div className="space-y-6">
      {/* 1. Executive Briefing Hero Card */}
      <AIExecutiveSummaryBanner
        insights={insights}
        regenerating={regenerating}
        onRegenerate={onRegenerate}
        onOpenCopilot={onOpenCopilot}
      />

      {/* 2. Compound Attack Chains Section */}
      <AIAttackChainsCard
        attackChains={attack_chains}
        onOpenCopilot={onOpenCopilot}
      />

      {/* 3. Attack Surface Threat Vectors Grid */}
      {threat_vectors.length > 0 && (
        <AIThreatVectorsGrid threatVectors={threat_vectors} />
      )}

      {/* 4. Remediation Blueprint & Toolchain Hardening */}
      {remediation_blueprint && (
        <AIRemediationBlueprint
          remediationBlueprint={remediation_blueprint}
        />
      )}
    </div>
  );
}

export default FirmwareAIInsightsView;
