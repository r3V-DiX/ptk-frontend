'use client';
// src/app/dashboard/scans/bulk/[id]/report/bulk-report-findings.tsx

import React from 'react';
import Link from 'next/link';
import FindingSeverityBadge from '@/components/findings/FindingSeverityBadge';
import { Finding, extractCVE } from '@/features/findings/services/findings.service';
import { SEV_COLOR, SEV_BG, SEV_BORDER, SEVERITY_ORDER } from './bulk-report-header';

const mono: React.CSSProperties = { fontFamily: 'var(--font-mono)' };
const card: React.CSSProperties = { backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '2px' };

export interface TargetSummary {
  target: string;
  scanId: string;
  status: string;
  findingsCount: number;
  bySeverity: Record<string, number>;
  duration?: number;
}

function formatDuration(s: number) {
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${Math.round(s % 60)}s` : `${Math.round(s)}s`;
}

function SeverityBar({ counts, total }: { counts: Record<string, number>; total: number }) {
  if (total === 0) return <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', fontSize: 10 }}>—</span>;
  return (
    <div className="flex items-center gap-1">
      {SEVERITY_ORDER.map(sev => {
        const count = counts[sev] ?? 0;
        if (!count) return null;
        return (
          <span key={sev} className="px-1.5 py-0.5 rounded-sm text-xs font-bold"
            style={{ color: SEV_COLOR[sev], backgroundColor: SEV_BG[sev], ...mono, fontSize: 10 }}>
            {count} {sev[0].toUpperCase()}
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
  targetSummaries, filteredFindings, allFindings,
  targetFilter, toolFilter, sortBy,
  allTargets, allTools,
  onTargetFilter, onToolFilter, onSortBy, onClearFilters, onSelectFinding,
}: BulkReportFindingsProps) {
  return (
    <>
      {/* Per-target summary table */}
      {targetSummaries.length > 0 && (
        <div style={card}>
          <div className="flex items-center gap-2 px-5 py-3" style={{ borderBottom: '1px solid var(--border-default)' }}>
            <span className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Per-Target Summary</span>
            <span className="ml-auto text-xs" style={{ color: 'var(--text-muted)' }}>{targetSummaries.length} targets</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                  {['Target', 'Status', 'Findings', 'Breakdown', 'Duration', ''].map((h, i) => (
                    <th key={i} className="px-4 py-2.5 text-left font-medium uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {targetSummaries.map((ts, idx) => (
                  <tr key={ts.target}
                    style={{ borderBottom: idx < targetSummaries.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}
                    onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                    onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                    <td className="px-4 py-3 font-semibold" style={{ color: 'var(--text-primary)', ...mono }}>{ts.target}</td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1.5 text-xs"
                        style={{ color: ts.status === 'completed' ? 'var(--accent-primary)' : ts.status === 'failed' ? 'var(--danger)' : 'var(--text-muted)' }}>
                        <span className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: ts.status === 'completed' ? 'var(--accent-primary)' : ts.status === 'failed' ? 'var(--danger)' : 'var(--text-muted)', display: 'inline-block' }} />
                        {ts.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span style={{ color: ts.findingsCount > 0 ? 'var(--sev-high-text)' : 'var(--text-muted)', fontWeight: ts.findingsCount > 0 ? 700 : 400 }}>
                        {ts.findingsCount}
                      </span>
                    </td>
                    <td className="px-4 py-3"><SeverityBar counts={ts.bySeverity} total={ts.findingsCount} /></td>
                    <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>
                      {ts.duration ? formatDuration(ts.duration) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button onClick={() => onTargetFilter(ts.target === targetFilter ? 'all' : ts.target)}
                          className="text-xs transition-colors"
                          style={{ color: targetFilter === ts.target ? 'var(--accent-primary)' : 'var(--text-muted)' }}
                          onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)')}
                          onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = targetFilter === ts.target ? 'var(--accent-primary)' : 'var(--text-muted)')}>
                          {targetFilter === ts.target ? '✕ Clear' : 'Filter ↓'}
                        </button>
                        {ts.scanId && (
                          <Link href={`/dashboard/scans/${ts.scanId}`} className="text-xs transition-colors"
                            style={{ color: 'var(--text-muted)' }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)')}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}>
                            Scan →
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* All findings */}
      <div style={card}>
        <div className="flex items-center justify-between px-5 py-3 flex-wrap gap-3"
          style={{ borderBottom: '1px solid var(--border-default)' }}>
          <span className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Findings ({filteredFindings.length}{filteredFindings.length !== allFindings.length ? ` of ${allFindings.length}` : ''})
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            {allTargets.length > 1 && (
              <select value={targetFilter} onChange={e => onTargetFilter(e.target.value)}
                className="text-xs px-2 py-1 rounded-sm outline-none"
                style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                <option value="all">All targets</option>
                {allTargets.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            )}
            {allTools.length > 1 && (
              <select value={toolFilter} onChange={e => onToolFilter(e.target.value)}
                className="text-xs px-2 py-1 rounded-sm outline-none"
                style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                <option value="all">All tools</option>
                {allTools.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            )}
            <select value={sortBy} onChange={e => onSortBy(e.target.value as any)}
              className="text-xs px-2 py-1 rounded-sm outline-none"
              style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
              <option value="severity">Sort: Severity</option>
              <option value="target">Sort: Target</option>
              <option value="tool">Sort: Tool</option>
            </select>
            {(targetFilter !== 'all' || toolFilter !== 'all') && (
              <button onClick={onClearFilters} className="text-xs" style={{ color: 'var(--text-muted)' }}>✕ Clear all</button>
            )}
          </div>
        </div>

        {filteredFindings.length === 0 ? (
          <div className="flex items-center justify-center py-16">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>No findings match the current filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                  {['Severity', 'Title', 'Target', 'Tool', 'CVE', 'Status', ''].map((h, i) => (
                    <th key={i} className="px-4 py-2.5 text-left font-medium uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredFindings.map((finding, idx) => {
                  const cve = extractCVE(finding.evidence);
                  return (
                    <tr key={finding.id} className="cursor-pointer group transition-colors"
                      style={{ borderBottom: idx < filteredFindings.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}
                      onClick={() => onSelectFinding(finding)}
                      onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                      <td className="px-4 py-3"><FindingSeverityBadge severity={finding.severity} size="sm" /></td>
                      <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)', maxWidth: 200 }}>{finding.title}</td>
                      <td className="px-4 py-3" style={{ color: 'var(--text-muted)', ...mono }}>{(finding as any).target ?? '—'}</td>
                      <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>{finding.tool}</td>
                      <td className="px-4 py-3">
                        {cve
                          ? <span className="px-2 py-0.5 rounded-sm" style={{ color: 'var(--sev-info-text)', backgroundColor: 'var(--sev-info-bg)', border: '1px solid var(--sev-info-border)' }}>{cve}</span>
                          : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs px-2 py-0.5 rounded-sm"
                          style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>
                          {finding.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity" style={{ color:'var(--accent-primary)' }}>
                          Details →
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
    </>
  );
}
