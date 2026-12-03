'use client';
// src/app/dashboard/reports/[id]/page.tsx
// Authoritative Pentoolkit V2 Report Detail Page Coordinator

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import ScanInsightsCard from '@/components/scans/ScanInsightsCard';
import {
  getScanReport,
  downloadReport,
  type ScanReportData,
} from '@/features/reports/services/reports.service';
import { ShareReportModal } from '@/features/reports/components/ShareReportModal';
import { RawOutputViewer } from './report-components';
import { ReportDetailHeader } from './report-detail-header';
import { ReportDetailTargetIntel } from './report-detail-target-intel';
import { ReportDetailSeverity } from './report-detail-severity';
import { ReportDetailOverview } from './report-detail-overview';
import { ReportDetailFindings } from './report-detail-findings';

export default function ReportDetailPage() {
  const params = useParams();
  const router = useRouter();
  const scanId = params.id as string;
  const { success, error: toastError } = useToast();

  const [report, setReport] = useState<ScanReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState<'overview' | 'findings' | 'raw' | 'ai'>('overview');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setReport(await getScanReport(scanId));
    } catch (err: unknown) {
      const e = err as { error?: { status_code?: number; detail?: string }; message?: string };
      const status = e?.error?.status_code;
      setError(
        status === 404
          ? 'Scan report not found.'
          : status === 400
          ? 'Scan is not completed yet.'
          : status === 403
          ? 'Not authorized to view report.'
          : e?.error?.detail ?? e?.message ?? 'Failed to load report.'
      );
    } finally {
      setLoading(false);
    }
  }, [scanId]);

  useEffect(() => {
    if (scanId && (scanId.startsWith('bulk_') || scanId.startsWith('bulk:'))) {
      const cleanId = scanId.replace(/^bulk:/, '');
      router.replace(`/dashboard/reports/bulk/${cleanId}`);
      return;
    }
    fetchReport();
  }, [scanId, router, fetchReport]);

  const handleDownload = async (
    e: React.MouseEvent,
    sid: string,
    format: 'html' | 'pdf' | 'docx' | 'csv' | 'json'
  ) => {
    e.stopPropagation();
    const key = `${sid}-${format}`;
    setDownloading((prev) => ({ ...prev, [key]: true }));
    try {
      await downloadReport(
        sid,
        format,
        report?.report_url,
        report?.target,
        report?.completed_at || report?.created_at
      );
      success(`${format.toUpperCase()} report downloaded`);
    } catch (err: unknown) {
      toastError(extractApiError(err, `Failed to export ${format.toUpperCase()}`));
    } finally {
      setDownloading((prev) => ({ ...prev, [key]: false }));
    }
  };

  if (loading) {
    return (
      <SkeletonContainer
        label="Loading report"
        className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-24"
      >
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <Skeleton width={220} height={22} />
              <Skeleton width={160} height={12} />
            </div>
            <div className="flex gap-2">
              <Skeleton width={92} height={34} radius={8} />
              <Skeleton width={92} height={34} radius={8} />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            {[110, 140, 120, 110].map((w, i) => (
              <Skeleton key={i} width={w} height={32} radius={8} />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-3">
              <Skeleton width={90} height={11} />
              <Skeleton width={56} height={28} />
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} width="100%" height={42} radius={8} />
          ))}
        </div>
      </SkeletonContainer>
    );
  }

  if (error || !report) {
    return (
      <div className="p-6 space-y-4 max-w-2xl mx-auto">
        <button
          type="button"
          onClick={() => router.push('/dashboard/reports')}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer bg-transparent border-none p-0"
        >
          <ArrowLeft size={16} />
          <span>Back to Reports</span>
        </button>
        <ErrorRetryBanner
          error={error ?? 'Report unavailable.'}
          title="Failed to load report"
          onRetry={fetchReport}
        />
      </div>
    );
  }

  const {
    target,
    tools,
    status,
    preset,
    scan_mode,
    started_at,
    completed_at,
    severity_counts,
    findings_by_tool,
    findings,
    tool_raw_outputs,
  } = report;

  const totalFindings = findings?.length ?? 0;
  const toolRawOutputs = tool_raw_outputs ?? {};
  const rawCount = Object.values(toolRawOutputs).filter((r) => r?.trim()).length;

  const TABS = [
    { key: 'overview' as const, label: 'Executive Overview' },
    { key: 'findings' as const, label: `Findings & Vulnerabilities (${totalFindings})` },
    { key: 'raw' as const, label: `Raw Engine Logs${rawCount > 0 ? ` (${rawCount})` : ''}` },
    { key: 'ai' as const, label: 'AI Security Insights' },
  ];

  return (
    <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-24 animate-fadeUp">
      {/* 1. Hero Header Card */}
      <ReportDetailHeader
        scanId={scanId}
        target={target ?? 'Target Assessment'}
        tools={tools ?? []}
        status={status ?? 'Ready'}
        completedAt={completed_at}
        totalFindings={totalFindings}
        downloading={downloading}
        onDownload={handleDownload}
        onShare={() => setIsShareModalOpen(true)}
      />

      {/* 2. Target Security Profile & Posture Intel */}
      <ReportDetailTargetIntel
        target={target ?? 'Target Assessment'}
        tools={tools ?? []}
        preset={preset}
        scanMode={scan_mode}
        totalFindings={totalFindings}
        criticalCount={severity_counts?.critical ?? 0}
        highCount={severity_counts?.high ?? 0}
        completedAt={completed_at}
      />

      {/* 3. Interactive Severity Telemetry Cards */}
      <ReportDetailSeverity
        severityCounts={severity_counts}
        severityFilter={severityFilter}
        onSelectSeverity={(sev) => {
          setSeverityFilter(sev);
          setActiveTab('findings');
        }}
      />

      {/* 4. Tab Navigation */}
      <div className="border-b border-[var(--border-default)] overflow-x-auto">
        <div className="flex items-center gap-2 min-w-max pb-1">
          {TABS.map(({ key, label }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`px-4 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer border ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-transparent shadow-md shadow-indigo-500/20'
                    : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border-transparent'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Tab Panels */}
      {activeTab === 'overview' && (
        <ReportDetailOverview
          scanId={scanId}
          target={target}
          status={status}
          startedAt={started_at}
          completedAt={completed_at}
          totalFindings={totalFindings}
          severityCounts={severity_counts}
          findingsByTool={findings_by_tool}
        />
      )}

      {activeTab === 'findings' && (
        <ReportDetailFindings
          findings={findings ?? []}
          severityFilter={severityFilter}
          onSeverityFilterChange={setSeverityFilter}
          severityCounts={severity_counts}
          totalFindings={totalFindings}
        />
      )}

      {activeTab === 'raw' && <RawOutputViewer toolRawOutputs={toolRawOutputs} />}

      {activeTab === 'ai' && (
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        <ScanInsightsCard scanId={scanId} initialInsights={(report.ai_insights as any) ?? null} />
      )}

      {/* Share Report Modal */}
      <ShareReportModal
        isOpen={isShareModalOpen}
        scanId={scanId}
        target={report?.target}
        onClose={() => setIsShareModalOpen(false)}
      />
    </div>
  );
}
