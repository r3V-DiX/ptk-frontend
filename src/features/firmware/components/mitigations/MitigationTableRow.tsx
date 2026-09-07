'use client';

import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Code2,
  ArrowRight,
} from 'lucide-react';
import type { FirmwareBinaryMitigation } from '../../types';
import { getSafetyScoreBadge } from './mitigationUtils';

interface MitigationTableRowProps {
  mitigation: FirmwareBinaryMitigation;
  isExpanded: boolean;
  onToggleExpand: (id: string) => void;
}

export function MitigationTableRow({
  mitigation: m,
  isExpanded,
  onToggleExpand,
}: MitigationTableRowProps) {
  const dangerList = m.dangerous_functions || [];
  const unsafeCount = m.unsafe_calls_count || dangerList.reduce((acc, f) => acc + f.count, 0);
  const score = m.memory_safety_score || 0;
  const badgeInfo = getSafetyScoreBadge(score);

  return (
    <>
      <tr
        onClick={() => onToggleExpand(m.id)}
        className={`hover:bg-[var(--bg-elevated)]/40 transition-colors cursor-pointer ${
          isExpanded ? 'bg-[var(--bg-elevated)]/60' : ''
        }`}
      >
        <td className="py-3.5 px-5 font-mono">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="size-5 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
            >
              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            <div>
              <div className="font-bold text-[var(--text-primary)] text-xs flex items-center gap-1.5">
                {m.binary_name}
                {unsafeCount > 0 && (
                  <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-mono bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                    {unsafeCount} unsafe call{unsafeCount > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] truncate max-w-xs">{m.file_path}</div>
            </div>
          </div>
        </td>

        <td className="py-3.5 px-5 text-[var(--text-secondary)] font-mono text-[11px]">
          {m.architecture || '32-bit'}
        </td>

        <td className="py-3.5 px-5">
          <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
            {/* Canary */}
            {m.canary ? (
              <span
                className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-semibold"
                title="Stack Canaries Enabled"
              >
                CANARY
              </span>
            ) : (
              <span
                className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-semibold"
                title="No Stack Protection"
              >
                NO CANARY
              </span>
            )}

            {/* NX */}
            {m.nx ? (
              <span
                className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-semibold"
                title="Non-Executable Stack Enabled"
              >
                NX
              </span>
            ) : (
              <span
                className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-semibold"
                title="Executable Stack (DEP Disabled)"
              >
                NO NX
              </span>
            )}

            {/* PIE */}
            {m.pie && m.pie !== 'No' && m.pie !== 'No PIE' ? (
              <span
                className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 font-semibold"
                title={m.pie}
              >
                PIE
              </span>
            ) : (
              <span
                className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-semibold"
                title="No ASLR / Fixed Text"
              >
                NO PIE
              </span>
            )}

            {/* RELRO */}
            <span
              className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]"
              title={`RELRO: ${m.relro}`}
            >
              {m.relro || 'No RELRO'}
            </span>
          </div>
        </td>

        <td className="py-3.5 px-5">
          {dangerList.length > 0 ? (
            <div className="space-y-1.5">
              <div className="flex flex-wrap gap-1">
                {dangerList.slice(0, 4).map((df, idx) => (
                  <span
                    key={idx}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border ${
                      df.severity === 'critical'
                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
                        : df.severity === 'high'
                        ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30'
                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                    }`}
                    title={`${df.name}() - ${df.cwe}: ${df.description}`}
                  >
                    {df.name} ({df.count})
                  </span>
                ))}
                {dangerList.length > 4 && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)]">
                    +{dangerList.length - 4} more
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-[10px] font-mono text-[var(--text-muted)]">
                <span>Risk Index: {score}/100</span>
                <div className="w-16 h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                  <div
                    className={`h-full ${badgeInfo.bar}`}
                    style={{ width: `${Math.min(100, Math.max(5, score))}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <span className="text-[11px] text-[var(--text-muted)] font-mono flex items-center gap-1">
              <CheckCircle2 size={12} className="text-emerald-500" />
              No unsafe calls detected
            </span>
          )}
        </td>

        <td className="py-3.5 px-5 text-right">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border shadow-2xs ${
              m.risk_level === 'critical'
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
                : m.risk_level === 'high'
                ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30'
                : m.risk_level === 'medium'
                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                m.risk_level === 'critical'
                  ? 'bg-rose-500 shadow-sm shadow-rose-500/50'
                  : m.risk_level === 'high'
                  ? 'bg-orange-500'
                  : m.risk_level === 'medium'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
            />
            <span className="uppercase">{m.risk_level}</span>
          </span>
        </td>
      </tr>

      {/* Expandable Detail Panel */}
      {isExpanded && (
        <tr className="bg-[var(--bg-elevated)]/20">
          <td colSpan={5} className="p-4 sm:p-5 border-b border-[var(--border-subtle)]">
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2">
                  <Code2 size={16} className="text-indigo-500" />
                  <span className="text-xs font-bold text-[var(--text-primary)] font-mono">
                    Binary Decompilation &amp; Symbol Table Analysis for {m.binary_name}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="text-[var(--text-muted)]">Memory Safety Risk:</span>
                  <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${badgeInfo.bg}`}>
                    {badgeInfo.label} ({score}/100)
                  </span>
                </div>
              </div>

              {dangerList.length === 0 ? (
                <div className="text-xs font-mono text-[var(--text-muted)] py-3 text-center">
                  No dangerous standard C library calls were identified in this binary.
                </div>
              ) : (
                <div className="space-y-3">
                  <h4 className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider font-mono m-0">
                    Detected Dangerous C Standard Library Calls ({dangerList.length})
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {dangerList.map((df, dIdx) => (
                      <div
                        key={dIdx}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3 text-xs space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 font-mono font-bold text-[var(--text-primary)]">
                            <span className="text-rose-500">{df.name}()</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                              {df.cwe}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">
                            {df.count} invocation{df.count > 1 ? 's' : ''}
                          </span>
                        </div>

                        <p className="text-[11px] text-[var(--text-secondary)] m-0">
                          {df.description}
                        </p>

                        {df.offsets && df.offsets.length > 0 && (
                          <div className="text-[10px] font-mono text-[var(--text-muted)] bg-[var(--bg-card)] p-1.5 rounded border border-[var(--border-subtle)] truncate">
                            Offsets / Symbols: {df.offsets.join(', ')}
                          </div>
                        )}

                        {df.safe_alternative && (
                          <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 p-1.5 rounded border border-emerald-500/15">
                            <ArrowRight size={12} className="shrink-0" />
                            <span>
                              <strong>Safe Alternative:</strong> {df.safe_alternative}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Additional Binary Hardening Metadata */}
              <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap gap-4 text-[11px] font-mono text-[var(--text-muted)]">
                <span>
                  <strong>RPATH / RUNPATH:</strong>{' '}
                  {m.rpath ? (
                    <span className="text-amber-500">Configured (Inspect for relative paths)</span>
                  ) : (
                    'None'
                  )}
                </span>
                <span>
                  <strong>Fortify Source:</strong>{' '}
                  {m.fortify ? (
                    <span className="text-emerald-500">__*_chk wrappers present</span>
                  ) : (
                    <span className="text-rose-500">Unfortified (_FORTIFY_SOURCE disabled)</span>
                  )}
                </span>
                <span>
                  <strong>Architecture:</strong> {m.architecture || 'ELF'}
                </span>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
