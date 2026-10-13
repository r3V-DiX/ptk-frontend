'use client';
// src/app/dashboard/reports/[id]/page.tsx
// Authoritative Pentoolkit V2 Report Detail Page Coordinator

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/contexts/toast-context';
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
      const errObj = err as { message?: string; error?: { detail?: string } };
      toastError(errObj?.error?.detail ?? errObj?.message ?? `Failed to export ${format.toUpperCase()}`);
    } finally {
      setDownloading((prev) => ({ ...prev, [key]: false }));
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-32 gap-3 text-center">
        <Loader2 size={32} className="animate-spin text-indigo-500" />
        <span className="text-xs sm:text-sm text-[var(--text-muted)] font-medium">
          Loading comprehensive assessment…
        </span>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="p-6 space-y-6 max-w-4xl mx-auto">
        <button
          type="button"
          onClick={() => router.push('/dashboard/reports')}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer bg-transparent border-none p-0"
        >
          <ArrowLeft size={16} />
          <span>Back to Reports</span>
        </button>
        <div className="p-12 rounded-2xl bg-[var(--bg-card)] border border-rose-500/30 flex flex-col items-center justify-center text-center gap-4 shadow-xs">
          <div className="size-12 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center shadow-xs">
            <AlertTriangle size={24} />
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)] m-0 mb-1">
              {error ?? 'Report unavailable'}
            </h3>
            <p className="text-xs text-[var(--text-muted)] m-0">
              The requested scan deliverable could not be retrieved from storage.
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push('/dashboard/reports')}
            className="mt-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold shadow-md shadow-indigo-500/20 cursor-pointer"
          >
            Return to Reports
          </button>
        </div>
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
