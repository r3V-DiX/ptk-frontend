'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-findings.tsx

import React from 'react';
import FindingSeverityBadge from '@/components/findings/FindingSeverityBadge';
import { Finding, extractCVE } from '@/features/findings/services/findings.service';

const mono: React.CSSProperties = { fontFamily: 'var(--font-mono)' };
const card: React.CSSProperties = { backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '2px' };

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;
const SEV_COLOR: Record<string, string> = {
  critical: 'var(--sev-critical-text)', high: 'var(--sev-high-text)',
  medium: 'var(--sev-medium-text)', low: 'var(--sev-low-text)', info: 'var(--sev-info-text)',
};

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
  findings, filteredFindings, severityFilter, targetFilter, targets,
  isActive, findLoading, onSeverityFilter, onTargetFilter,
  onClearFilters, onRefresh, onSelectFinding,
}: BulkScanFindingsProps) {
  const severityCounts = findings.reduce((acc, f) => {
    acc[f.severity] = (acc[f.severity] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <>
      <style>{`
        .bsf-sev-grid  { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; }
        .bsf-col-target { }
        .bsf-col-tool   { }
        .bsf-col-cve    { }
        @media (max-width: 639px) {
          .bsf-sev-grid  { grid-template-columns: repeat(3, 1fr) !important; }
          .bsf-col-target { display: none !important; }
          .bsf-col-tool   { display: none !important; }
          .bsf-col-cve    { display: none !important; }
        }
        @media (max-width: 400px) {
          .bsf-sev-grid  { grid-template-columns: repeat(3, 1fr) !important; }
        }
      `}</style>
      {findings.length > 0 && (
        <div className="bsf-sev-grid">
          {SEVERITY_ORDER.map(sev => {
            const count = severityCounts[sev] ?? 0;
            const active = severityFilter === sev;
            const col = SEV_COLOR[sev];
            return (
              <button key={sev} onClick={() => onSeverityFilter(active ? 'all' : sev)}
                className="p-4 text-center rounded-sm transition-all"
                style={{ ...card, borderColor: active ? col : 'var(--border-default)', backgroundColor: active ? `color-mix(in srgb, ${col} 12%, transparent)` : 'var(--bg-card)' }}>
                <p className="text-2xl font-bold" style={{ color: col }}>{count}</p>
                <p className="text-xs uppercase tracking-wider mt-0.5" style={{ color: 'var(--text-muted)' }}>{sev}</p>
              </button>
            );
          })}
        </div>
      )}

      <div style={card}>
        <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: '1px solid var(--border-default)' }}>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              All Findings {!findLoading && `(${filteredFindings.length})`}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {targets.length > 1 && (
              <select value={targetFilter} onChange={e => onTargetFilter(e.target.value)}
                className="text-xs px-2 py-1 rounded-sm outline-none"
                style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                <option value="all">All targets</option>
                {targets.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            )}
            {(severityFilter !== 'all' || targetFilter !== 'all') && (
              <button onClick={onClearFilters} className="text-xs" style={{ color: 'var(--text-muted)' }}>✕ Clear</button>
            )}
            <button onClick={onRefresh} className="text-xs transition-colors" style={{ color: 'var(--text-muted)' }}>↻ Refresh</button>
          </div>
        </div>

        {findLoading ? (
          <div className="flex items-center justify-center py-16 gap-2" style={{ color: 'var(--text-muted)' }}>
            <div className="w-4 h-4 rounded-full animate-spin" style={{ borderWidth: '1px', borderStyle: 'solid', borderTopColor: 'transparent', borderRightColor:'var(--accent-primary)', borderBottomColor:'var(--accent-primary)', borderLeftColor:'var(--accent-primary)' }} />
            <span className="text-xs">Loading findings...</span>
          </div>
        ) : filteredFindings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {isActive ? 'Findings will appear as scans complete' : 'No findings'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                  {[
                    { h: 'Severity', cls: '' },
                    { h: 'Title',    cls: '' },
                    { h: 'Target',   cls: 'bsf-col-target' },
                    { h: 'Tool',     cls: 'bsf-col-tool' },
                    { h: 'CVE',      cls: 'bsf-col-cve' },
                    { h: '',         cls: '' },
                  ].map(({ h, cls }, i) => (
                    <th key={i} className={`px-4 py-2.5 text-left font-medium uppercase tracking-wider ${cls}`}
                      style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)' }}>{h}</th>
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
                      <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)', maxWidth: 220 }}>{finding.title}</td>
                      <td className="bsf-col-target px-4 py-3" style={{ color: 'var(--text-muted)', ...mono }}>{(finding as any).target ?? '—'}</td>
                      <td className="bsf-col-tool px-4 py-3" style={{ color: 'var(--text-muted)' }}>{finding.tool}</td>
                      <td className="bsf-col-cve px-4 py-3">
                        {cve
                          ? <span className="px-2 py-0.5 rounded-sm" style={{ color: 'var(--sev-info-text)', backgroundColor: 'var(--sev-info-bg)', border: '1px solid var(--sev-info-border)' }}>{cve}</span>
                          : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity text-xs" style={{ color:'var(--accent-primary)' }}>Details →</span>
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
