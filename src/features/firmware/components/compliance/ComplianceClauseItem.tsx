'use client';

import React from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  ShieldCheck,
  FileCode,
} from 'lucide-react';
import type { ComplianceClause } from '../../types';

interface ComplianceClauseItemProps {
  clause: ComplianceClause;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export function ComplianceClauseItem({
  clause,
  isExpanded,
  onToggleExpand,
}: ComplianceClauseItemProps) {
  const isPass = clause.status === 'PASS';
  const isFail = clause.status === 'FAIL';
  const hasNonCompliantFiles = Boolean(clause.non_compliant_items && clause.non_compliant_items.length > 0);

  return (
    <div
      className={`transition-colors ${
        isFail
          ? 'bg-rose-500/[0.02] hover:bg-rose-500/[0.04]'
          : isPass
          ? 'hover:bg-[var(--bg-elevated)]/40'
          : 'bg-amber-500/[0.02] hover:bg-amber-500/[0.04]'
      }`}
    >
      {/* ── Clause Header Row ─────────────────────────────────── */}
      <div
        onClick={onToggleExpand}
        className="p-4 sm:p-5 flex items-start justify-between gap-4 cursor-pointer select-none"
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="mt-0.5 shrink-0">
            {isPass ? (
              <CheckCircle2 size={18} className="text-emerald-500" />
            ) : isFail ? (
              <XCircle size={18} className="text-rose-500" />
            ) : (
              <AlertTriangle size={18} className="text-amber-500" />
            )}
          </div>

          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg bg-[var(--bg-elevated)] text-indigo-500 dark:text-indigo-400 border border-[var(--border-default)]">
                {clause.clause_id}
              </span>
              <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">
                {clause.title}
              </h4>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                [{clause.framework_ref}]
              </span>
            </div>

            <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed font-sans">
              {clause.description}
            </p>

            {/* Direct Evidence preview */}
            <div className="text-[11px] font-mono text-[var(--text-secondary)] pt-1 flex items-start gap-1.5 flex-wrap">
              <span className="text-[var(--text-muted)] font-semibold">Evidence:</span>
              <span
                className={`font-semibold ${
                  isFail
                    ? 'text-rose-600 dark:text-rose-400'
                    : isPass
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {clause.evidence}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 pt-0.5">
          <span
            className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-md border shadow-2xs ${
              isPass
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                : isFail
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
                : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
            }`}
          >
            {clause.status}
          </span>
          <div className="text-[var(--text-muted)]">
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </div>
        </div>
      </div>

      {/* ── Expandable Non-Compliant Items & Remediation Guidance ── */}
      {isExpanded && (
        <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/20 space-y-4 text-xs">
          {/* Non-compliant Files Itemization */}
          {hasNonCompliantFiles && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 font-bold text-rose-600 dark:text-rose-400 text-xs font-mono">
                <ShieldAlert size={15} />
                <span>Specific Non-Compliant Files &amp; Binaries ({clause.non_compliant_items!.length}):</span>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-card)] border border-rose-500/20 space-y-1.5 shadow-2xs">
                {clause.non_compliant_items!.map((item, iIdx) => (
                  <div
                    key={iIdx}
                    className="flex items-center gap-2 font-mono text-[11.5px] text-rose-600 dark:text-rose-300 hover:text-rose-700 dark:hover:text-rose-200 transition-colors"
                  >
                    <FileCode size={13} className="text-rose-500 shrink-0" />
                    <span className="truncate">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Remediation Guidance */}
          {clause.remediation && (
            <div className="rounded-xl border border-indigo-500/30 bg-[var(--bg-card)] overflow-hidden shadow-xs">
              <div className="px-3.5 py-2 bg-indigo-500/10 border-b border-indigo-500/20 flex items-center gap-2">
                <div className="size-5 rounded-md bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <ShieldCheck size={13} strokeWidth={2.5} />
                </div>
                <span className="font-mono font-bold text-xs text-indigo-700 dark:text-indigo-300 tracking-wide uppercase">
                  Actionable Regulatory Remediation Guidance
                </span>
              </div>
              <div className="p-3.5 bg-[var(--bg-card)]">
                <p className="text-xs text-[var(--text-primary)] font-normal leading-relaxed m-0 whitespace-pre-wrap font-sans">
                  {clause.remediation}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
