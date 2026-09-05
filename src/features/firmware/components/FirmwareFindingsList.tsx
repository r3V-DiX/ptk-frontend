'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertOctagon,
  TriangleAlert,
  Key,
  Lock,
  Bug,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  ShieldCheck,
  Search,
  Copy,
  Check,
  ExternalLink,
  Code2,
  Filter,
  FileCode,
  ShieldAlert,
} from 'lucide-react';
import type { FirmwareFinding } from '../types';

interface FirmwareFindingsListProps {
  findings: FirmwareFinding[];
  loading?: boolean;
  initialSeverity?: 'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'SECRETS';
  onSeverityChange?: (severity: 'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'SECRETS') => void;
}

function cleanFindingText(text?: string): string {
  if (!text) return '';
  return text.replace(/hardcoded\s+hardcoded/gi, 'Hardcoded').trim();
}

export function FirmwareFindingsList({ findings, loading, initialSeverity, onSeverityChange }: FirmwareFindingsListProps) {
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'SECRETS'>(initialSeverity || 'ALL');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (initialSeverity) {
      setSeverityFilter(initialSeverity);
    }
  }, [initialSeverity]);

  const handleSetSeverity = (sev: 'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'SECRETS') => {
    setSeverityFilter(sev);
    onSeverityChange?.(sev);
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleExpandAll = () => {
    if (expandedIds.size === filteredFindings.length) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(filteredFindings.map((f) => f.id)));
    }
  };

  const handleCopyText = (text: string, key: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Severity counts
  const counts = useMemo(() => {
    const res = { all: findings.length, critical: 0, high: 0, medium: 0, low: 0, secrets: 0 };
    findings.forEach((f) => {
      const sev = f.severity.toLowerCase();
      if (sev === 'critical') res.critical++;
      else if (sev === 'high') res.high++;
      else if (sev === 'medium') res.medium++;
      else if (sev === 'low' || sev === 'info') res.low++;

      const cat = (f.category || '').toLowerCase();
      if (cat.includes('secret') || cat.includes('key') || cat.includes('hash') || f.cwe === 'CWE-798' || f.cwe === 'CWE-259') {
        res.secrets++;
      }
    });
    return res;
  }, [findings]);

  const filteredFindings = useMemo(() => {
    return findings.filter((f) => {
      const q = search.toLowerCase().trim();
      const title = f.title.toLowerCase();
      const path = (f.file_path || '').toLowerCase();
      const cwe = (f.cwe || '').toLowerCase();
      const desc = (f.description || '').toLowerCase();
      const cat = (f.category || '').toLowerCase();

      const matchesSearch = !q || title.includes(q) || path.includes(q) || cwe.includes(q) || desc.includes(q) || cat.includes(q);

      let matchesSeverity = true;
      if (severityFilter === 'CRITICAL') matchesSeverity = f.severity.toLowerCase() === 'critical';
      else if (severityFilter === 'HIGH') matchesSeverity = f.severity.toLowerCase() === 'high';
      else if (severityFilter === 'MEDIUM') matchesSeverity = f.severity.toLowerCase() === 'medium';
      else if (severityFilter === 'LOW') matchesSeverity = f.severity.toLowerCase() === 'low' || f.severity.toLowerCase() === 'info';
      else if (severityFilter === 'SECRETS') {
        matchesSeverity = cat.includes('secret') || cat.includes('key') || cat.includes('hash') || f.cwe === 'CWE-798' || f.cwe === 'CWE-259';
      }

      return matchesSearch && matchesSeverity;
    });
  }, [findings, search, severityFilter]);

  const getCategoryIcon = (category: string, severity: string) => {
    const c = category.toLowerCase();
    const isCritical = severity.toLowerCase() === 'critical';
    const isHigh = severity.toLowerCase() === 'high';

    if (c.includes('key') || c.includes('crypto')) {
      return <Key size={18} className={isCritical ? 'text-rose-400' : isHigh ? 'text-amber-400' : 'text-indigo-400'} strokeWidth={2.2} />;
    }
    if (c.includes('password') || c.includes('hash')) {
      return <Lock size={18} className={isCritical ? 'text-rose-400' : isHigh ? 'text-amber-400' : 'text-yellow-400'} strokeWidth={2.2} />;
    }
    if (c.includes('cve') || c.includes('vulnerab')) {
      return <Bug size={18} className={isCritical ? 'text-rose-400' : 'text-purple-400'} strokeWidth={2.2} />;
    }
    return isCritical ? (
      <AlertOctagon size={18} className="text-rose-400 shrink-0" strokeWidth={2.2} />
    ) : isHigh ? (
      <TriangleAlert size={18} className="text-orange-400 shrink-0" strokeWidth={2.2} />
    ) : (
      <ShieldAlert size={18} className="text-amber-400 shrink-0" strokeWidth={2.2} />
    );
  };

  const getSeverityBadge = (severity: string) => {
    const s = severity.toLowerCase();
    if (s === 'critical') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black uppercase tracking-wider bg-rose-500 text-white shadow-xs shadow-rose-500/30">
          <span className="size-1.5 rounded-full bg-white animate-pulse" />
          Critical
        </span>
      );
    }
    if (s === 'high') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black uppercase tracking-wider bg-orange-500 text-white shadow-xs shadow-orange-500/30">
          <span className="size-1.5 rounded-full bg-white" />
          High
        </span>
      );
    }
    if (s === 'medium') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-amber-500 text-slate-950 shadow-xs">
          <span className="size-1.5 rounded-full bg-slate-900" />
          Medium
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-500/20 text-blue-400 border border-blue-500/30">
        <span className="size-1.5 rounded-full bg-blue-400" />
        {severity}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="p-12 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col items-center justify-center gap-3">
        <div className="size-8 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
        <span className="text-xs font-mono text-[var(--text-muted)]">Auditing rootfs security findings &amp; secret traces...</span>
      </div>
    );
  }

  if (findings.length === 0) {
    return (
      <div className="p-8 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 flex items-center gap-4 shadow-xs">
        <div className="size-12 rounded-2xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 flex items-center justify-center shrink-0">
          <CheckCircle2 size={24} strokeWidth={2.4} />
        </div>
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
            Zero Security Flaws or Exposed Credentials Detected
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
            All extracted partitions, configuration scripts, and compiled binaries verified against CWE signatures and secret patterns.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ── Filter & Search Toolbar ────────────────────────────────────────── */}
      <div className="p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Severity Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleSetSeverity('ALL')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              severityFilter === 'ALL'
                ? 'bg-indigo-500 text-white shadow-xs shadow-indigo-500/25'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            All ({counts.all})
          </button>

          {counts.critical > 0 && (
            <button
              type="button"
              onClick={() => handleSetSeverity('CRITICAL')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                severityFilter === 'CRITICAL'
                  ? 'bg-rose-500 text-white shadow-xs shadow-rose-500/25'
                  : 'text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20'
              }`}
            >
              Critical ({counts.critical})
            </button>
          )}

          {counts.high > 0 && (
            <button
              type="button"
              onClick={() => handleSetSeverity('HIGH')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                severityFilter === 'HIGH'
                  ? 'bg-orange-500 text-white shadow-xs shadow-orange-500/25'
                  : 'text-orange-400 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/20'
              }`}
            >
              High ({counts.high})
            </button>
          )}

          {counts.medium > 0 && (
            <button
              type="button"
              onClick={() => handleSetSeverity('MEDIUM')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                severityFilter === 'MEDIUM'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20'
              }`}
            >
              Medium ({counts.medium})
            </button>
          )}

          {counts.secrets > 0 && (
            <button
              type="button"
              onClick={() => handleSetSeverity('SECRETS')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                severityFilter === 'SECRETS'
                  ? 'bg-pink-600 text-white shadow-xs shadow-pink-600/25'
                  : 'text-pink-400 bg-pink-500/10 hover:bg-pink-500/20 border border-pink-500/20'
              }`}
            >
              <Key size={13} strokeWidth={2.4} />
              <span>Secrets ({counts.secrets})</span>
            </button>
          )}
        </div>

        {/* Search and Expand All */}
        <div className="flex items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search findings, CWE, files..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={handleExpandAll}
            className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
          >
            {expandedIds.size === filteredFindings.length ? 'Collapse All' : 'Expand All'}
          </button>
        </div>
      </div>

      {/* ── Findings List Cards ────────────────────────────────────────────── */}
      {filteredFindings.length === 0 ? (
        <div className="p-8 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] text-center text-xs font-mono text-[var(--text-muted)]">
          No findings match the selected severity and search filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredFindings.map((f) => {
            const isCritical = f.severity.toLowerCase() === 'critical';
            const isHigh = f.severity.toLowerCase() === 'high';
            const isMedium = f.severity.toLowerCase() === 'medium';
            const isExpanded = expandedIds.has(f.id);
            const cleanedTitle = cleanFindingText(f.title);
            const cleanedDesc = cleanFindingText(f.description);

            return (
              <div
                key={f.id}
                className={`rounded-2xl border transition-all overflow-hidden shadow-xs ${
                  isCritical
                    ? 'border-rose-500/30 bg-rose-500/[0.02] hover:border-rose-500/50'
                    : isHigh
                    ? 'border-orange-500/30 bg-orange-500/[0.02] hover:border-orange-500/50'
                    : isMedium
                    ? 'border-amber-500/30 bg-amber-500/[0.02] hover:border-amber-500/50'
                    : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:border-indigo-500/40'
                }`}
              >
                {/* Finding Header Item */}
                <div
                  onClick={() => toggleExpand(f.id)}
                  className="p-4 sm:p-5 flex items-start justify-between gap-4 cursor-pointer select-none hover:bg-[var(--bg-elevated)]/40 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`size-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border ${
                        isCritical
                          ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                          : isHigh
                          ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                          : isMedium
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                          : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
                      }`}
                    >
                      {getCategoryIcon(f.category, f.severity)}
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        {getSeverityBadge(f.severity)}

                        {f.cwe && (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                            {f.cwe}
                          </span>
                        )}

                        <span className="text-[11px] font-medium text-[var(--text-muted)]">
                          · {f.category}
                        </span>
                      </div>

                      <h4 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 leading-snug">
                        {cleanedTitle}
                      </h4>

                      {f.file_path && (
                        <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)] pt-0.5">
                          <span className="text-[var(--text-secondary)] font-semibold">Target:</span>
                          <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-indigo-400 truncate max-w-lg">
                            {f.file_path}
                            {f.line_number ? `:L${f.line_number}` : ''}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[var(--text-muted)] shrink-0 pt-1">
                    <div className="size-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center transition-colors">
                      {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </div>
                  </div>
                </div>

                {/* Expanded Details Body */}
                {isExpanded && (
                  <div className="px-5 pb-5 pt-3 border-t border-[var(--border-default)] bg-[var(--bg-card)]/90 space-y-4 text-xs animate-in fade-in duration-150">
                    {/* Vulnerability Analysis */}
                    {cleanedDesc && (
                      <div className="space-y-1">
                        <span className="font-bold text-[var(--text-primary)] text-xs tracking-wide uppercase font-mono">
                          Vulnerability &amp; Threat Analysis:
                        </span>
                        <p className="text-[var(--text-secondary)] text-xs leading-relaxed m-0 pt-0.5">
                          {cleanedDesc}
                        </p>
                      </div>
                    )}

                    {/* Evidence Snippet Terminal View */}
                    {f.evidence_snippet && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[var(--text-primary)] text-xs tracking-wide uppercase font-mono flex items-center gap-1.5">
                            <Code2 size={14} className="text-indigo-400" />
                            <span>Evidence &amp; Secret Trace:</span>
                          </span>

                          <button
                            type="button"
                            onClick={(e) => handleCopyText(f.evidence_snippet!, `ev-${f.id}`, e)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
                          >
                            {copiedId === `ev-${f.id}` ? (
                              <>
                                <Check size={12} className="text-emerald-400" />
                                <span className="text-emerald-400">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy size={12} />
                                <span>Copy Code</span>
                              </>
                            )}
                          </button>
                        </div>

                        {/* Dark Terminal Window */}
                        <div className="rounded-xl border border-slate-700/60 bg-[#0d1117] text-[#e6edf3] overflow-hidden shadow-md">
                          <div className="px-3.5 py-2 bg-[#161b22] border-b border-slate-700/50 flex items-center justify-between text-[11px] font-mono text-slate-400">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="size-2.5 rounded-full bg-rose-500/80" />
                                <span className="size-2.5 rounded-full bg-amber-500/80" />
                                <span className="size-2.5 rounded-full bg-emerald-500/80" />
                              </div>
                              <span className="text-slate-300 font-semibold truncate max-w-sm">
                                {f.file_path || 'extracted_rootfs_trace'}
                              </span>
                            </div>

                            {f.line_number && (
                              <span className="px-2 py-0.5 rounded bg-slate-800 text-indigo-300 text-[10px] font-mono shrink-0">
                                Line {f.line_number}
                              </span>
                            )}
                          </div>

                          <pre className="p-4 font-mono text-xs leading-relaxed overflow-x-auto text-[#79c0ff] m-0 selection:bg-indigo-500/40">
                            <code>{f.evidence_snippet}</code>
                          </pre>
                        </div>
                      </div>
                    )}

                    {/* Remediation Guidance Card — Crystal-Clear High Contrast in Light & Dark Mode */}
                    {f.remediation && (
                      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 overflow-hidden shadow-xs">
                        <div className="px-4 py-2.5 bg-emerald-500/10 border-b border-emerald-500/20 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <div className="size-6 rounded-md bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                              <ShieldCheck size={14} strokeWidth={2.5} />
                            </div>
                            <span className="font-mono font-bold text-xs text-emerald-700 dark:text-emerald-400 tracking-wide uppercase">
                              Remediation &amp; Mitigation Guidance
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => handleCopyText(f.remediation!, `rem-${f.id}`, e)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
                          >
                            {copiedId === `rem-${f.id}` ? (
                              <>
                                <Check size={12} className="text-emerald-400" />
                                <span className="text-emerald-400">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy size={12} />
                                <span>Copy Guidance</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="p-4 bg-[var(--bg-card)]">
                          <p className="text-xs sm:text-[13px] text-[var(--text-primary)] font-normal leading-relaxed m-0 whitespace-pre-wrap">
                            {f.remediation}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
