'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { ShieldCheck, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { Skeleton } from '@/lib/ui/Skeleton';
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
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(25);

  const stats = useMemo(() => computeMitigationStats(mitigations), [mitigations]);

  useEffect(() => {
    setPage(1);
  }, [search, riskFilter]);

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

      if (!matchesSearch) return false;

      if (riskFilter === 'ALL') return true;
      if (riskFilter === 'UNSAFE_FUNCS') {
        const unsafeCount =
          m.unsafe_calls_count || (m.dangerous_functions ? m.dangerous_functions.length : 0);
        return unsafeCount > 0;
      }
      if (riskFilter === 'NO_CANARY') {
        return !m.canary;
      }
      if (riskFilter === 'NO_NX') {
        return !m.nx;
      }
      if (riskFilter === 'NO_PIE') {
        return !m.pie || m.pie === 'No' || m.pie === 'No PIE';
      }
      if (riskFilter === 'FULLY_HARDENED') {
        const isPie = Boolean(m.pie && m.pie !== 'No' && m.pie !== 'No PIE');
        const isFullRelro = Boolean(m.relro && m.relro.toLowerCase().startsWith('full'));
        return Boolean(m.canary && m.nx && isPie && isFullRelro);
      }
      return m.risk_level.toUpperCase() === riskFilter;
    });
  }, [mitigations, search, riskFilter]);

  const totalPages = pageSize === -1 ? 1 : Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  const paginated = useMemo(() => {
    if (pageSize === -1) return filtered;
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const startIdx = filtered.length === 0 ? 0 : (currentPage - 1) * (pageSize === -1 ? filtered.length : pageSize) + 1;
  const endIdx = pageSize === -1 ? filtered.length : Math.min(currentPage * pageSize, filtered.length);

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

        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="px-3 py-2 text-xs font-mono font-semibold rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 transition-colors"
          >
            <option value="ALL">All Binaries ({mitigations.length})</option>
            <option value="UNSAFE_FUNCS">Dangerous C Calls ({stats.binariesWithUnsafeCalls})</option>
            <option value="NO_CANARY">Missing Stack Canary ({stats.total - stats.canaryPass})</option>
            <option value="NO_NX">Missing NX / Executable Stack ({stats.total - stats.nxPass})</option>
            <option value="NO_PIE">Missing PIE ASLR ({stats.total - stats.piePass})</option>
            <option value="FULLY_HARDENED">Fully Hardened ({stats.fullHardened})</option>
            <option value="CRITICAL">Critical Risk ({mitigations.filter((m) => m.risk_level === 'critical').length})</option>
            <option value="HIGH">High Risk ({mitigations.filter((m) => m.risk_level === 'high').length})</option>
            <option value="MEDIUM">Medium Risk ({mitigations.filter((m) => m.risk_level === 'medium').length})</option>
            <option value="LOW">Low Risk ({mitigations.filter((m) => m.risk_level === 'low').length})</option>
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
      <MitigationsKpiStats stats={stats} activeFilter={riskFilter} onSelectFilter={setRiskFilter} />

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
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} aria-hidden="true">
                  <td className="py-3.5 px-5"><Skeleton width={160} height={14} /></td>
                  <td className="py-3.5 px-5"><Skeleton width={64} height={20} radius={6} /></td>
                  <td className="py-3.5 px-5"><div className="flex gap-1.5"><Skeleton width={48} height={20} radius={6} /><Skeleton width={48} height={20} radius={6} /><Skeleton width={48} height={20} radius={6} /></div></td>
                  <td className="py-3.5 px-5"><Skeleton width={56} height={14} /></td>
                  <td className="py-3.5 px-5"><div className="flex justify-end"><Skeleton width={68} height={22} radius={999} /></div></td>
                </tr>
              ))
            ) : paginated.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[var(--text-muted)] font-mono">
                  No compiled binaries matched the active filter.
                </td>
              </tr>
            ) : (
              paginated.map((m) => (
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

      {/* Pagination Footer */}
      {!loading && filtered.length > 0 && (
        <div className="p-4 border-t border-[var(--border-default)] bg-[var(--bg-elevated)]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="text-[var(--text-primary)]">{startIdx}</strong>–
              <strong className="text-[var(--text-primary)]">{endIdx}</strong> of{' '}
              <strong className="text-[var(--text-primary)]">{filtered.length}</strong> binaries
              {filtered.length !== mitigations.length && (
                <span> (filtered from {mitigations.length} total)</span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span>Per page:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="px-2 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] text-xs font-mono focus:outline-none focus:border-indigo-500"
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={-1}>All ({filtered.length})</option>
              </select>
            </div>

            {pageSize !== -1 && totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="size-7 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="px-2 text-xs font-mono">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="size-7 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
                  aria-label="Next page"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default FirmwareMitigationsTable;
