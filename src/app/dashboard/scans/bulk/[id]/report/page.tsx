'use client';
// src/app/dashboard/scans/bulk/[id]/report/page.tsx
// Authoritative Pentoolkit V2 Bulk Scan Executive Report Page (System Health Style)

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Layers3, AlertTriangle, ArrowLeft, RefreshCw, FileText } from 'lucide-react';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import { Finding, findingsAPI } from '@/features/findings/services/findings.service';
import FindingDetailModal from '@/components/findings/FindingDetailModal';
import { BulkReportHeader, BulkReport } from './bulk-report-header';
import { BulkReportFindings, TargetSummary } from './bulk-report-findings';
import { FeatureGate } from '@/features/entitlements/components/FeatureGate';
import { extractApiError } from '@/lib/utils/api-error';

const SEVERITY_WEIGHT: Record<string, number> = { critical: 5, high: 4, medium: 3, low: 2, info: 1 };

export default function BulkScanReportPage() {
  const params = useParams();
  const bulkId = params.id as string;

  useSetBreadcrumb(bulkId, 'Bulk Scan Report');

  return (
    <FeatureGate
      feature="bulk_scans"
      featureName="Bulk Scan Report"
      description="View executive vulnerability report and aggregated telemetry across targets."
      requiredTier="pro"
    >
      <BulkScanReportContent bulkId={bulkId} />
    </FeatureGate>
  );
}

function BulkScanReportContent({ bulkId }: { bulkId: string }) {
  const [report, setReport] = useState<BulkReport | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);

  const [severityFilter, setSeverityFilter] = useState('all');
  const [targetFilter, setTargetFilter] = useState('all');
  const [toolFilter, setToolFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'severity' | 'target' | 'tool'>('severity');

  const fetchReport = useCallback(async () => {
    try {
      const [rRes, fRes] = await Promise.all([
        bulkScansAPI.getById(bulkId, 200),
        bulkScansAPI.getFindings(bulkId, { limit: 500 }),
      ]);
      setReport(rRes as unknown as BulkReport);
      setFindings(fRes.items || []);
    } catch {
      // silently handle
    } finally {
      setLoading(false);
    }
  }, [bulkId]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const targetSummaries = useMemo((): TargetSummary[] => {
    if (!report) return [];
    const byTarget: Record<string, TargetSummary> = {};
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
    for (const f of findings) {
      const t = (f as any).target ?? '';
      if (!t) continue;
      if (!byTarget[t]) {
        byTarget[t] = { target: t, scanId: '', status: 'unknown', findingsCount: 0, bySeverity: {} };
      }
      byTarget[t].findingsCount++;
      const s = (f.severity || 'info').toLowerCase();
      byTarget[t].bySeverity[s] = (byTarget[t].bySeverity[s] ?? 0) + 1;
    }
    return Object.values(byTarget).sort((a, b) => b.findingsCount - a.findingsCount);
  }, [report, findings]);

  const globalSeverityCounts = useMemo(() => {
    return findings.reduce((acc, f) => {
      const s = (f.severity || 'info').toLowerCase();
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }, [findings]);

  const filteredFindings = useMemo(() => {
    return findings
      .filter((f) => {
        if (severityFilter !== 'all' && (f.severity || '').toLowerCase() !== severityFilter.toLowerCase())
          return false;
        if (targetFilter !== 'all' && (f as any).target !== targetFilter) return false;
        if (toolFilter !== 'all' && f.tool !== toolFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const sA = (a.severity || 'info').toLowerCase();
        const sB = (b.severity || 'info').toLowerCase();
        if (sortBy === 'severity') return (SEVERITY_WEIGHT[sB] ?? 0) - (SEVERITY_WEIGHT[sA] ?? 0);
        if (sortBy === 'target') return ((a as any).target ?? '').localeCompare((b as any).target ?? '');
        if (sortBy === 'tool') return (a.tool || '').localeCompare(b.tool || '');
        return 0;
      });
  }, [findings, severityFilter, targetFilter, toolFilter, sortBy]);

  const allTargets = useMemo(
    () => [...new Set(findings.map((f) => (f as any).target ?? '').filter(Boolean))],
    [findings]
  );
  const allTools = useMemo(() => [...new Set(findings.map((f) => f.tool))], [findings]);

  const handleStatusChange = async (id: string, status: Finding['status']) => {
    try {
      const updated = await findingsAPI.update(id, { status });
      setFindings((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
      if (selectedFinding?.id === id) {
        setSelectedFinding((prev) => (prev ? { ...prev, status } : null));
      }
      return { success: true };
    } catch (err: unknown) {
      return { success: false, error: extractApiError(err, 'Failed to update finding status') };
    }
  };

  if (loading) {
    return (
      <SkeletonContainer label="Loading bulk scan report" className="flex flex-col gap-6 w-full pb-24">
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <Skeleton width={220} height={22} />
              <Skeleton width={160} height={12} />
            </div>
            <Skeleton width={110} height={34} radius={10} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} width="100%" height={48} radius={10} />
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} width="100%" height={44} radius={8} />
          ))}
        </div>
      </SkeletonContainer>
    );
  }

  if (!report) {
    return (
      <div className="p-8 sm:p-12 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col items-center justify-center text-center max-w-md mx-auto my-12">
        <div className="size-12 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center mb-4">
          <AlertTriangle size={24} />
        </div>
        <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">Report Not Found</h2>
        <p className="text-xs text-[var(--text-muted)] mt-1 mb-5">
          The requested bulk scan report could not be located.
        </p>
        <Link
          href="/dashboard/scans"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl text-white bg-indigo-600 hover:bg-indigo-500 transition-all shadow-2xs no-underline"
        >
          <ArrowLeft size={13} />
          <span>Back to Scans</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 w-full pb-24">
      <BulkReportHeader
        bulkId={bulkId}
        report={report}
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
        targetFilter={targetFilter}
        toolFilter={toolFilter}
        sortBy={sortBy}
        allTargets={allTargets}
        allTools={allTools}
        onTargetFilter={setTargetFilter}
        onToolFilter={setToolFilter}
        onSortBy={setSortBy}
        onClearFilters={() => {
          setSeverityFilter('all');
          setTargetFilter('all');
          setToolFilter('all');
        }}
        onSelectFinding={setSelectedFinding}
      />

      {selectedFinding && (
        <FindingDetailModal
          finding={selectedFinding}
          onClose={() => setSelectedFinding(null)}
          onStatusChange={handleStatusChange}
          findingsList={findings}
          onNavigateFinding={setSelectedFinding}
        />
      )}
    </div>
  );
}
