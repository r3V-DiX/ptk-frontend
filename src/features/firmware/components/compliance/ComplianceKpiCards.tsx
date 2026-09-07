'use client';

import React from 'react';
import { Activity, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import type { FirmwareComplianceMatrix } from '../../types';

interface ComplianceKpiCardsProps {
  complianceMatrix: FirmwareComplianceMatrix | null;
  loading: boolean;
}

export function ComplianceKpiCards({ complianceMatrix, loading }: ComplianceKpiCardsProps) {
  const totalClausesCount = complianceMatrix?.summary?.total_clauses ?? 0;
  const passedCount = complianceMatrix?.summary?.passed_clauses ?? 0;
  const failedCount = complianceMatrix?.summary?.failed_clauses ?? 0;
  const warnCount = complianceMatrix?.summary?.warn_clauses ?? 0;
  const overallScore = complianceMatrix?.overall_readiness_score ?? 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
      {/* 1. Overall Readiness Score */}
      <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Activity size={18} strokeWidth={2.2} />
            </div>
            <div>
              <span className="text-sm font-bold text-[var(--text-primary)] block">Readiness Score</span>
              <span className="text-[11px] text-[var(--text-muted)]">Across 6 standards</span>
            </div>
          </div>
          <span
            className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
              overallScore >= 80
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                : overallScore >= 50
                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
            }`}
          >
            {complianceMatrix?.readiness_status || 'Evaluating'}
          </span>
        </div>

        <div>
          <div className="flex items-baseline justify-between mb-2">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
              {loading ? '...' : `${overallScore}%`}
            </div>
            <span className="text-xs text-[var(--text-muted)]">
              Status:{' '}
              <strong className="text-[var(--text-secondary)]">
                {overallScore >= 80 ? 'Ready' : 'Remediation Needed'}
              </strong>
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
            <div
              className={`h-full transition-all duration-300 ${
                overallScore >= 80
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50'
                  : overallScore >= 50
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-sm shadow-amber-500/50'
                  : 'bg-gradient-to-r from-rose-500 to-pink-500 shadow-sm shadow-rose-500/50'
              }`}
              style={{ width: `${Math.min(100, Math.max(4, overallScore))}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
          <span>Clauses Evaluated</span>
          <strong className="text-[var(--text-primary)]">{totalClausesCount} Rules</strong>
        </div>
      </div>

      {/* 2. Passed Clauses */}
      <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center shrink-0">
              <CheckCircle2 size={18} strokeWidth={2.2} />
            </div>
            <div>
              <span className="text-sm font-bold text-[var(--text-primary)] block">Compliant Clauses</span>
              <span className="text-[11px] text-[var(--text-muted)]">Passing verification</span>
            </div>
          </div>
          <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            Passed
          </span>
        </div>

        <div className="text-3xl sm:text-[34px] font-black tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums">
          {loading ? '...' : passedCount}
        </div>

        <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
          <span>Pass Percentage</span>
          <strong className="text-emerald-600 dark:text-emerald-400">
            {totalClausesCount > 0 ? `${Math.round((passedCount / totalClausesCount) * 100)}%` : '0%'}
          </strong>
        </div>
      </div>

      {/* 3. Failed Clauses */}
      <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-rose-500/40 transition-all">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center shrink-0">
              <XCircle size={18} strokeWidth={2.2} />
            </div>
            <div>
              <span className="text-sm font-bold text-[var(--text-primary)] block">Violations &amp; Fails</span>
              <span className="text-[11px] text-[var(--text-muted)]">Non-compliant checks</span>
            </div>
          </div>
          <span
            className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
              failedCount > 0
                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
            }`}
          >
            {failedCount > 0 ? 'Action Needed' : 'Zero Fails'}
          </span>
        </div>

        <div className="text-3xl sm:text-[34px] font-black tracking-tight text-rose-600 dark:text-rose-400 tabular-nums">
          {loading ? '...' : failedCount}
        </div>

        <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
          <span>Mandatory Gaps</span>
          <strong className="text-rose-600 dark:text-rose-400">{failedCount} Clauses Blocked</strong>
        </div>
      </div>

      {/* 4. Warnings & Advisory */}
      <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center shrink-0">
              <AlertTriangle size={18} strokeWidth={2.2} />
            </div>
            <div>
              <span className="text-sm font-bold text-[var(--text-primary)] block">Warnings &amp; Advisory</span>
              <span className="text-[11px] text-[var(--text-muted)]">Partial compliance</span>
            </div>
          </div>
          <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            Advisory
          </span>
        </div>

        <div className="text-3xl sm:text-[34px] font-black tracking-tight text-amber-600 dark:text-amber-400 tabular-nums">
          {loading ? '...' : warnCount}
        </div>

        <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
          <span>Recommended Actions</span>
          <strong className="text-amber-600 dark:text-amber-400">{warnCount} Items</strong>
        </div>
      </div>
    </div>
  );
}
