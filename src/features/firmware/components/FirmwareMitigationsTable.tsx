'use client';

import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, Search, CheckCircle2, XCircle } from 'lucide-react';
import type { FirmwareBinaryMitigation } from '../types';

interface FirmwareMitigationsTableProps {
  mitigations: FirmwareBinaryMitigation[];
  loading?: boolean;
}

export function FirmwareMitigationsTable({ mitigations, loading }: FirmwareMitigationsTableProps) {
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');

  const stats = React.useMemo(() => {
    const total = mitigations.length;
    if (total === 0) return { total: 0, canaryPass: 0, nxPass: 0, piePass: 0, fullHardened: 0 };
    const canaryPass = mitigations.filter((m) => m.canary).length;
    const nxPass = mitigations.filter((m) => m.nx).length;
    const piePass = mitigations.filter((m) => m.pie).length;
    const fullHardened = mitigations.filter((m) => m.canary && m.nx && m.pie).length;
    return { total, canaryPass, nxPass, piePass, fullHardened };
  }, [mitigations]);

  const filtered = mitigations.filter((m) => {
    const q = search.toLowerCase();
    const matchesSearch = m.binary_name.toLowerCase().includes(q) || m.file_path.toLowerCase().includes(q);
    const matchesRisk = riskFilter === 'ALL' || m.risk_level.toUpperCase() === riskFilter;
    return matchesSearch && matchesRisk;
  });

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
              ELF Exploit Mitigations (checksec)
            </h3>
          </div>
          <p className="text-xs text-[var(--text-muted)] font-mono mt-1 m-0">
            Compiler hardening flags across extracted executables &amp; daemon binaries
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="px-3 py-2 text-xs font-mono font-semibold rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 transition-colors"
          >
            <option value="ALL">All Risk Levels</option>
            <option value="CRITICAL">Critical Risk</option>
            <option value="HIGH">High Risk</option>
            <option value="MEDIUM">Medium Risk</option>
            <option value="LOW">Low Risk</option>
          </select>

          <div className="relative w-52">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search binary..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Summary Stat Strip */}
      {mitigations.length > 0 && (
        <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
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
            <span className="text-[var(--text-muted)]">Fully Hardened:</span>
            <span className="font-bold text-indigo-600 dark:text-indigo-400">
              {stats.fullHardened}/{stats.total}
            </span>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs min-w-[680px]">
          <thead>
            <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/50 text-[11px] font-mono font-bold text-[var(--text-muted)] uppercase tracking-wider">
              <th className="py-3.5 px-5">Binary &amp; Path</th>
              <th className="py-3.5 px-5">Arch</th>
              <th className="py-3.5 px-5">Stack Canary</th>
              <th className="py-3.5 px-5">NX (DEP)</th>
              <th className="py-3.5 px-5">PIE (ASLR)</th>
              <th className="py-3.5 px-5">RELRO</th>
              <th className="py-3.5 px-5 text-right">Risk Level</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] font-sans">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-[var(--text-muted)] font-mono">
                  Auditing compiled ELF binaries...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-[var(--text-muted)] font-mono">
                  No compiled ELF binaries matched the filter.
                </td>
              </tr>
            ) : (
              filtered.map((m) => (
                <tr key={m.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                  <td className="py-3 px-5 font-mono">
                    <div className="font-bold text-[var(--text-primary)] text-xs">{m.binary_name}</div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate max-w-xs">{m.file_path}</div>
                  </td>

                  <td className="py-3 px-5 text-[var(--text-secondary)] font-mono text-[11px]">
                    {m.architecture || '32-bit'}
                  </td>

                  <td className="py-3 px-5">
                    {m.canary ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 size={12} className="text-emerald-500 dark:text-emerald-400" />
                        Enabled
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                        <XCircle size={12} className="text-rose-500 dark:text-rose-400" />
                        Disabled
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-5">
                    {m.nx ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 size={12} className="text-emerald-500 dark:text-emerald-400" />
                        Enabled
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                        <XCircle size={12} className="text-rose-500 dark:text-rose-400" />
                        Disabled
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-5">
                    {m.pie ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 size={12} className="text-emerald-500 dark:text-emerald-400" />
                        PIE Exec
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                        <XCircle size={12} className="text-amber-500 dark:text-amber-400" />
                        No PIE
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-5 font-mono text-[11px] text-[var(--text-secondary)]">
                    <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                      {m.relro || 'None'}
                    </span>
                  </td>

                  <td className="py-3 px-5 text-right">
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
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
