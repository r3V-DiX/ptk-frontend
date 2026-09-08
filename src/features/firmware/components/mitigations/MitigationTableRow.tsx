'use client';

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  Code2,
  ArrowRight,
  Shield,
  ShieldCheck,
  Terminal,
  Copy,
  Check,
  Cpu,
  Layers,
} from 'lucide-react';
import type { FirmwareBinaryMitigation } from '../../types';
import {
  getSafetyScoreBadge,
  getChecksecDetails,
  getHardeningSummary,
} from './mitigationUtils';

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
  const [copied, setCopied] = useState(false);

  const dangerList = m.dangerous_functions || [];
  const unsafeCount = m.unsafe_calls_count || dangerList.reduce((acc, f) => acc + f.count, 0);
  const score = m.memory_safety_score || 0;
  const badgeInfo = getSafetyScoreBadge(score);
  const checksecItems = getChecksecDetails(m);
  const hardening = getHardeningSummary(m);

  const isSharedLib = m.binary_name.endsWith('.so') || m.file_path.includes('.so');
  const binaryType = isSharedLib ? 'Shared Object (.so)' : 'ELF Executable';

  const recommendedFlags = `-fstack-protector-strong -D_FORTIFY_SOURCE=2 -Wl,-z,relro,-z,now ${
    isSharedLib ? '-shared -fPIC' : '-fPIE -pie'
  }`;

  const handleCopyFlags = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(recommendedFlags);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <>
      <tr
        onClick={() => onToggleExpand(m.id)}
        className={`hover:bg-[var(--bg-elevated)]/40 transition-colors cursor-pointer select-none ${
          isExpanded ? 'bg-[var(--bg-elevated)]/60' : ''
        }`}
      >
        <td className="py-3.5 px-5 font-mono">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="size-6 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors shrink-0"
              aria-label={isExpanded ? 'Collapse binary details' : 'Expand binary details'}
            >
              {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
            <div className="min-w-0">
              <div className="font-bold text-[var(--text-primary)] text-xs flex items-center gap-2 flex-wrap">
                <span className="truncate">{m.binary_name}</span>
                <span className="text-[10px] font-mono font-medium px-1.5 py-0.2 rounded bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                  {isSharedLib ? 'LIB' : 'BIN'}
                </span>
                {unsafeCount > 0 && (
                  <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-mono bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-semibold">
                    {unsafeCount} unsafe call{unsafeCount > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] truncate max-w-sm mt-0.5" title={m.file_path}>
                {m.file_path}
              </div>
            </div>
          </div>
        </td>

        <td className="py-3.5 px-5 text-[var(--text-secondary)] font-mono text-[11px] whitespace-nowrap">
          <div className="flex items-center gap-1.5">
            <Cpu size={13} className="text-[var(--text-muted)] shrink-0" />
            <span>{m.architecture || '32-bit ELF'}</span>
          </div>
        </td>

        <td className="py-3.5 px-5">
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
            {/* Canary */}
            {m.canary ? (
              <span
                className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-semibold"
                title="Stack Canaries Enabled (-fstack-protector-strong)"
              >
                CANARY
              </span>
            ) : (
              <span
                className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-semibold"
                title="No Stack Protection (-fno-stack-protector)"
              >
                NO CANARY
              </span>
            )}

            {/* NX */}
            {m.nx ? (
              <span
                className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-semibold"
                title="Non-Executable Stack (NX/DEP Enabled)"
              >
                NX
              </span>
            ) : (
              <span
                className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-semibold"
                title="Executable Stack (DEP Disabled - Stack is RWX)"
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
                title="No ASLR / Fixed Text Address"
              >
                NO PIE
              </span>
            )}

            {/* RELRO */}
            <span
              className={`px-1.5 py-0.5 rounded border font-semibold ${
                m.relro && m.relro.toLowerCase().startsWith('full')
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                  : m.relro && m.relro.toLowerCase().startsWith('partial')
                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                  : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
              }`}
              title={`RELRO: ${m.relro || 'No'}`}
            >
              {m.relro && m.relro.toLowerCase().startsWith('full')
                ? 'FULL RELRO'
                : m.relro && m.relro.toLowerCase().startsWith('partial')
                ? 'PARTIAL'
                : 'NO RELRO'}
            </span>
          </div>
        </td>

        <td className="py-3.5 px-5">
          {dangerList.length > 0 ? (
            <div className="space-y-1.5">
              <div className="flex flex-wrap gap-1">
                {dangerList.slice(0, 3).map((df, idx) => (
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
                {dangerList.length > 3 && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)]">
                    +{dangerList.length - 3} more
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
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-mono">
              <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
              <span>Clean C Symbols</span>
            </div>
          )}
        </td>

        <td className="py-3.5 px-5 text-right whitespace-nowrap">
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
          <td colSpan={5} className="p-4 sm:p-6 border-b border-[var(--border-subtle)]">
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-sm space-y-6">
              
              {/* Header: Binary & Status Overview */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <div className="size-8 rounded-xl bg-indigo-500/15 text-indigo-500 dark:text-indigo-400 flex items-center justify-center shrink-0">
                      <Code2 size={18} strokeWidth={2.2} />
                    </div>
                    <h4 className="text-base font-bold text-[var(--text-primary)] font-mono m-0">
                      {m.binary_name}
                    </h4>
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                      {binaryType}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                      {m.architecture || 'ELF'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] font-mono m-0 pl-10.5">
                    Location: <span className="text-[var(--text-secondary)]">{m.file_path}</span>
                  </p>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  {/* Hardening Status Badge */}
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-[var(--text-muted)]">Compiler Defense:</span>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${hardening.badge}`}>
                      {hardening.label}
                    </span>
                  </div>

                  {/* Memory Safety Badge */}
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-[var(--text-muted)]">Memory Safety:</span>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${badgeInfo.bg}`}>
                      {badgeInfo.label} ({score}/100)
                    </span>
                  </div>
                </div>
              </div>

              {/* Section 1: Checksec Exploit Mitigations 6-Point Matrix */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h5 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider font-mono m-0 flex items-center gap-2">
                    <Shield size={14} className="text-indigo-500" />
                    Exploit Mitigations &amp; Checksec Audit
                  </h5>
                  <span className="text-[11px] font-mono text-[var(--text-muted)]">
                    {hardening.description}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {checksecItems.map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3.5 space-y-2.5 flex flex-col justify-between transition-colors ${
                        item.statusType === 'success'
                          ? 'bg-emerald-500/5 border-emerald-500/20 hover:border-emerald-500/30'
                          : item.statusType === 'danger'
                          ? 'bg-rose-500/5 border-rose-500/20 hover:border-rose-500/30'
                          : 'bg-amber-500/5 border-amber-500/20 hover:border-amber-500/30'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[var(--text-primary)] font-mono">
                            {item.name}
                          </span>
                          {item.isPassed ? (
                            <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                          ) : (
                            <XCircle size={16} className="text-rose-500 shrink-0" />
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                              item.statusType === 'success'
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                                : item.statusType === 'danger'
                                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
                                : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                            }`}
                          >
                            {item.statusText}
                          </span>
                          <span className="text-[10px] font-mono text-[var(--text-muted)] bg-[var(--bg-card)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)]">
                            {item.flag}
                          </span>
                        </div>

                        <p className="text-[11px] text-[var(--text-secondary)] m-0 leading-relaxed pt-1">
                          {item.summary}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-[var(--border-subtle)] text-[10px] font-mono leading-normal text-[var(--text-muted)]">
                        <strong className="text-[var(--text-secondary)]">Threat Impact:</strong> {item.impact}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 2: Dangerous C Functions or Verified Clean Baseline */}
              <div className="space-y-3">
                <h5 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider font-mono m-0 flex items-center gap-2">
                  <Layers size={14} className="text-indigo-500" />
                  Decompiled Symbol Analysis &amp; Memory Safety
                </h5>

                {dangerList.length === 0 ? (
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="size-9 rounded-xl bg-emerald-500/20 text-emerald-500 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                        <ShieldCheck size={20} strokeWidth={2.2} />
                      </div>
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-[var(--text-primary)] font-mono flex items-center gap-2">
                          <span>Zero Unsafe C Standard Library Calls Detected</span>
                          <span className="px-2 py-0.2 rounded-full text-[10px] bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                            Clean Symbol Table
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)] m-0 leading-relaxed">
                          Static symbol table inspection found no high-risk standard C sink calls (<code className="text-rose-500 font-mono">strcpy</code>, <code className="text-rose-500 font-mono">gets</code>, <code className="text-rose-500 font-mono">sprintf</code>, <code className="text-rose-500 font-mono">system</code>, <code className="text-rose-500 font-mono">popen</code>). Memory exploitation resistance in this binary depends on input bounds checking and compiler hardening flags.
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2 font-mono text-[11px] text-emerald-600 dark:text-emerald-400 bg-[var(--bg-card)] px-3 py-1.5 rounded-lg border border-emerald-500/20">
                      <CheckCircle2 size={14} />
                      <span>Verified Clean Baseline</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {dangerList.map((df, dIdx) => (
                        <div
                          key={dIdx}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5 text-xs space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 font-mono font-bold text-[var(--text-primary)]">
                              <span className="text-rose-500 text-sm">{df.name}()</span>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                                {df.cwe}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] font-bold text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded">
                              {df.count} invocation{df.count > 1 ? 's' : ''}
                            </span>
                          </div>

                          <p className="text-[11px] text-[var(--text-secondary)] m-0 leading-relaxed">
                            {df.description}
                          </p>

                          {df.offsets && df.offsets.length > 0 && (
                            <div className="text-[10px] font-mono text-[var(--text-muted)] bg-[var(--bg-card)] p-2 rounded-lg border border-[var(--border-subtle)] truncate">
                              <strong className="text-[var(--text-secondary)]">Call Sinks / Offsets:</strong> {df.offsets.join(', ')}
                            </div>
                          )}

                          {df.safe_alternative && (
                            <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 p-2 rounded-lg border border-emerald-500/15">
                              <ArrowRight size={13} className="shrink-0 text-emerald-500" />
                              <span>
                                <strong>Recommended Safe Replacement:</strong>{' '}
                                <code className="bg-emerald-500/10 px-1.5 py-0.5 rounded font-bold">
                                  {df.safe_alternative}
                                </code>
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Section 3: Remediation & Compiler Hardening Command */}
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/30 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Terminal size={15} className="text-indigo-500" />
                    <span className="text-xs font-bold text-[var(--text-primary)] font-mono">
                      Recommended Compiler &amp; Linker Hardening Flags
                    </span>
                  </div>
                  <button
                    onClick={handleCopyFlags}
                    type="button"
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono font-medium rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-indigo-500 hover:text-indigo-400 text-[var(--text-secondary)] transition-colors self-start sm:self-auto cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check size={13} className="text-emerald-500" />
                        <span className="text-emerald-500 font-bold">Copied to Clipboard</span>
                      </>
                    ) : (
                      <>
                        <Copy size={13} />
                        <span>Copy Hardening Flags</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="bg-[var(--bg-card)] p-3 rounded-lg border border-[var(--border-subtle)] font-mono text-xs text-[var(--text-primary)] overflow-x-auto flex items-center justify-between gap-3">
                  <code>{recommendedFlags}</code>
                </div>

                <p className="text-[11px] text-[var(--text-muted)] font-mono m-0">
                  Compiling with <code className="text-[var(--text-secondary)]">-fstack-protector-strong</code>, <code className="text-[var(--text-secondary)]">-D_FORTIFY_SOURCE=2</code>, and Full RELRO (<code className="text-[var(--text-secondary)]">-Wl,-z,relro,-z,now</code>) adds &lt;1% execution overhead while neutralizing modern control-flow hijacking techniques.
                </p>
              </div>

            </div>
          </td>
        </tr>
      )}
    </>
  );
}
