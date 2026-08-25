'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-findings.tsx
// Authoritative Pentoolkit V2 Bulk Scan Findings Table

import React, { useState, useMemo } from 'react';
import {
  ShieldAlert,
  Search,
  RefreshCw,
  X,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import FindingSeverityBadge from '@/components/findings/FindingSeverityBadge';
import { Finding, extractCVE } from '@/features/findings/services/findings.service';

interface BulkScanFindingsProps {
  findings: Finding[];
  filteredFindings: Finding[];
  severityFilter: string;
  targetFilter: string;
  targets: string[];
  isActive: boolean;
  findLoading: boolean;
  onSeverityFilter: (sev: string) => void;
  onTargetFilter: (t: string) => void;
  onClearFilters: () => void;
  onRefresh: () => void;
  onSelectFinding: (f: Finding) => void;
}

export function BulkScanFindings({
  findings,
  filteredFindings,
  severityFilter,
  targetFilter,
  targets,
  isActive,
  findLoading,
  onSeverityFilter,
  onTargetFilter,
  onClearFilters,
  onRefresh,
  onSelectFinding,
}: BulkScanFindingsProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const displayFindings = useMemo(() => {
    if (!searchQuery.trim()) return filteredFindings;
    const q = searchQuery.toLowerCase();
    return filteredFindings.filter((f) => {
      const titleMatch = f.title?.toLowerCase().includes(q);
      const targetMatch = (f as any).target?.toLowerCase().includes(q);
      const toolMatch = f.tool?.toLowerCase().includes(q);
      const cve = extractCVE(f.evidence);
      const cveMatch = cve ? cve.toLowerCase().includes(q) : false;
      return titleMatch || targetMatch || toolMatch || cveMatch;
    });
  }, [filteredFindings, searchQuery]);

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
      {/* Header & Controls bar */}
      <div className="p-5 sm:p-6 border-b border-[var(--border-default)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="size-10 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 text-white shadow-md shadow-violet-500/25 flex items-center justify-center shrink-0">
            <ShieldAlert size={20} strokeWidth={2.2} />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0 flex items-center gap-2.5">
              <span>Consolidated Security Findings</span>
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                {displayFindings.length}
              </span>
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5 m-0">
              AI-merged, deduplicated security findings across all target runners
            </p>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Search query */}
          <div className="relative w-full sm:w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search findings, CVEs..."
              className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors shadow-2xs font-sans"
            />
          </div>

          {/* Target Filter dropdown */}
          {targets.length > 1 && (
            <select
              value={targetFilter}
              onChange={(e) => onTargetFilter(e.target.value)}
              className="px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] focus:outline-none focus:border-indigo-500 transition-colors shadow-2xs cursor-pointer font-sans"
            >
              <option value="all">All Targets ({targets.length})</option>
              {targets.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          )}

          {/* Clear Filters indicator */}
          {(severityFilter !== 'all' || targetFilter !== 'all' || searchQuery.trim()) && (
            <button
              type="button"
              onClick={() => {
                onClearFilters();
                setSearchQuery('');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-bold rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-all shadow-2xs cursor-pointer"
            >
              <X size={14} />
              <span>Clear</span>
            </button>
          )}

          {/* Refresh Button */}
          <button
            type="button"
            onClick={onRefresh}
            disabled={findLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer disabled:opacity-50"
            title="Refresh findings"
          >
            <RefreshCw size={14} className={findLoading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Findings Content */}
      {findLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-[var(--text-muted)]">
          <div className="size-8 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin" />
          <span className="text-xs sm:text-sm font-medium">Loading and deduplicating findings...</span>
        </div>
      ) : displayFindings.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
          <div className="size-14 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-muted)] mb-3 shadow-2xs">
            {isActive ? <RefreshCw size={22} className="animate-spin text-amber-400" /> : <CheckCircle2 size={22} className="text-emerald-400" />}
          </div>
          <p className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
            {isActive ? 'Execution in progress' : 'No findings detected'}
          </p>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 max-w-sm m-0">
            {isActive
              ? 'Findings will populate dynamically as child scanner tasks finish merging.'
              : 'No vulnerability records match your selected target and severity filters.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                <th className="px-6 py-3.5 text-left font-semibold uppercase tracking-wider text-xs w-32">Severity</th>
                <th className="px-6 py-3.5 text-left font-semibold uppercase tracking-wider text-xs">Vulnerability Title</th>
                <th className="px-6 py-3.5 text-left font-semibold uppercase tracking-wider text-xs hidden md:table-cell">Target Host</th>
                <th className="px-6 py-3.5 text-left font-semibold uppercase tracking-wider text-xs hidden sm:table-cell">Tool</th>
                <th className="px-6 py-3.5 text-left font-semibold uppercase tracking-wider text-xs hidden lg:table-cell">CVE / ID</th>
                <th className="px-6 py-3.5 text-right font-semibold uppercase tracking-wider text-xs">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {displayFindings.map((finding) => {
                const cve = extractCVE(finding.evidence);
                const target = (finding as any).target;

                return (
                  <tr
                    key={finding.id}
                    onClick={() => onSelectFinding(finding)}
                    className="hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer group"
                  >
                    {/* Severity */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <FindingSeverityBadge severity={finding.severity} size="sm" />
                    </td>

                    {/* Title */}
                    <td className="px-6 py-4 font-semibold text-[var(--text-primary)] text-xs sm:text-sm">
                      <span className="line-clamp-1 group-hover:text-indigo-400 transition-colors">
                        {finding.title}
                      </span>
                    </td>

                    {/* Target Host */}
                    <td className="px-6 py-4 hidden md:table-cell font-mono text-[var(--text-muted)] whitespace-nowrap text-xs sm:text-sm">
                      {target || '—'}
                    </td>

                    {/* Tool */}
                    <td className="px-6 py-4 hidden sm:table-cell">
                      <span className="px-2.5 py-0.5 rounded-md font-mono text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                        {finding.tool}
                      </span>
                    </td>

                    {/* CVE */}
                    <td className="px-6 py-4 hidden lg:table-cell whitespace-nowrap">
                      {cve ? (
                        <span className="px-2.5 py-0.5 rounded-md font-mono text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                          {cve}
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)] font-mono text-xs sm:text-sm">—</span>
                      )}
                    </td>

                    {/* Action */}
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        <span>Details</span>
                        <ChevronRight size={14} />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
