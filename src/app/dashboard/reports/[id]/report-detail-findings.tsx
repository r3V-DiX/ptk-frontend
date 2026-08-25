'use client';
// src/app/dashboard/reports/[id]/report-detail-findings.tsx
// Authoritative Pentoolkit V2 Report Detail Findings Tab

import React, { useState, useMemo } from 'react';
import { Search, ChevronDown, Terminal, ShieldAlert, CheckCircle2, ShieldCheck, Tag, Shield } from 'lucide-react';
import { SEVERITY_ORDER, SEVERITY_CFG, SeverityBadge, type Severity, fmtDate } from './report-components';
import { getToolDisplayName } from '@/lib/config/tools';
import type { ReportFinding, SeveritySummary } from '@/features/reports/types';

interface ReportDetailFindingsProps {
  findings: ReportFinding[];
  severityFilter: string;
  onSeverityFilterChange: (sev: string) => void;
  severityCounts: SeveritySummary | Record<string, number> | undefined;
  totalFindings: number;
}

export function ReportDetailFindings({
  findings,
  severityFilter,
  onSeverityFilterChange,
  severityCounts,
  totalFindings,
}: ReportDetailFindingsProps) {
  const [expandedFinding, setExpandedFinding] = useState<string | null>(null);
  const [findingSearch, setFindingSearch] = useState('');

  const filteredFindings = useMemo(() => {
    let list = severityFilter === 'all' ? findings : findings.filter((f) => f.severity === severityFilter);
    const q = findingSearch.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (f) =>
          f.title?.toLowerCase().includes(q) ||
          f.tool?.toLowerCase().includes(q) ||
          f.description?.toLowerCase().includes(q) ||
          f.cwe_id?.toLowerCase().includes(q) ||
          f.owasp_category?.toLowerCase().includes(q) ||
          f.cve_ids?.some((c) => c.toLowerCase().includes(q))
      );
    }
    return list;
  }, [findings, severityFilter, findingSearch]);

  return (
    <div className="space-y-4">
      {/* Search & Severity Filters Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Severity Filter Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {(['all', ...SEVERITY_ORDER] as const).map((sev) => {
            const active = severityFilter === sev;
            const cfg = sev !== 'all' ? SEVERITY_CFG[sev] : null;
            const count = sev === 'all' ? totalFindings : severityCounts?.[sev] ?? 0;
            return (
              <button
                key={sev}
                type="button"
                onClick={() => onSeverityFilterChange(sev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-500/20'
                    : 'bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-default)]'
                }`}
              >
                <span>{sev === 'all' ? 'All Severities' : cfg?.label}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${
                    active ? 'bg-white/20 text-white' : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Findings Input */}
        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={findingSearch}
            onChange={(e) => setFindingSearch(e.target.value)}
            placeholder="Filter vulnerabilities..."
            className="w-full h-8 pl-8 pr-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] focus:border-indigo-500 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
          />
        </div>
      </div>

      {/* Findings Accordion Container */}
      <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden divide-y divide-[var(--border-subtle)]">
        {filteredFindings.length === 0 ? (
          <div className="p-12 text-center text-xs sm:text-sm text-[var(--text-muted)]">
            {findingSearch ? 'No findings matching search criteria.' : 'No findings detected.'}
          </div>
        ) : (
          filteredFindings.map((finding) => {
            const isExpanded = expandedFinding === finding.id;
            const cfg = SEVERITY_CFG[finding.severity as Severity] ?? SEVERITY_CFG.info;

            return (
              <div key={finding.id} className="transition-colors">
                <div
                  onClick={() => setExpandedFinding(isExpanded ? null : finding.id)}
                  className="p-4 sm:p-5 flex items-start justify-between gap-4 cursor-pointer hover:bg-[var(--bg-elevated)] transition-colors"
                >
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    <span
                      className="size-3 rounded-full mt-1 shrink-0"
                      style={{ backgroundColor: cfg.color }}
                    />
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <SeverityBadge severity={finding.severity} />
                        {finding.cvss_score !== null && finding.cvss_score !== undefined && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                            CVSS {finding.cvss_score.toFixed(1)}
                          </span>
                        )}
                        {finding.cwe_id && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                            {finding.cwe_id}
                          </span>
                        )}
                        <h4 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 truncate">
                          {finding.title}
                        </h4>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] font-mono flex-wrap">
                        <span>Engine: <strong className="text-indigo-400 font-sans">{getToolDisplayName(finding.tool)}</strong></span>
                        {finding.owasp_category && (
                          <>
                            <span>•</span>
                            <span className="text-[var(--text-secondary)] font-sans">{finding.owasp_category}</span>
                          </>
                        )}
                        <span>•</span>
                        <span>Status: <span className="capitalize text-[var(--text-secondary)] font-sans font-semibold">{finding.status ?? 'open'}</span></span>
                        {finding.occurrence_count && finding.occurrence_count > 1 && (
                          <>
                            <span>•</span>
                            <span className="text-indigo-400 font-bold">{finding.occurrence_count} occurrences</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-[var(--text-muted)] p-1 shrink-0">
                    <ChevronDown
                      size={18}
                      className={`transition-transform duration-200 ${isExpanded ? 'rotate-180 text-indigo-400' : ''}`}
                    />
                  </div>
                </div>

                {/* Expanded Details Accordion */}
                {isExpanded && (
                  <div className="p-5 sm:p-6 bg-[var(--bg-elevated)] border-t border-[var(--border-subtle)] space-y-4 text-xs sm:text-sm">
                    {finding.description && (
                      <div className="space-y-1">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                          Vulnerability Description &amp; Impact
                        </span>
                        <p className="text-[var(--text-secondary)] m-0 leading-relaxed">
                          {finding.description}
                        </p>
                      </div>
                    )}

                    {finding.remediation && (
                      <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-xs">
                          <CheckCircle2 size={14} />
                          <span>Remediation Guidance</span>
                        </div>
                        <p className="text-xs sm:text-sm text-[var(--text-secondary)] m-0 leading-relaxed">
                          {finding.remediation}
                        </p>
                      </div>
                    )}

                    {finding.evidence && (
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                          <Terminal size={13} className="text-indigo-400" />
                          <span>Proof of Concept / Technical Evidence</span>
                        </span>
                        <pre className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] font-mono text-xs text-[var(--text-primary)] overflow-x-auto whitespace-pre-wrap word-break-all leading-relaxed m-0 shadow-2xs">
                          {finding.evidence}
                        </pre>
                      </div>
                    )}

                    {finding.cve_ids && finding.cve_ids.length > 0 && (
                      <div className="flex items-center gap-2 flex-wrap pt-1">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          Associated CVEs:
                        </span>
                        {finding.cve_ids.map((cve) => (
                          <span
                            key={cve}
                            className="px-2 py-0.5 rounded-md font-mono text-xs bg-rose-500/10 text-rose-400 border border-rose-500/20 font-bold"
                          >
                            {cve}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
