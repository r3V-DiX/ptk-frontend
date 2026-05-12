'use client';
// src/app/dashboard/scans/bulk/[id]/report/page.tsx
// Full bulk scan report: severity breakdown, per-target summary, all findings, export

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ptkClient } from '@/lib/api/client';
import FindingSeverityBadge from '@/components/findings/FindingSeverityBadge';
import FindingDetailModal from '@/components/findings/FindingDetailModal';
import { Finding, findingsAPI, formatDate, extractCVE } from '@/features/findings/services/findings.service';

const mono: React.CSSProperties = { fontFamily: 'var(--font-mono)' };
const card: React.CSSProperties = { backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '2px' };

interface TargetSummary {
  target: string;
  scanId: string;
  status: string;
  findingsCount: number;
  bySeverity: Record<string, number>;
  duration?: number;
}

interface BulkReport {
  bulk_scan_id: string;
  status: string;
  tools: string[];
  total_targets: number;
  completed_targets: number;   // ← was completed_count
  failed_targets: number;      // ← was failed_count
  started_at: string;
  completed_at?: string;
  child_scans?: Array<{ id?: string; scan_id?: string; target: string; status: string; findings_count?: number; duration_seconds?: number }>;
}

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;
const SEV_COLOR: Record<string, string> = {
  critical: 'var(--severity-critical)', high: 'var(--severity-high)',
  medium: 'var(--severity-medium)', low: 'var(--severity-low)', info: 'var(--severity-info)',
};
const SEV_BG: Record<string, string> = {
  critical: 'var(--danger-dim)', high: 'rgba(255,136,0,0.08)',
  medium: 'var(--warn-dim)', low: 'rgba(136,204,0,0.08)', info: 'rgba(68,136,255,0.08)',
};

