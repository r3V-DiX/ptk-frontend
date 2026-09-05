'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Search,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Code2,
  Flame,
  ArrowRight,
  Shield,
  Layers,
} from 'lucide-react';
import type { FirmwareBinaryMitigation, DangerousFunctionInfo } from '../types';

interface FirmwareMitigationsTableProps {
  mitigations: FirmwareBinaryMitigation[];
  loading?: boolean;
}

export function FirmwareMitigationsTable({ mitigations, loading }: FirmwareMitigationsTableProps) {
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const stats = React.useMemo(() => {
    const total = mitigations.length;
    if (total === 0) {
      return {
        total: 0,
        canaryPass: 0,
        nxPass: 0,
        piePass: 0,
        fullHardened: 0,
        totalUnsafeCalls: 0,
        binariesWithUnsafeCalls: 0,
        avgSafetyScore: 0,
      };
    }
    const canaryPass = mitigations.filter((m) => m.canary).length;
    const nxPass = mitigations.filter((m) => m.nx).length;
    const piePass = mitigations.filter((m) => m.pie && m.pie !== 'No' && m.pie !== 'No PIE').length;
    const fullHardened = mitigations.filter((m) => m.canary && m.nx && (m.pie === 'PIE Enabled' || m.pie === 'DSO / Shared Object')).length;
    
    let totalUnsafeCalls = 0;
    let binariesWithUnsafeCalls = 0;
    let sumSafetyScore = 0;

    mitigations.forEach((m) => {
      const calls = m.unsafe_calls_count || (m.dangerous_functions ? m.dangerous_functions.reduce((acc, f) => acc + f.count, 0) : 0);
      totalUnsafeCalls += calls;
      if (calls > 0) binariesWithUnsafeCalls += 1;
      sumSafetyScore += (m.memory_safety_score || 0);
    });

    const avgSafetyScore = Math.round(sumSafetyScore / Math.max(1, total));

    return {
      total,
      canaryPass,
      nxPass,
      piePass,
      fullHardened,
      totalUnsafeCalls,
      binariesWithUnsafeCalls,
      avgSafetyScore,
    };
  }, [mitigations]);

  const filtered = mitigations.filter((m) => {
    const q = search.toLowerCase();
    const matchesSearch =
      m.binary_name.toLowerCase().includes(q) ||
      m.file_path.toLowerCase().includes(q) ||
      (m.architecture || '').toLowerCase().includes(q) ||
      (m.dangerous_functions || []).some((df) => df.name.toLowerCase().includes(q) || df.cwe.toLowerCase().includes(q));

    if (riskFilter === 'ALL') return matchesSearch;
    if (riskFilter === 'UNSAFE_FUNCS') {
      const unsafeCount = m.unsafe_calls_count || (m.dangerous_functions ? m.dangerous_functions.length : 0);
      return matchesSearch && unsafeCount > 0;
    }
    return matchesSearch && m.risk_level.toUpperCase() === riskFilter;
  });

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const getSafetyScoreBadge = (score: number = 0) => {
    if (score >= 75) {
      return {
        label: 'Critical Hazard',
        bg: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
        bar: 'bg-rose-500',
      };
    }
    if (score >= 50) {
      return {
        label: 'High Risk',
        bg: 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30',
        bar: 'bg-orange-500',
      };
    }
    if (score >= 25) {
      return {
        label: 'Moderate Risk',
        bg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
        bar: 'bg-amber-500',
      };
    }
    return {
      label: 'Safe Baseline',
      bg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      bar: 'bg-emerald-500',
    };
  };

  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden space-y-0">
      {/* Controls Header */}
      <div className="p-5 border-b border-[var(--border-default)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-xl bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck size={18} strokeWidth={2.2} />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
              Binary Mitigations &amp; Dangerous C Function Decompilation
            </h3>
          </div>
          <p className="text-xs text-[var(--text-muted)] font-mono mt-1 m-0">
            Checksec exploit hardening, memory safety index, and symbol disassembly across extracted rootfs
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="px-3 py-2 text-xs font-mono font-semibold rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 transition-colors"
          >
            <option value="ALL">All Binaries ({mitigations.length})</option>
            <option value="UNSAFE_FUNCS">Dangerous C Calls ({stats.binariesWithUnsafeCalls})</option>
            <option value="CRITICAL">Critical Risk</option>
            <option value="HIGH">High Risk</option>
            <option value="MEDIUM">Medium Risk</option>
            <option value="LOW">Low Risk</option>
          </select>

          <div className="relative w-52">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search binary, symbol, CWE..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Summary Stat Strip */}
      {mitigations.length > 0 && (
        <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="text-[var(--text-muted)]">Stack Canaries:</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {stats.canaryPass}/{stats.total} ({stats.total ? Math.round((stats.canaryPass / stats.total) * 100) : 0}%)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[var(--text-muted)]">NX / DEP:</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {stats.nxPass}/{stats.total} ({stats.total ? Math.round((stats.nxPass / stats.total) * 100) : 0}%)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[var(--text-muted)]">PIE (ASLR):</span>
            <span className="font-bold text-indigo-600 dark:text-indigo-400">
              {stats.piePass}/{stats.total} ({stats.total ? Math.round((stats.piePass / stats.total) * 100) : 0}%)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[var(--text-muted)]">Dangerous Calls:</span>
            <span className="font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
              <Flame size={13} className="text-rose-500" />
              {stats.totalUnsafeCalls} calls in {stats.binariesWithUnsafeCalls} binaries
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[var(--text-muted)]">Fully Hardened:</span>
            <span className="font-bold text-indigo-600 dark:text-indigo-400">
              {stats.fullHardened}/{stats.total}
            </span>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs min-w-[760px]">
          <thead>
            <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/50 text-[11px] font-mono font-bold text-[var(--text-muted)] uppercase tracking-wider">
              <th className="py-3.5 px-5">Binary &amp; Path</th>
              <th className="py-3.5 px-5">Arch</th>
              <th className="py-3.5 px-5">Compiler Hardening</th>
              <th className="py-3.5 px-5">Memory Safety &amp; Unsafe C Calls</th>
              <th className="py-3.5 px-5 text-right">Risk Level</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] font-sans">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[var(--text-muted)] font-mono">
                  Auditing compiled ELF binaries and decompiling call sites...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[var(--text-muted)] font-mono">
                  No compiled binaries matched the active filter.
                </td>
              </tr>
            ) : (
              filtered.map((m) => {
                const isExpanded = expandedId === m.id;
                const dangerList = m.dangerous_functions || [];
                const unsafeCount = m.unsafe_calls_count || dangerList.reduce((acc, f) => acc + f.count, 0);
                const score = m.memory_safety_score || 0;
                const badgeInfo = getSafetyScoreBadge(score);

                return (
                  <React.Fragment key={m.id}>
                    <tr
                      onClick={() => toggleExpand(m.id)}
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
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-semibold" title="Stack Canaries Enabled">
                              CANARY
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-semibold" title="No Stack Protection">
                              NO CANARY
                            </span>
                          )}

                          {/* NX */}
                          {m.nx ? (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-semibold" title="Non-Executable Stack Enabled">
                              NX
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-semibold" title="Executable Stack (DEP Disabled)">
                              NO NX
                            </span>
                          )}

                          {/* PIE */}
                          {m.pie && m.pie !== 'No' && m.pie !== 'No PIE' ? (
                            <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 font-semibold" title={m.pie}>
                              PIE
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-semibold" title="No ASLR / Fixed Text">
                              NO PIE
                            </span>
                          )}

                          {/* RELRO */}
                          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]" title={`RELRO: ${m.relro}`}>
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
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
