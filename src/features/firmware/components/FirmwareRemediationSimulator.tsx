'use client';

import React, { useState, useMemo } from 'react';
import {
  Wrench,
  CheckCircle2,
  TrendingUp,
  Sparkles,
  RotateCcw,
  ShieldCheck,
  ArrowRight,
  Zap,
  Info,
} from 'lucide-react';
import type { FirmwareScoreBreakdown, FirmwareRemediationItem } from '../types';

interface FirmwareRemediationSimulatorProps {
  auditId: string;
  breakdown?: FirmwareScoreBreakdown | null;
  className?: string;
}

export function FirmwareRemediationSimulator({
  auditId,
  breakdown,
  className = '',
}: FirmwareRemediationSimulatorProps) {
  const [resolvedIds, setResolvedIds] = useState<Set<string>>(new Set());

  const topRemediations = useMemo(() => {
    return breakdown?.top_remediations || [];
  }, [breakdown]);

  const originalScore = breakdown?.security_score ?? 100.0;
  const originalGrade = (breakdown?.grade || 'A+').toUpperCase();

  const toggleRemediation = (id: string) => {
    setResolvedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    setResolvedIds(new Set(topRemediations.map((r) => r.id)));
  };

  const handleReset = () => {
    setResolvedIds(new Set());
  };

  // Calculate projected simulated score
  const { simulatedScore, scoreBoost, simulatedGrade, simulatedStatus } = useMemo(() => {
    let boost = 0.0;
    topRemediations.forEach((r) => {
      if (resolvedIds.has(r.id)) {
        boost += Number(r.estimated_score_boost) || 0.0;
      }
    });

    const simScore = Math.min(100.0, Math.max(0.0, originalScore + boost));

    let grade = 'F';
    let status = 'Critical Failure';
    if (simScore >= 95.0) {
      grade = 'A+';
      status = 'Hardened Leader';
    } else if (simScore >= 85.0) {
      grade = 'A';
      status = 'Strong Posture';
    } else if (simScore >= 70.0) {
      grade = 'B';
      status = 'Acceptable';
    } else if (simScore >= 55.0) {
      grade = 'C';
      status = 'Moderate Risk';
    } else if (simScore >= 40.0) {
      grade = 'D';
      status = 'Elevated Risk';
    }

    return {
      simulatedScore: Number(simScore.toFixed(1)),
      scoreBoost: Number(boost.toFixed(1)),
      simulatedGrade: grade,
      simulatedStatus: status,
    };
  }, [originalScore, topRemediations, resolvedIds]);

  const isGradeImproved = simulatedGrade !== originalGrade && simulatedScore > originalScore;

  if (topRemediations.length === 0) {
    return (
      <div className={`p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] text-center space-y-2 ${className}`}>
        <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mx-auto">
          <ShieldCheck size={20} />
        </div>
        <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">No Actionable Remediations Required</h4>
        <p className="text-xs text-[var(--text-muted)] m-0">
          This firmware image demonstrates pristine hardening with zero critical exploit vectors.
        </p>
      </div>
    );
  }

  return (
    <div className={`p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] space-y-5 shadow-xs ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <Zap size={18} className="text-amber-400" />
            <span>Remediation Impact Simulator</span>
          </h3>
          <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5">
            Toggle high-leverage fixes to calculate projected score boost and letter grade elevation in real time.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSelectAll}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
          >
            Select All
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
            title="Reset simulated selections"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Projection Scorecard Hero Banner */}
      <div className="p-4 sm:p-5 rounded-xl border border-indigo-500/30 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-indigo-500/5 flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Current State */}
        <div className="flex items-center gap-3 text-center sm:text-left">
          <div className="size-11 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] flex items-center justify-center font-black text-xl text-[var(--text-primary)] shadow-xs">
            {originalGrade}
          </div>
          <div>
            <span className="text-[11px] font-mono text-[var(--text-muted)] block">Current Posture</span>
            <span className="text-sm font-bold text-[var(--text-secondary)] font-mono">{originalScore.toFixed(1)} / 100</span>
          </div>
        </div>

        {/* Transition Arrow */}
        <div className="flex items-center gap-2 text-indigo-400">
          <div className="h-0.5 w-6 sm:w-12 bg-indigo-500/40" />
          <div className="px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-xs font-bold font-mono flex items-center gap-1">
            <TrendingUp size={13} className="text-emerald-400" />
            <span>+{scoreBoost.toFixed(1)} pts</span>
          </div>
          <ArrowRight size={16} />
          <div className="h-0.5 w-6 sm:w-12 bg-indigo-500/40" />
        </div>

        {/* Simulated Projected State */}
        <div className="flex items-center gap-3 text-center sm:text-right">
          <div>
            <span className="text-[11px] font-mono text-[var(--text-muted)] block">Projected Posture</span>
            <span className="text-sm font-bold text-emerald-400 font-mono">
              {simulatedScore.toFixed(1)} <span className="text-xs text-[var(--text-muted)]">/ 100</span>
            </span>
          </div>
          <div
            className={`size-11 rounded-xl flex items-center justify-center font-black text-xl shadow-md border ${
              isGradeImproved
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 animate-pulse'
                : 'bg-[var(--bg-card)] text-indigo-400 border-indigo-500/30'
            }`}
          >
            {simulatedGrade}
          </div>
        </div>
      </div>

      {/* Interactive Remediations Checklist */}
      <div className="space-y-2.5">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">
          Select Recommended Fixes ({resolvedIds.size} of {topRemediations.length} Selected)
        </span>

        {topRemediations.map((rem) => {
          const isChecked = resolvedIds.has(rem.id);

          return (
            <div
              key={rem.id}
              onClick={() => toggleRemediation(rem.id)}
              className={`p-3.5 sm:p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3.5 ${
                isChecked
                  ? 'border-emerald-500/40 bg-emerald-500/5 shadow-xs'
                  : 'border-[var(--border-default)] bg-[var(--bg-elevated)]/40 hover:border-indigo-500/30 hover:bg-[var(--bg-elevated)]'
              }`}
            >
              {/* Checkbox */}
              <div
                className={`size-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                  isChecked
                    ? 'bg-emerald-500 border-emerald-500 text-white'
                    : 'border-[var(--border-default)] bg-[var(--bg-card)]'
                }`}
              >
                {isChecked && <CheckCircle2 size={13} strokeWidth={3} />}
              </div>

              {/* Action Description */}
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2">
                  <h4 className={`text-xs sm:text-sm font-bold m-0 ${isChecked ? 'text-emerald-300 line-through opacity-90' : 'text-[var(--text-primary)]'}`}>
                    {rem.action}
                  </h4>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0 self-start sm:self-auto">
                    +{rem.estimated_score_boost}% Boost
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--text-muted)]">
                  <span className="px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)]">
                    {rem.category}
                  </span>
                  {rem.target && (
                    <span className="truncate max-w-xs text-[var(--text-secondary)]">
                      Target: {rem.target}
                    </span>
                  )}
                </div>

                {rem.description && (
                  <p className="text-xs text-[var(--text-secondary)] m-0 pt-0.5">
                    {rem.description}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
