'use client';

import React from 'react';
import { Shield } from 'lucide-react';
import type { ComplianceFramework } from '../../types';
import { ComplianceClauseItem } from './ComplianceClauseItem';

interface ComplianceFrameworkCardProps {
  framework: ComplianceFramework;
  expandedClauses: Record<string, boolean>;
  onToggleClause: (clauseId: string) => void;
}

export function ComplianceFrameworkCard({
  framework,
  expandedClauses,
  onToggleClause,
}: ComplianceFrameworkCardProps) {
  const isCompletePass = framework.score === 100;
  const isMediumPass = framework.score >= 60;
  const passCount = framework.clauses.filter((c) => c.status === 'PASS').length;

  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
      {/* ── Framework Header Banner ────────────────────────────── */}
      <div className="p-5 sm:p-6 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="size-8 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
              <Shield size={16} strokeWidth={2.4} />
            </div>
            <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
              {framework.name}
            </h3>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold border shadow-2xs ${
                isCompletePass
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                  : isMediumPass
                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                  : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
              }`}
            >
              {framework.score}% Compliant ({framework.status})
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] font-mono m-0 pt-0.5">
            Authority: <strong className="text-[var(--text-secondary)]">{framework.authority}</strong> · Scope: {framework.scope}
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs text-[var(--text-muted)]">
          <span>{passCount} / {framework.clauses.length} Passed</span>
        </div>
      </div>

      {/* ── Clauses List ───────────────────────────────────────── */}
      <div className="divide-y divide-[var(--border-subtle)]">
        {framework.clauses.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--text-muted)] font-mono">
            No clauses matched current search/status filters for this framework.
          </div>
        ) : (
          framework.clauses.map((clause) => (
            <ComplianceClauseItem
              key={clause.clause_id}
              clause={clause}
              isExpanded={Boolean(expandedClauses[clause.clause_id])}
              onToggleExpand={() => onToggleClause(clause.clause_id)}
            />
          ))
        )}
      </div>
    </div>
  );
}
