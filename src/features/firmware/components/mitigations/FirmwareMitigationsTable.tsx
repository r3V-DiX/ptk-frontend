'use client';

import React, { useState, useMemo } from 'react';
import { ShieldCheck, Search } from 'lucide-react';
import type { FirmwareBinaryMitigation } from '../../types';
import { computeMitigationStats } from './mitigationUtils';
import { MitigationsKpiStats } from './MitigationsKpiStats';
import { MitigationTableRow } from './MitigationTableRow';

export interface FirmwareMitigationsTableProps {
  mitigations: FirmwareBinaryMitigation[];
  loading?: boolean;
}

export function FirmwareMitigationsTable({ mitigations, loading }: FirmwareMitigationsTableProps) {
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const stats = useMemo(() => computeMitigationStats(mitigations), [mitigations]);

  const filtered = useMemo(() => {
    return mitigations.filter((m) => {
      const q = search.toLowerCase();
      const matchesSearch =
        m.binary_name.toLowerCase().includes(q) ||
        m.file_path.toLowerCase().includes(q) ||
        (m.architecture || '').toLowerCase().includes(q) ||
        (m.dangerous_functions || []).some(
          (df) => df.name.toLowerCase().includes(q) || df.cwe.toLowerCase().includes(q)
        );

      if (riskFilter === 'ALL') return matchesSearch;
      if (riskFilter === 'UNSAFE_FUNCS') {
        const unsafeCount =
          m.unsafe_calls_count || (m.dangerous_functions ? m.dangerous_functions.length : 0);
        return matchesSearch && unsafeCount > 0;
      }
      return matchesSearch && m.risk_level.toUpperCase() === riskFilter;
    });
  }, [mitigations, search, riskFilter]);

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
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
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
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
      <MitigationsKpiStats stats={stats} />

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
              filtered.map((m) => (
                <MitigationTableRow
                  key={m.id}
                  mitigation={m}
                  isExpanded={expandedId === m.id}
                  onToggleExpand={toggleExpand}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default FirmwareMitigationsTable;