function formatDuration(s: number) {
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${Math.round(s % 60)}s` : `${Math.round(s)}s`;
}

// Mini bar chart for a row
function SeverityBar({ counts, total }: { counts: Record<string, number>; total: number }) {
  if (total === 0) return <span style={{ color: 'var(--text-muted)', ...mono, fontSize: 10 }}>—</span>;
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

export default function BulkScanReportPage() {
  const params  = useParams();
  const router  = useRouter();
  const bulkId  = params.id as string;
  const printRef = useRef<HTMLDivElement>(null);

  const [report, setReport]         = useState<BulkReport | null>(null);
  const [findings, setFindings]     = useState<Finding[]>([]);
  const [loading, setLoading]       = useState(true);
  const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);

  // Filters
  const [severityFilter, setSeverityFilter] = useState('all');
  const [targetFilter, setTargetFilter]     = useState('all');
  const [toolFilter, setToolFilter]         = useState('all');
  const [sortBy, setSortBy]                 = useState<'severity' | 'target' | 'tool'>('severity');

  // Export
  const [exportOpen, setExportOpen]   = useState(false);
  const [exporting, setExporting]     = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const fetchReport = useCallback(async () => {
    try {
      const [rRes, fRes] = await Promise.all([
        ptkClient.get(`/api/v1/bulk-scans/${bulkId}`),
        ptkClient.get(`/api/v1/bulk-scans/${bulkId}/findings`),
      ]);

      console.log("Bulk report data:", rRes.data);
      console.log("Findings data:", fRes.data);

      setReport(rRes.data);
      const list = Array.isArray(fRes.data) ? fRes.data
        : Array.isArray(fRes.data?.items) ? fRes.data.items
        : Array.isArray(fRes.data?.findings) ? fRes.data.findings
        : [];
      setFindings(list);
    } catch (err: any) {
      console.error("Report fetch failed with details:", {
        message: err.message || "Unknown error",
        status: err.response?.status,
        statusText: err.response?.statusText,
        data: err.response?.data,
        config: {
          url: err.config?.url,
          method: err.config?.method,
        },
        code: err.code,           // e.g. ERR_NETWORK, ECONNABORTED
        isAxiosError: err.isAxiosError,
      });
    } finally {
      setLoading(false);
    }
  }, [bulkId]);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  useEffect(() => {
    if (!exportOpen) return;
    const handler = () => setExportOpen(false);
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, [exportOpen]);

  // Build per-target summary from findings + scan data
  const targetSummaries = React.useMemo((): TargetSummary[] => {
    if (!report) return [];

    const byTarget: Record<string, TargetSummary> = {};

    // Init from scans list
    for (const scan of report.child_scans ?? []) {
      const sid = scan.scan_id ?? scan.id ?? '';
      byTarget[scan.target] = {
        target: scan.target,
        scanId: sid,
        status: scan.status,
        findingsCount: 0,
        bySeverity: {},
        duration: scan.duration_seconds,
      };
    }

    // Aggregate findings
    for (const f of findings) {
      const t = (f as any).target ?? '';
      if (!t) continue;
      if (!byTarget[t]) {
        byTarget[t] = { target: t, scanId: '', status: 'completed', findingsCount: 0, bySeverity: {} };
      }
      byTarget[t].findingsCount++;
      byTarget[t].bySeverity[f.severity] = (byTarget[t].bySeverity[f.severity] ?? 0) + 1;
    }

    return Object.values(byTarget).sort((a, b) => b.findingsCount - a.findingsCount);
  }, [report, findings]);

  // Global severity counts
  const globalSeverityCounts = findings.reduce((acc, f) => {
    acc[f.severity] = (acc[f.severity] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const SEVERITY_WEIGHT: Record<string, number> = { critical: 5, high: 4, medium: 3, low: 2, info: 1 };

  const filteredFindings = findings
    .filter(f => {
      if (severityFilter !== 'all' && f.severity !== severityFilter) return false;
      if (targetFilter !== 'all' && (f as any).target !== targetFilter) return false;
      if (toolFilter !== 'all' && f.tool !== toolFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'severity') return (SEVERITY_WEIGHT[b.severity] ?? 0) - (SEVERITY_WEIGHT[a.severity] ?? 0);
      if (sortBy === 'target') return ((a as any).target ?? '').localeCompare((b as any).target ?? '');
      if (sortBy === 'tool') return a.tool.localeCompare(b.tool);
      return 0;
    });

  const allTargets = [...new Set(findings.map(f => (f as any).target ?? '').filter(Boolean))];
  const allTools   = [...new Set(findings.map(f => f.tool))];

  const handleExport = async (fmt: 'csv' | 'json' | 'html' | 'pdf') => {
    setExporting(fmt);
    setExportOpen(false);
    setExportError(null);
    try {
      if (fmt === 'html') {
        const res = await ptkClient.get(
          `/api/v1/bulk-scans/${bulkId}/export?format=html`,
          { responseType: 'blob', maxRedirects: 5 }
        );
        const url = URL.createObjectURL(new Blob([res.data], { type: 'text/html' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `bulk-scan-${bulkId.slice(0, 8)}-report.html`;
        a.click();
        URL.revokeObjectURL(url);
      } else if (fmt === 'pdf') {
        const res = await ptkClient.get(
          `/api/v1/bulk-scans/${bulkId}/export?format=pdf`
        );
        const s3url = res.data?.url;
        if (!s3url) throw new Error('No PDF URL received');
        window.open(s3url, '_blank');
      } else if (fmt === 'csv') {
        const headers = ['severity', 'title', 'target', 'tool', 'status', 'description'];
        const rows = filteredFindings.map(f => headers.map(h => {
          const val = h === 'target' ? ((f as any).target ?? '') : (f as any)[h] ?? '';
          return `"${String(val).replace(/"/g, '""')}"`;
        }).join(','));
        const csv = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `bulk-scan-${bulkId.slice(0, 8)}-findings.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
      } else {
        const json = JSON.stringify({ bulk_scan_id: bulkId, exported_at: new Date().toISOString(), findings: filteredFindings, summary: { total: filteredFindings.length, by_severity: globalSeverityCounts } }, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `bulk-scan-${bulkId.slice(0, 8)}-report.json`;
        a.click();
        URL.revokeObjectURL(a.href);
      }
    } catch { setExportError(`Failed to export ${fmt.toUpperCase()}`); }
    finally { setExporting(null); }
  };

  const handleStatusChange = async (id: string, status: Finding['status']) => {
    try {
      const updated = await findingsAPI.update(id, { status });
      setFindings(prev => prev.map(f => f.id === updated.id ? updated : f));
      if (selectedFinding?.id === id) setSelectedFinding(prev => prev ? { ...prev, status } : null);
      return { success: true };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Failed' };
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3" style={mono}>
        <div className="w-6 h-6 rounded-full animate-spin" style={{ borderWidth: '1px', borderStyle: 'solid', borderTopColor: 'transparent', borderRightColor:'var(--accent-primary)', borderBottomColor:'var(--accent-primary)', borderLeftColor:'var(--accent-primary)' }} />
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Loading report...</span>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="flex flex-col items-center justify-center py-32" style={mono}>
        <p className="mb-2 font-bold" style={{ color: 'var(--text-secondary)' }}>Report not found</p>
        <Link href="/dashboard/scans" className="text-xs" style={{ color:'var(--accent-primary)' }}>← Back to scans</Link>
      </div>
    );
  }

  const totalFindings = findings.length;
  const criticalCount = globalSeverityCounts['critical'] ?? 0;
  const highCount     = globalSeverityCounts['high'] ?? 0;

  return (
    <div className="p-6 space-y-5" style={mono} ref={printRef}>

      {/* Breadcrumb */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
          <Link href="/dashboard/scans" style={{ color: 'var(--text-muted)' }} className="hover:text-current transition-colors">Scans</Link>
          <span>›</span>
          <Link href={`/dashboard/scans/bulk/${bulkId}`} style={{ color: 'var(--text-muted)' }} className="hover:text-current transition-colors">Bulk Scan</Link>
          <span>›</span>
          <span style={{ color: 'var(--text-secondary)' }}>Report</span>
        </div>

        {/* Export dropdown */}
        <div className="relative">
          <button
            onClick={e => { e.stopPropagation(); setExportOpen(v => !v); }}
            className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-sm transition-colors"
            style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', border: `1px solid ${exportOpen ? 'var(--border-strong)' : 'var(--border-default)'}` }}>
            {exporting
              ? <><span className="w-3 h-3 rounded-full animate-spin inline-block" style={{ borderWidth: '1px', borderStyle: 'solid', borderTopColor: 'transparent', borderRightColor: 'var(--text-muted)', borderBottomColor: 'var(--text-muted)', borderLeftColor: 'var(--text-muted)' }} />Exporting...</>
              : <>↓ Export {exportOpen ? '▴' : '▾'}</>}
          </button>
          {exportOpen && (
            <div className="absolute right-0 top-full mt-1 z-20 min-w-[140px] rounded-sm overflow-hidden shadow-lg"
              style={{ border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)' }}
              onClick={e => e.stopPropagation()}>
              {(['csv', 'json', 'html', 'pdf'] as const).map(fmt => (
                <button key={fmt} onClick={() => handleExport(fmt)}
                  className="w-full px-4 py-2.5 text-left text-xs transition-colors"
                  style={{ color: 'var(--text-secondary)' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}>
                  {fmt.toUpperCase()} — {fmt === 'csv' ? 'spreadsheet' : fmt === 'json' ? 'full data' : fmt === 'html' ? 'branded report' : 'print-ready'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Report header ── */}
      <div className="p-6" style={card}>
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
              Bulk Scan Report
            </h1>
            <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
              {report.total_targets} targets · {report.tools.join(', ')} · {formatDate(report.started_at, true)}
            </p>
            {(criticalCount > 0 || highCount > 0) && (
              <div className="flex items-center gap-2">
                {criticalCount > 0 && (
                  <span className="px-3 py-1 rounded-sm text-xs font-bold"
                    style={{ color: 'var(--severity-critical)', backgroundColor: 'var(--danger-dim)', border: '1px solid var(--danger-border)' }}>
                    ⚠ {criticalCount} Critical
                  </span>
                )}
                {highCount > 0 && (
                  <span className="px-3 py-1 rounded-sm text-xs font-bold"
                    style={{ color: 'var(--severity-high)', backgroundColor: 'rgba(255,136,0,0.08)', border: '1px solid rgba(255,136,0,0.2)' }}>
                    ⚠ {highCount} High
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Summary numbers */}
          <div className="grid grid-cols-3 gap-4 text-center">
            {[
              { label: 'Targets', value: report.total_targets, color: 'var(--text-primary)' },
              { label: 'Completed',      value: report.completed_targets, color:'var(--accent-primary)' },
              { label: 'Total Findings', value: totalFindings, color: totalFindings > 0 ? 'var(--severity-high)' : 'var(--text-primary)' },
            ].map(s => (
              <div key={s.label} className="px-4 py-3 rounded-sm" style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>
                <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
                <p className="text-xs uppercase tracking-wider mt-0.5" style={{ color: 'var(--text-muted)' }}>{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Severity breakdown cards ── */}
      <div className="grid grid-cols-5 gap-3">
        {SEVERITY_ORDER.map(sev => {
          const count = globalSeverityCounts[sev] ?? 0;
          const active = severityFilter === sev;
          return (
            <button key={sev}
              onClick={() => setSeverityFilter(active ? 'all' : sev)}
              className="p-4 text-center rounded-sm transition-all"
              style={{ ...card, borderColor: active ? SEV_COLOR[sev] : 'var(--border-default)', backgroundColor: active ? SEV_BG[sev] : 'var(--bg-card)' }}>
              <p className="text-3xl font-bold" style={{ color: SEV_COLOR[sev] }}>{count}</p>
              <p className="text-xs uppercase tracking-wider mt-1" style={{ color: 'var(--text-muted)' }}>{sev}</p>
            </button>
          );
        })}
      </div>

      {/* ── Per-target summary table ── */}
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
                    <td className="px-4 py-3 font-semibold" style={{ color: 'var(--text-primary)' }}>{ts.target}</td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1.5 text-xs"
                        style={{ color: ts.status === 'completed' ?'var(--accent-primary)' : ts.status === 'failed' ? 'var(--danger)' : 'var(--text-muted)' }}>
                        <span className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: ts.status === 'completed' ?'var(--accent-primary)' : ts.status === 'failed' ? 'var(--danger)' : 'var(--text-muted)', display: 'inline-block' }} />
                        {ts.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span style={{ color: ts.findingsCount > 0 ? 'var(--severity-high)' : 'var(--text-muted)', fontWeight: ts.findingsCount > 0 ? 700 : 400 }}>
                        {ts.findingsCount}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <SeverityBar counts={ts.bySeverity} total={ts.findingsCount} />
                    </td>
                    <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>
                      {ts.duration ? formatDuration(ts.duration) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button onClick={() => { setTargetFilter(ts.target === targetFilter ? 'all' : ts.target); setSeverityFilter('all'); }}
                          className="text-xs transition-colors"
                          style={{ color: targetFilter === ts.target ?'var(--accent-primary)' : 'var(--text-muted)' }}
                          onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color ='var(--accent-primary)')}
                          onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = targetFilter === ts.target ?'var(--accent-primary)' : 'var(--text-muted)')}>
                          {targetFilter === ts.target ? '✕ Clear' : 'Filter ↓'}
                        </button>
                        {ts.scanId && (
                          <Link href={`/dashboard/scans/${ts.scanId}`} className="text-xs transition-colors"
                            style={{ color: 'var(--text-muted)' }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color ='var(--accent-primary)')}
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

      {/* ── All findings ── */}
      <div style={card}>
        <div className="flex items-center justify-between px-5 py-3 flex-wrap gap-3"
          style={{ borderBottom: '1px solid var(--border-default)' }}>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Findings ({filteredFindings.length}{filteredFindings.length !== findings.length ? ` of ${findings.length}` : ''})
            </span>
          </div>

          {/* Filters + sort row */}
          <div className="flex items-center gap-2 flex-wrap">
            {allTargets.length > 1 && (
              <select value={targetFilter} onChange={e => setTargetFilter(e.target.value)}
                className="text-xs px-2 py-1 rounded-sm outline-none"
                style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)', ...mono }}>
                <option value="all">All targets</option>
                {allTargets.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            )}
            {allTools.length > 1 && (
              <select value={toolFilter} onChange={e => setToolFilter(e.target.value)}
                className="text-xs px-2 py-1 rounded-sm outline-none"
                style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)', ...mono }}>
                <option value="all">All tools</option>
                {allTools.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            )}
            <select value={sortBy} onChange={e => setSortBy(e.target.value as any)}
              className="text-xs px-2 py-1 rounded-sm outline-none"
              style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)', ...mono }}>
              <option value="severity">Sort: Severity</option>
              <option value="target">Sort: Target</option>
              <option value="tool">Sort: Tool</option>
            </select>
            {(severityFilter !== 'all' || targetFilter !== 'all' || toolFilter !== 'all') && (
              <button onClick={() => { setSeverityFilter('all'); setTargetFilter('all'); setToolFilter('all'); }}
                className="text-xs" style={{ color: 'var(--text-muted)' }}>✕ Clear all</button>
            )}
          </div>
        </div>

        {exportError && (
          <div className="px-5 py-2 text-xs" style={{ color: 'var(--danger)', backgroundColor: 'var(--danger-dim)', borderBottom: '1px solid var(--danger-border)' }}>
            {exportError}
          </div>
        )}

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
                      onClick={() => setSelectedFinding(finding)}
                      onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                      <td className="px-4 py-3"><FindingSeverityBadge severity={finding.severity} size="sm" /></td>
                      <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)', maxWidth: 200 }}>{finding.title}</td>
                      <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>{(finding as any).target ?? '—'}</td>
                      <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>{finding.tool}</td>
                      <td className="px-4 py-3">
                        {cve
                          ? <span className="px-2 py-0.5 rounded-sm" style={{ color: 'var(--severity-info)', backgroundColor: 'rgba(68,136,255,0.08)', border: '1px solid rgba(68,136,255,0.2)' }}>{cve}</span>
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

      {selectedFinding && (
        <FindingDetailModal finding={selectedFinding} onClose={() => setSelectedFinding(null)} onStatusChange={handleStatusChange} />
      )}
    </div>
  );
}