'use client';

import React from 'react';

interface RemediationTabProps {
  topRemediations: any[];
}

export function RemediationTab({ topRemediations }: RemediationTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-mono font-bold text-[var(--text-primary)] uppercase tracking-wider m-0">
            Prioritized Hardening Recommendations
          </h3>
          <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5">
            Top remediation steps ordered by expected security score improvement.
          </p>
        </div>
      </div>

      {topRemediations.length === 0 ? (
        <div className="p-8 text-center rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/30 font-mono text-xs text-[var(--text-muted)]">
          Zero high-priority remediations identified. Firmware image exhibits solid baseline hardening.
        </div>
      ) : (
        <div className="space-y-3">
          {topRemediations.map((rem: any, idx: number) => (
            <div
              key={idx}
              className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-indigo-500/40 transition-colors"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="size-6 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 text-xs font-mono font-bold flex items-center justify-center shrink-0">
                    #{idx + 1}
                  </span>
                  <span className="font-bold text-xs sm:text-sm text-[var(--text-primary)]">
                    {rem.action}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--text-muted)] flex-wrap">
                  <span>
                    Category: <strong className="text-[var(--text-secondary)]">{rem.category}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Target: <strong className="text-[var(--text-secondary)]">{rem.target || 'RootFS Container'}</strong>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 self-start sm:self-auto">
                <div className="px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono font-bold text-xs">
                  +{rem.estimated_score_boost || 0}% Score Boost
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
