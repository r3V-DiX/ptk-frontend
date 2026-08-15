'use client';
// src/app/dashboard/scans/bulk/[id]/report/page.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ptkClient } from '@/lib/api/client';
import { useAuth } from '@/contexts/auth-context';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import { Finding, findingsAPI } from '@/features/findings/services/findings.service';
import FindingDetailModal from '@/components/findings/FindingDetailModal';
import { BulkReportHeader, BulkReport } from './bulk-report-header';
import { BulkReportFindings, TargetSummary } from './bulk-report-findings';

const sans: React.CSSProperties = { fontFamily: 'var(--font-sans)' };

const SEVERITY_WEIGHT: Record<string, number> = { critical: 5, high: 4, medium: 3, low: 2, info: 1 };

export default function BulkScanReportPage() {
  const params = useParams();
  const bulkId = params.id as string;
  const { user, hasFeature } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  useSetBreadcrumb(bulkId, 'Bulk Scan');

  if (!isAdmin && !hasFeature('bulk_scans')) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 12, fontFamily: 'var(--font-sans)' }}>
        <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Bulk Scans not available</p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Contact your admin to enable this feature.</p>
      </div>
    );
  }

  const [report, setReport]     = useState<BulkReport | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [loading, setLoading]   = useState(true);
  const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);

  const [severityFilter, setSeverityFilter] = useState('all');
  const [targetFilter, setTargetFilter]     = useState('all');
  const [toolFilter, setToolFilter]         = useState('all');
  const [sortBy, setSortBy]                 = useState<'severity' | 'target' | 'tool'>('severity');

  const fetchReport = useCallback(async () => {
    try {
      const [rRes, fRes] = await Promise.all([
        ptkClient.get(`/api/v1/bulk-scans/${bulkId}`),
        ptkClient.get(`/api/v2/bulk-scans/${bulkId}/findings`),
      ]);
      setReport(rRes.data);
      const list = Array.isArray(fRes.data) ? fRes.data
        : Array.isArray(fRes.data?.data) ? fRes.data.data
        : Array.isArray(fRes.data?.items) ? fRes.data.items
        : Array.isArray(fRes.data?.findings) ? fRes.data.findings
        : [];
      setFindings(list);
    } catch { /* silently handle */ }
    finally { setLoading(false); }
  }, [bulkId]);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  const targetSummaries = React.useMemo((): TargetSummary[] => {
    if (!report) return [];
    const byTarget: Record<string, TargetSummary> = {};
    for (const scan of report.child_scans ?? []) {
      const sid = scan.scan_id ?? scan.id ?? '';
      byTarget[scan.target] = { target: scan.target, scanId: sid, status: scan.status, findingsCount: 0, bySeverity: {}, duration: scan.duration_seconds };
    }
    for (const f of findings) {
      const t = (f as any).target ?? '';
      if (!t) continue;
      if (!byTarget[t]) byTarget[t] = { target: t, scanId: '', status: 'unknown', findingsCount: 0, bySeverity: {} };
      byTarget[t].findingsCount++;
      byTarget[t].bySeverity[f.severity] = (byTarget[t].bySeverity[f.severity] ?? 0) + 1;
    }
    return Object.values(byTarget).sort((a, b) => b.findingsCount - a.findingsCount);
  }, [report, findings]);

  const globalSeverityCounts = findings.reduce((acc, f) => {
    acc[f.severity] = (acc[f.severity] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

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
      <div className="flex flex-col items-center justify-center py-32 gap-3" style={sans}>
        <div className="w-6 h-6 rounded-full animate-spin" style={{ borderWidth: '1px', borderStyle: 'solid', borderTopColor: 'transparent', borderRightColor:'var(--accent-primary)', borderBottomColor:'var(--accent-primary)', borderLeftColor:'var(--accent-primary)' }} />
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Loading report...</span>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="flex flex-col items-center justify-center py-32" style={sans}>
        <p className="mb-2 font-bold" style={{ color: 'var(--text-secondary)' }}>Report not found</p>
        <Link href="/dashboard/scans" className="text-xs" style={{ color:'var(--accent-primary)' }}>← Back to scans</Link>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5" style={sans}>
      <BulkReportHeader
        bulkId={bulkId} report={report}
        totalFindings={findings.length}
        globalSeverityCounts={globalSeverityCounts}
        severityFilter={severityFilter}
        onSeverityFilter={setSeverityFilter}
        filteredFindingsCount={filteredFindings.length}
        allFindings={findings}
      />

      <BulkReportFindings
        targetSummaries={targetSummaries}
        filteredFindings={filteredFindings}
        allFindings={findings}
        targetFilter={targetFilter} toolFilter={toolFilter} sortBy={sortBy}
        allTargets={allTargets} allTools={allTools}
        onTargetFilter={setTargetFilter} onToolFilter={setToolFilter}
        onSortBy={setSortBy}
        onClearFilters={() => { setSeverityFilter('all'); setTargetFilter('all'); setToolFilter('all'); }}
        onSelectFinding={setSelectedFinding}
      />

      {selectedFinding && (
        <FindingDetailModal finding={selectedFinding} onClose={() => setSelectedFinding(null)} onStatusChange={handleStatusChange} />
      )}
    </div>
  );
}
