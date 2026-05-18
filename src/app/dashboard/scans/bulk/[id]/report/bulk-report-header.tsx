'use client';
// src/app/dashboard/scans/bulk/[id]/report/bulk-report-header.tsx

import React from 'react';
import { formatDate } from '@/features/findings/services/findings.service';
import { ptkClient } from '@/lib/api/client';

const mono: React.CSSProperties = { fontFamily: 'var(--font-mono)' };
const card: React.CSSProperties = { backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '2px' };

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;
const SEV_COLOR: Record<string, string> = {
  critical: 'var(--sev-critical-text)', high: 'var(--sev-high-text)',
  medium: 'var(--sev-medium-text)', low: 'var(--sev-low-text)', info: 'var(--sev-info-text)',
};
const SEV_BG: Record<string, string> = {
  critical: 'var(--sev-critical-bg)', high: 'var(--sev-high-bg)',
  medium: 'var(--sev-medium-bg)', low: 'var(--sev-low-bg)', info: 'var(--sev-info-bg)',
};
const SEV_BORDER: Record<string, string> = {
  critical: 'var(--sev-critical-border)', high: 'var(--sev-high-border)',
  medium: 'var(--sev-medium-border)', low: 'var(--sev-low-border)', info: 'var(--sev-info-border)',
};

export interface BulkReport {
  bulk_scan_id: string;
  status: string;
  tools: string[];
  total_targets: number;
  completed_targets: number;
  failed_targets: number;
  started_at: string;
  completed_at?: string;
  child_scans?: Array<{ id?: string; scan_id?: string; target: string; status: string; findings_count?: number; duration_seconds?: number }>;
}

interface BulkReportHeaderProps {
  bulkId: string;
  report: BulkReport;
  totalFindings: number;
  globalSeverityCounts: Record<string, number>;
  severityFilter: string;
  onSeverityFilter: (sev: string) => void;
  filteredFindingsCount: number;
  allFindings: any[];
}

export function BulkReportHeader({
  bulkId, report, totalFindings, globalSeverityCounts,
  severityFilter, onSeverityFilter, filteredFindingsCount, allFindings,
}: BulkReportHeaderProps) {
  const [exportOpen, setExportOpen] = React.useState(false);
  const [exporting, setExporting]   = React.useState<string | null>(null);
  const [exportError, setExportError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!exportOpen) return;
    const handler = () => setExportOpen(false);
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, [exportOpen]);

  const handleExport = async (fmt: 'csv' | 'html' | 'pdf', allFindings: any[]) => {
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
        const pdfWindow = window.open('', '_blank', 'noopener');
        if (pdfWindow) {
          pdfWindow.document.write(
            '<html><body style="font-family:sans-serif;padding:40px;color:#666">Preparing PDF...</body></html>'
          );
        }
        try {
          const res = await ptkClient.get(`/api/v1/bulk-scans/${bulkId}/export?format=pdf`);
          const url = typeof res.data === 'string' ? res.data : res.data?.url ?? null;
          if (url && pdfWindow) {
            pdfWindow.location.href = url;
          } else if (pdfWindow) {
            pdfWindow.close();
            throw new Error('No PDF URL received');
          }
        } catch (e) {
          if (pdfWindow) pdfWindow.close();
          throw e;
        }
      } else if (fmt === 'csv') {
        const headers = ['severity', 'title', 'target', 'tool', 'status', 'description'];
        const rows = allFindings.map(f => headers.map(h => {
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
      }
    } catch { setExportError(`Failed to export ${fmt.toUpperCase()}`); }
    finally { setExporting(null); }
  };

  const criticalCount = globalSeverityCounts['critical'] ?? 0;
  const highCount     = globalSeverityCounts['high'] ?? 0;

  return (
    <>
      {/* Export */}
      <div className="flex items-center justify-end">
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
              {(['csv', 'html', 'pdf'] as const).map(fmt => (
                <button key={fmt} onClick={() => handleExport(fmt, allFindings)}
                  className="w-full px-4 py-2.5 text-left text-xs transition-colors"
                  style={{ color: 'var(--text-secondary)' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}>
                  {fmt.toUpperCase()} — {fmt === 'csv' ? 'spreadsheet' : fmt === 'html' ? 'branded report' : 'print-ready'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {exportError && (
        <div className="px-5 py-2 text-xs rounded-sm" style={{ color: 'var(--danger)', backgroundColor: 'var(--danger-dim)', border: '1px solid var(--danger-border)' }}>
          {exportError}
        </div>
      )}

      {/* Header card */}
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
                    style={{ color: 'var(--sev-critical-text)', backgroundColor: 'var(--sev-critical-bg)', border: '1px solid var(--sev-critical-border)' }}>
                    ⚠ {criticalCount} Critical
                  </span>
                )}
                {highCount > 0 && (
                  <span className="px-3 py-1 rounded-sm text-xs font-bold"
                    style={{ color: 'var(--sev-high-text)', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)' }}>
                    ⚠ {highCount} High
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4 text-center">
            {[
              { label: 'Targets',        value: report.total_targets,     color: 'var(--text-primary)' },
              { label: 'Completed',      value: report.completed_targets, color: 'var(--accent-primary)' },
              { label: 'Total Findings', value: totalFindings,            color: totalFindings > 0 ? 'var(--sev-high-text)' : 'var(--text-primary)' },
            ].map(s => (
              <div key={s.label} className="px-4 py-3 rounded-sm" style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>
                <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
                <p className="text-xs uppercase tracking-wider mt-0.5" style={{ color: 'var(--text-muted)' }}>{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Severity breakdown cards */}
      <div className="grid grid-cols-5 gap-3">
        {SEVERITY_ORDER.map(sev => {
          const count = globalSeverityCounts[sev] ?? 0;
          const active = severityFilter === sev;
          return (
            <button key={sev}
              onClick={() => onSeverityFilter(active ? 'all' : sev)}
              className="p-4 text-center rounded-sm transition-all"
              style={{ ...card, borderColor: active ? SEV_COLOR[sev] : 'var(--border-default)', backgroundColor: active ? SEV_BG[sev] : 'var(--bg-card)' }}>
              <p className="text-3xl font-bold" style={{ color: SEV_COLOR[sev] }}>{count}</p>
              <p className="text-xs uppercase tracking-wider mt-1" style={{ color: 'var(--text-muted)' }}>{sev}</p>
            </button>
          );
        })}
      </div>
    </>
  );
}

export { SEV_COLOR, SEV_BG, SEV_BORDER, SEVERITY_ORDER };
