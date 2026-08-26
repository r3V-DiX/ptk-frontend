'use client';
// src/app/dashboard/scans/bulk/[id]/report/bulk-report-findings.tsx
// Authoritative Pentoolkit V2 Bulk Scan Report Findings & Target Summary (System Health Style)

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Globe,
  Layers,
  Shield,
  ShieldAlert,
  Search,
  ExternalLink,
  Filter,
  ArrowUpDown,
  Clock,
  Wrench,
  ChevronRight,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import FindingSeverityBadge from '@/components/findings/FindingSeverityBadge';
import { Finding, extractCVE } from '@/features/findings/services/findings.service';
import { SEVERITY_CONFIG } from './bulk-report-header';

export interface TargetSummary {
  target: string;
  scanId: string;
  status: string;
  findingsCount: number;
  bySeverity: Record<string, number>;
  duration?: number;
}

function formatDuration(s?: number | null) {
  if (!s || s <= 0) return '—';
  const m = Math.floor(s / 60);
  const sec = Math.round(s % 60);
  return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
}

function SeverityBreakdownPills({ counts }: { counts: Record<string, number> }) {
  const severities = ['critical', 'high', 'medium', 'low', 'info'] as const;
  const hasAny = severities.some((s) => (counts[s] ?? 0) > 0);
  if (!hasAny) {
    return <span className="text-xs text-[var(--text-muted)] font-mono">—</span>;
  }

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {severities.map((sev) => {
        const count = counts[sev] ?? 0;
        if (!count) return null;

        const badgeStyles = {
          critical: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
          high: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
          medium: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
          low: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
          info: 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-default)]',
        }[sev];

        return (
          <span
            key={sev}
            className={`px-2 py-0.5 rounded-md text-[11px] font-bold font-mono border ${badgeStyles}`}
          >
            {count} {sev.slice(0, 1).toUpperCase()}
          </span>
        );
      })}
    </div>
  );
}

interface BulkReportFindingsProps {
  targetSummaries: TargetSummary[];
  filteredFindings: Finding[];
  allFindings: Finding[];
  targetFilter: string;
  toolFilter: string;
  sortBy: 'severity' | 'target' | 'tool';
  allTargets: string[];
  allTools: string[];
  onTargetFilter: (t: string) => void;
  onToolFilter: (t: string) => void;
  onSortBy: (s: 'severity' | 'target' | 'tool') => void;
  onClearFilters: () => void;
  onSelectFinding: (f: Finding) => void;
}

