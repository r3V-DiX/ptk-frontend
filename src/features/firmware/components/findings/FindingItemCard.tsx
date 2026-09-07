'use client';

import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Copy,
  Check,
  Code2,
} from 'lucide-react';
import type { FirmwareFinding } from '../../types';
import { cleanFindingText, getCategoryIcon, getSeverityBadge } from './findingUtils';

interface FindingItemCardProps {
  finding: FirmwareFinding;
  isExpanded: boolean;
  copiedId: string | null;
  onToggleExpand: (id: string) => void;
  onCopyText: (text: string, key: string, e: React.MouseEvent) => void;
}

export function FindingItemCard({
  finding: f,
  isExpanded,
  copiedId,
  onToggleExpand,
  onCopyText,
}: FindingItemCardProps) {
  const isCritical = f.severity.toLowerCase() === 'critical';
  const isHigh = f.severity.toLowerCase() === 'high';
  const isMedium = f.severity.toLowerCase() === 'medium';
  const cleanedTitle = cleanFindingText(f.title);
  const cleanedDesc = cleanFindingText(f.description);

  return (
    <div
      className={`rounded-2xl border transition-all overflow-hidden shadow-xs ${
        isCritical
          ? 'border-rose-500/30 bg-rose-500/[0.02] hover:border-rose-500/50'
          : isHigh
          ? 'border-orange-500/30 bg-orange-500/[0.02] hover:border-orange-500/50'
          : isMedium
          ? 'border-amber-500/30 bg-amber-500/[0.02] hover:border-amber-500/50'
          : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:border-indigo-500/40'
      }`}
    >
      {/* Finding Header Item */}
      <div
        onClick={() => onToggleExpand(f.id)}
        className="p-4 sm:p-5 flex items-start justify-between gap-4 cursor-pointer select-none hover:bg-[var(--bg-elevated)]/40 transition-colors"
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className={`size-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border ${
              isCritical
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                : isHigh
                ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                : isMedium
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
            }`}
          >
            {getCategoryIcon(f.category, f.severity)}
          </div>

          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              {getSeverityBadge(f.severity)}

              {f.cwe && (
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                  {f.cwe}
                </span>
              )}

              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                · {f.category}
              </span>
            </div>

            <h4 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 leading-snug">
              {cleanedTitle}
            </h4>

            {f.file_path && (
              <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)] pt-0.5">
                <span className="text-[var(--text-secondary)] font-semibold">Target:</span>
                <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-indigo-400 truncate max-w-lg">
                  {f.file_path}
                  {f.line_number ? `:L${f.line_number}` : ''}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 text-[var(--text-muted)] shrink-0 pt-1">
          <div className="size-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center transition-colors">
            {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </div>
        </div>
      </div>

      {/* Expanded Details Body */}
      {isExpanded && (
        <div className="px-5 pb-5 pt-3 border-t border-[var(--border-default)] bg-[var(--bg-card)]/90 space-y-4 text-xs animate-in fade-in duration-150">
          {/* Vulnerability Analysis */}
          {cleanedDesc && (
            <div className="space-y-1">
              <span className="font-bold text-[var(--text-primary)] text-xs tracking-wide uppercase font-mono">
                Vulnerability &amp; Threat Analysis:
              </span>
              <p className="text-[var(--text-secondary)] text-xs leading-relaxed m-0 pt-0.5">
                {cleanedDesc}
              </p>
            </div>
          )}

          {/* Evidence Snippet Terminal View */}
          {f.evidence_snippet && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--text-primary)] text-xs tracking-wide uppercase font-mono flex items-center gap-1.5">
                  <Code2 size={14} className="text-indigo-400" />
                  <span>Evidence &amp; Secret Trace:</span>
                </span>

                <button
                  type="button"
                  onClick={(e) => onCopyText(f.evidence_snippet!, `ev-${f.id}`, e)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
                >
                  {copiedId === `ev-${f.id}` ? (
                    <>
                      <Check size={12} className="text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={12} />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
              </div>

              {/* Dark Terminal Window */}
              <div className="rounded-xl border border-slate-700/60 bg-[#0d1117] text-[#e6edf3] overflow-hidden shadow-md">
                <div className="px-3.5 py-2 bg-[#161b22] border-b border-slate-700/50 flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="size-2.5 rounded-full bg-rose-500/80" />
                      <span className="size-2.5 rounded-full bg-amber-500/80" />
                      <span className="size-2.5 rounded-full bg-emerald-500/80" />
                    </div>
                    <span className="text-slate-300 font-semibold truncate max-w-sm">
                      {f.file_path || 'extracted_rootfs_trace'}
                    </span>
                  </div>

                  {f.line_number && (
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-indigo-300 text-[10px] font-mono shrink-0">
                      Line {f.line_number}
                    </span>
                  )}
                </div>

                <pre className="p-4 font-mono text-xs leading-relaxed overflow-x-auto text-[#79c0ff] m-0 selection:bg-indigo-500/40">
                  <code>{f.evidence_snippet}</code>
                </pre>
              </div>
            </div>
          )}

          {/* Remediation Guidance Card */}
          {f.remediation && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 overflow-hidden shadow-xs">
              <div className="px-4 py-2.5 bg-emerald-500/10 border-b border-emerald-500/20 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="size-6 rounded-md bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <ShieldCheck size={14} strokeWidth={2.5} />
                  </div>
                  <span className="font-mono font-bold text-xs text-emerald-700 dark:text-emerald-400 tracking-wide uppercase">
                    Remediation &amp; Mitigation Guidance
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(e) => onCopyText(f.remediation!, `rem-${f.id}`, e)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
                >
                  {copiedId === `rem-${f.id}` ? (
                    <>
                      <Check size={12} className="text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={12} />
                      <span>Copy Guidance</span>
                    </>
                  )}
                </button>
              </div>

              <div className="p-4 bg-[var(--bg-card)]">
                <p className="text-xs sm:text-[13px] text-[var(--text-primary)] font-normal leading-relaxed m-0 whitespace-pre-wrap">
                  {f.remediation}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
