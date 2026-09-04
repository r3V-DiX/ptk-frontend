'use client';

import React, { useState } from 'react';
import { ShieldCheck, ShieldWarning, MagnifyingGlass, CheckCircle, XCircle } from '@phosphor-icons/react';
import type { FirmwareBinaryMitigation } from '../types';

interface FirmwareMitigationsTableProps {
  mitigations: FirmwareBinaryMitigation[];
  loading?: boolean;
}

export function FirmwareMitigationsTable({ mitigations, loading }: FirmwareMitigationsTableProps) {
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');

  const filtered = mitigations.filter((m) => {
    const q = search.toLowerCase();
    const matchesSearch = m.binary_name.toLowerCase().includes(q) || m.file_path.toLowerCase().includes(q);
    const matchesRisk = riskFilter === 'ALL' || m.risk_level.toUpperCase() === riskFilter;
    return matchesSearch && matchesRisk;
  });

  return (
    <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] overflow-hidden">
      {/* Controls Header */}
      <div className="p-4 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-emerald-400" weight="duotone" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">ELF Binary Exploit Mitigations (checksec)</h3>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Compiler hardening checks across embedded daemons and executables
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg bg-[var(--surface-base)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none"
          >
            <option value="ALL">All Risk Levels</option>
            <option value="CRITICAL">Critical Risk</option>
            <option value="HIGH">High Risk</option>
            <option value="MEDIUM">Medium Risk</option>
            <option value="LOW">Low Risk</option>
          </select>

          <div className="relative w-48">
            <MagnifyingGlass size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
            <input
              type="text"
              placeholder="Search binary..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg bg-[var(--surface-base)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-base)]/50 text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
              <th className="py-3 px-4">Binary & Path</th>
              <th className="py-3 px-4">Arch</th>
              <th className="py-3 px-4">Stack Canary</th>
              <th className="py-3 px-4">NX (DEP)</th>
              <th className="py-3 px-4">PIE (ASLR)</th>
              <th className="py-3 px-4">RELRO</th>
              <th className="py-3 px-4 text-right">Risk Level</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[var(--text-tertiary)]">
                  Auditing compiled ELF binaries...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[var(--text-tertiary)]">
                  No compiled ELF binaries matched the filter.
                </td>
              </tr>
            ) : (
              filtered.map((m) => (
                <tr key={m.id} className="hover:bg-[var(--surface-hover)] transition-colors">
                  <td className="py-2.5 px-4 font-mono">
                    <div className="font-semibold text-[var(--text-primary)]">{m.binary_name}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] truncate max-w-xs">{m.file_path}</div>
                  </td>

                  <td className="py-2.5 px-4 text-[var(--text-secondary)] font-mono text-[11px]">
                    {m.architecture || '32-bit'}
                  </td>

                  <td className="py-2.5 px-4">
                    {m.canary ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                        <CheckCircle size={14} weight="fill" />
                        <span>Canary</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-400 font-medium">
                        <XCircle size={14} weight="fill" />
                        <span>No Canary</span>
                      </span>
                    )}
                  </td>

                  <td className="py-2.5 px-4">
                    {m.nx ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                        <CheckCircle size={14} weight="fill" />
                        <span>NX</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-400 font-medium">
                        <XCircle size={14} weight="fill" />
                        <span>Exec Stack</span>
                      </span>
                    )}
                  </td>

                  <td className="py-2.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                        m.pie.includes('PIE Enabled')
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}
                    >
                      {m.pie}
                    </span>
                  </td>

                  <td className="py-2.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                        m.relro === 'Full'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : m.relro === 'Partial'
                          ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {m.relro} RELRO
                    </span>
                  </td>

                  <td className="py-2.5 px-4 text-right">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        m.risk_level === 'critical'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          : m.risk_level === 'high'
                          ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                          : m.risk_level === 'medium'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      }`}
                    >
                      {m.risk_level}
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