export function BulkReportFindings({
  targetSummaries,
  filteredFindings,
  allFindings,
  targetFilter,
  toolFilter,
  sortBy,
  allTargets,
  allTools,
  onTargetFilter,
  onToolFilter,
  onSortBy,
  onClearFilters,
  onSelectFinding,
}: BulkReportFindingsProps) {
  const [searchTerm, setSearchTerm] = useState('');

  // Apply client-side search across findings title, target, or CVE
  const displayedFindings = useMemo(() => {
    if (!searchTerm.trim()) return filteredFindings;
    const term = searchTerm.toLowerCase().trim();
    return filteredFindings.filter((f) => {
      const title = (f.title || '').toLowerCase();
      const target = ((f as any).target || '').toLowerCase();
      const tool = (f.tool || '').toLowerCase();
      const cve = (extractCVE(f.evidence) || '').toLowerCase();
      const desc = (f.description || '').toLowerCase();
      return (
        title.includes(term) ||
        target.includes(term) ||
        tool.includes(term) ||
        cve.includes(term) ||
        desc.includes(term)
      );
    });
  }, [filteredFindings, searchTerm]);

  return (
    <div className="space-y-8">
      {/* 1. Target Fleet Summary Table (System Health Style) */}
      {targetSummaries.length > 0 && (
        <section aria-labelledby="target-fleet-title" className="space-y-4">
          <div className="flex items-center justify-between px-0.5">
            <h2
              id="target-fleet-title"
              className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
            >
              <span className="size-2 rounded-full bg-indigo-500" />
              Per-Target Perimeter Audit Summary
            </h2>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              {targetSummaries.length} Targets Evaluated
            </span>
          </div>

          <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
                    <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      TARGET HOSTNAME
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      STATUS
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      FINDINGS
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      SEVERITY BREAKDOWN
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      DURATION
                    </th>
                    <th className="px-6 py-3.5 text-right text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      ACTIONS
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {targetSummaries.map((ts) => {
                    const isFiltered = targetFilter === ts.target;
                    const isSuccess = ts.status === 'completed';
                    const isFailed = ts.status === 'failed';

                    return (
                      <tr
                        key={ts.target}
                        className={`transition-colors ${
                          isFiltered ? 'bg-indigo-500/10' : 'hover:bg-[var(--bg-elevated)]'
                        }`}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2.5">
                            <div className="size-7 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0">
                              <Globe size={14} />
                            </div>
                            <span className="font-mono text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                              {ts.target}
                            </span>
                          </div>
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                              isSuccess
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : isFailed
                                ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                            }`}
                          >
                            <span
                              className={`size-1.5 rounded-full ${
                                isSuccess
                                  ? 'bg-emerald-400'
                                  : isFailed
                                  ? 'bg-rose-400'
                                  : 'bg-[var(--text-muted)]'
                              }`}
                            />
                            {ts.status.charAt(0).toUpperCase() + ts.status.slice(1)}
                          </span>
                        </td>

                        <td className="px-6 py-4 font-mono font-bold">
                          <span
                            className={
                              ts.findingsCount > 0
                                ? 'text-amber-400 font-bold'
                                : 'text-[var(--text-muted)]'
                            }
                          >
                            {ts.findingsCount > 0 ? `${ts.findingsCount} Issues` : '0 Clean'}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <SeverityBreakdownPills counts={ts.bySeverity} />
                        </td>

                        <td className="px-6 py-4 text-xs font-mono text-[var(--text-muted)]">
                          <div className="flex items-center gap-1.5">
                            <Clock size={13} className="text-[var(--text-muted)] shrink-0" />
                            <span>{formatDuration(ts.duration)}</span>
                          </div>
                        </td>

                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2.5">
                            <button
                              type="button"
                              onClick={() => onTargetFilter(isFiltered ? 'all' : ts.target)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                                isFiltered
                                  ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                                  : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-default)]'
                              }`}
                            >
                              {isFiltered ? '✕ Clear' : 'Filter Findings'}
                            </button>

                            {ts.scanId && (
                              <Link
                                href={`/dashboard/scans/${ts.scanId}`}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-indigo-400 transition-all shadow-2xs no-underline"
                              >
                                <span>Scan</span>
                                <ExternalLink size={11} />
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* 2. Detailed Vulnerabilities & Security Findings Inspector (System Health Style) */}
      <section aria-labelledby="vulnerability-findings-title" className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-0.5">
          <div>
            <h2
              id="vulnerability-findings-title"
              className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
            >
              <span className="size-2 rounded-full bg-amber-500" />
              Detailed Vulnerability Findings ({displayedFindings.length}
              {displayedFindings.length !== allFindings.length ? ` of ${allFindings.length}` : ''})
            </h2>
          </div>

          {/* Search and Toolbar Controls */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Search Input */}
            <div className="relative min-w-[200px] sm:min-w-[240px]">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search findings, CVE, host..."
                className="w-full pl-9 pr-3.5 py-1.5 rounded-xl text-xs font-sans bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-indigo-500 transition-colors shadow-2xs"
              />
            </div>

            {/* Target Select */}
            {allTargets.length > 1 && (
              <select
                value={targetFilter}
                onChange={(e) => onTargetFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl text-xs font-sans bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)] outline-none focus:border-indigo-500 transition-colors shadow-2xs cursor-pointer"
              >
                <option value="all">All Targets</option>
                {allTargets.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            )}

            {/* Tool Select */}
            {allTools.length > 1 && (
              <select
                value={toolFilter}
                onChange={(e) => onToolFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl text-xs font-sans bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)] outline-none focus:border-indigo-500 transition-colors shadow-2xs cursor-pointer"
              >
                <option value="all">All Tool Engines</option>
                {allTools.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            )}

            {/* Sort Select */}
            <select
              value={sortBy}
              onChange={(e) => onSortBy(e.target.value as any)}
              className="px-3 py-1.5 rounded-xl text-xs font-sans bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)] outline-none focus:border-indigo-500 transition-colors shadow-2xs cursor-pointer"
            >
              <option value="severity">Sort by Severity</option>
              <option value="target">Sort by Target</option>
              <option value="tool">Sort by Tool</option>
            </select>

            {(targetFilter !== 'all' || toolFilter !== 'all' || searchTerm.trim()) && (
              <button
                type="button"
                onClick={() => {
                  onClearFilters();
                  setSearchTerm('');
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 transition-all cursor-pointer"
              >
                ✕ Reset All
              </button>
            )}
          </div>
        </div>

        {/* Findings Table */}
        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
          {displayedFindings.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center justify-center">
              <div className="size-12 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-3">
                <Shield size={24} />
              </div>
              <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
                No Vulnerabilities Matching Filters
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1 max-w-sm">
                No security flaws found for the chosen severity, tool engine, or search keyword.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
                    <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      SEVERITY
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      FINDING TITLE &amp; DESCRIPTION
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      TARGET HOST
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      TOOL
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      CVE / ADVISORY
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      STATUS
                    </th>
                    <th className="px-6 py-3.5 text-right text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      ACTION
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {displayedFindings.map((f) => {
                    const cve = extractCVE(f.evidence);
                    const targetName = (f as any).target || '—';

                    return (
                      <tr
                        key={f.id}
                        onClick={() => onSelectFinding(f)}
                        className="hover:bg-[var(--bg-elevated)] cursor-pointer transition-colors group"
                      >
                        {/* Severity Badge */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <FindingSeverityBadge severity={f.severity} size="sm" />
                        </td>

                        {/* Title & snippet */}
                        <td className="px-6 py-4 max-w-[340px]">
                          <div className="font-bold text-xs sm:text-sm text-[var(--text-primary)] group-hover:text-indigo-400 transition-colors">
                            {f.title}
                          </div>
                          {f.description && (
                            <div className="text-xs text-[var(--text-muted)] truncate mt-1">
                              {f.description}
                            </div>
                          )}
                        </td>

                        {/* Target Host */}
                        <td className="px-6 py-4 whitespace-nowrap font-mono text-xs font-semibold text-[var(--text-secondary)]">
                          {targetName}
                        </td>

                        {/* Tool engine */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
                            {f.tool}
                          </span>
                        </td>

                        {/* CVE */}
                        <td className="px-6 py-4 whitespace-nowrap font-mono text-xs">
                          {cve ? (
                            <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-bold">
                              {cve}
                            </span>
                          ) : (
                            <span className="text-[var(--text-muted)]">—</span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                            {f.status || 'open'}
                          </span>
                        </td>

                        {/* Action link */}
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <span className="text-xs font-bold text-indigo-400 group-hover:text-indigo-300 inline-flex items-center gap-1">
                            <span>Details</span>
                            <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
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
      </section>
    </div>
  );
}

