'use client';
// src/features/reports/components/ReportQuickPreviewDrawer.tsx
// Quick-Preview Drawer (Side-sheet) for Pentoolkit V2 Reports

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ExternalLink,
  Share2,
  Clock,
  Loader2,
  ChevronRight,
  FileCode,
  FileText,
  Table as TableIcon,
  FilePlus,
  Eye,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { relativeTime } from '@/lib/utils/time';
import { getPresetInfo } from '@/app/dashboard/reports/shared';
import { getScanReport, type ScanReportData, downloadReport } from '../services/reports.service';
import { SEVERITY_ORDER, SEVERITY_CFG, SeverityBadge } from '@/app/dashboard/reports/[id]/report-components';
import { getToolDisplayName } from '@/lib/config/tools';
import { useToast } from '@/contexts/toast-context';
import type { ReportListItem, ReportFormat } from '../types';

interface ReportQuickPreviewDrawerProps {
  reportItem: ReportListItem | null;
  onClose: () => void;
  onShare: (scanId: string) => void;
  onGenerateDeliverable?: (scanId: string) => void;
}

export function ReportQuickPreviewDrawer({
  reportItem,
  onClose,
  onShare,
  onGenerateDeliverable,
}: ReportQuickPreviewDrawerProps) {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const [mounted, setMounted] = useState(false);
  const [reportData, setReportData] = useState<ScanReportData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [downloadingFormat, setDownloadingFormat] = useState<ReportFormat | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!reportItem) {
      setReportData(null);
      setFetchError(null);
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    setFetchError(null);

    getScanReport(reportItem.scan_id)
      .then((data) => {
        if (isMounted) setReportData(data);
      })
      .catch((err: unknown) => {
        if (isMounted) {
          const e = err as { message?: string };
          setFetchError(e?.message || 'Unable to load report telemetry.');
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [reportItem]);

  // Handle escape key and body scroll lock
  useEffect(() => {
    if (!reportItem) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [reportItem, onClose]);

  if (!reportItem) return null;

  const preset = getPresetInfo(reportItem.scan_type ?? undefined, []);
  const generatedAt =
    reportItem.latest_ready_report?.completed_at ||
    reportItem.report.completed_at ||
    reportItem.report.created_at;

  const totalFindings = reportItem.findings_count;
  const sev = reportItem.severity;

  const handleDownload = async (fmt: ReportFormat) => {
    setDownloadingFormat(fmt);
    try {
      const target = reportItem.target?.display_name;
      const date =
        reportItem.latest_ready_report?.completed_at ||
        reportItem.report.completed_at ||
        reportItem.report.created_at;
      await downloadReport(reportItem.scan_id, fmt, null, target, date);
      success(`${fmt.toUpperCase()} report downloaded`);
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string }; message?: string };
      toastError(e?.error?.detail ?? e?.message ?? 'Download failed');
    } finally {
      setDownloadingFormat(null);
    }
  };

  // Priority sorting: critical > high > medium > low > info
  const SEVERITY_WEIGHT: Record<string, number> = {
    critical: 5,
    high: 4,
    medium: 3,
    low: 2,
    info: 1,
  };

  const prioritizedFindings = (reportData?.findings || [])
    .slice()
    .sort((a, b) => {
      const wA = SEVERITY_WEIGHT[a.severity?.toLowerCase() || ''] || 0;
      const wB = SEVERITY_WEIGHT[b.severity?.toLowerCase() || ''] || 0;
      return wB - wA;
    });

  const topCriticalFindings = prioritizedFindings.slice(0, 3);

  // Executive summary synthesis if not already provided
  const criticalAndHigh = (sev.critical || 0) + (sev.high || 0);
  const summarySnippet =
    totalFindings === 0
      ? 'Automated security assessment verified zero active security vulnerabilities. System baseline complies with standard security policies.'
      : criticalAndHigh > 0
      ? `Security scan detected ${totalFindings} total findings, including ${sev.critical || 0} critical and ${sev.high || 0} high severity risks requiring immediate remediation.`
      : `Security scan concluded with ${totalFindings} moderate/informational findings. No critical security barriers detected.`;

  const hasUsableArtifact =
    reportItem.latest_ready_report != null ||
    reportItem.available_formats.length > 0 ||
    reportItem.latest_status === 'READY';

  const isPdfAvailable =
    hasUsableArtifact &&
    (reportItem.available_formats.length === 0 || reportItem.available_formats.includes('pdf'));
  const isHtmlAvailable =
    hasUsableArtifact &&
    (reportItem.available_formats.length === 0 || reportItem.available_formats.includes('html'));
  const isCsvAvailable =
    hasUsableArtifact &&
    (reportItem.available_formats.length === 0 || reportItem.available_formats.includes('csv'));

  if (!mounted || typeof document === 'undefined') return null;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Report quick preview"
      className="fixed inset-0 z-[1000] flex items-center justify-center p-3 sm:p-6 md:p-8 bg-black/45 dark:bg-black/60 backdrop-blur-xs animate-fadeIn overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-default)] rounded-2xl shadow-2xl flex flex-col justify-between my-auto overflow-hidden transition-all"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-start justify-between gap-4 bg-[var(--bg-card)] shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold font-mono uppercase bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-2xs">
                <Eye size={11} className="text-indigo-400" />
                <span>{preset.label}</span>
              </span>
              <span className="text-[11px] text-[var(--text-muted)] font-mono">
                {reportItem.scan_id.slice(0, 12)}…
              </span>
            </div>
            <h2 className="text-base font-bold text-[var(--text-primary)] m-0 truncate">
              {reportItem.target.display_name}
            </h2>
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] pt-0.5">
              <Clock size={12} className="text-[var(--text-faint)]" />
              <span>Generated {generatedAt ? relativeTime(generatedAt) : 'recently'}</span>
              <span>•</span>
              <span className="capitalize text-[var(--text-secondary)] font-medium">
                {reportItem.latest_status.toLowerCase()}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => router.push(`/dashboard/reports/${reportItem.scan_id}`)}
              title="Open full report page"
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] transition-colors cursor-pointer"
            >
              <ExternalLink size={14} />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close dialog"
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] transition-colors cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Content */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5 bg-[var(--bg-card)]">
          {/* Executive Summary Snippet */}
          <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-xs space-y-2">
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-indigo-500 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Executive Summary Snippet
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0 font-normal">
              {summarySnippet}
            </p>
          </div>

          {/* Severity Breakdown Bar */}
          <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Severity Bar
              </span>
              <span className="text-xs font-mono font-bold text-[var(--text-primary)]">
                {totalFindings} Findings
              </span>
            </div>

            <div className="w-full h-2 rounded-full overflow-hidden bg-[var(--bg-card)] flex">
              {SEVERITY_ORDER.map((s) => {
                const count = sev[s] || 0;
                const pct = totalFindings > 0 ? (count / totalFindings) * 100 : 0;
                if (pct === 0) return null;
                return (
                  <div
                    key={s}
                    style={{ width: `${pct}%`, backgroundColor: SEVERITY_CFG[s].color }}
                    title={`${s}: ${count}`}
                  />
                );
              })}
            </div>

            <div className="grid grid-cols-5 gap-1.5 pt-0.5">
              {SEVERITY_ORDER.map((s) => {
                const count = sev[s] || 0;
                const cfg = SEVERITY_CFG[s];
                return (
                  <div key={s} className="text-center p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-2xs">
                    <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: cfg.color }}>
                      {cfg.label.slice(0, 4)}
                    </div>
                    <div className="text-xs font-mono font-bold text-[var(--text-primary)] mt-0.5">
                      {count}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Deliverables Bar */}
          <div className="space-y-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Quick Deliverables
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                disabled={!isPdfAvailable || downloadingFormat === 'pdf'}
                onClick={() => handleDownload('pdf')}
                title={isPdfAvailable ? '1-Click Download PDF Report' : 'PDF deliverable not available or pending'}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-bold bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 dark:text-amber-400 border border-amber-500/25 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
              >
                {downloadingFormat === 'pdf' ? (
                  <Loader2 size={13} className="animate-spin text-amber-400" />
                ) : (
                  <FileText size={13} className="text-amber-400" />
                )}
                <span>↓ PDF</span>
              </button>

              <button
                type="button"
                disabled={!isHtmlAvailable || downloadingFormat === 'html'}
                onClick={() => handleDownload('html')}
                title={isHtmlAvailable ? 'Download Interactive HTML View' : 'HTML deliverable not available or pending'}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-bold bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/25 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
              >
                {downloadingFormat === 'html' ? (
                  <Loader2 size={13} className="animate-spin text-indigo-400" />
                ) : (
                  <FileCode size={13} className="text-indigo-400" />
                )}
                <span>HTML</span>
              </button>

              <button
                type="button"
                disabled={!isCsvAvailable || downloadingFormat === 'csv'}
                onClick={() => handleDownload('csv')}
                title={isCsvAvailable ? 'Download CSV Findings Table' : 'CSV deliverable not available or pending'}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/25 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
              >
                {downloadingFormat === 'csv' ? (
                  <Loader2 size={13} className="animate-spin text-emerald-400" />
                ) : (
                  <TableIcon size={13} className="text-emerald-400" />
                )}
                <span>CSV</span>
              </button>

              <button
                type="button"
                disabled={!hasUsableArtifact}
                onClick={() => onShare(reportItem.scan_id)}
                title={hasUsableArtifact ? 'Generate and copy branded short link' : 'Report must be ready before sharing'}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
              >
                <Share2 size={13} className="text-indigo-400" />
                <span>Share Link</span>
              </button>

              {onGenerateDeliverable && (
                <button
                  type="button"
                  onClick={() => onGenerateDeliverable(reportItem.scan_id)}
                  title="Generate or customize a new deliverable package for this scan"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-bold bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/25 transition-colors cursor-pointer shadow-2xs"
                >
                  <FilePlus size={13} strokeWidth={2.2} />
                  <span>Generate New</span>
                </button>
              )}
            </div>
          </div>

          {/* Top 3 Critical Vulnerabilities Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Top 3 Critical Vulnerabilities
              </span>
              {reportData && totalFindings > 3 && (
                <button
                  type="button"
                  onClick={() => router.push(`/dashboard/reports/${reportItem.scan_id}`)}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-medium inline-flex items-center gap-0.5 cursor-pointer bg-transparent border-none p-0"
                >
                  <span>View all {totalFindings}</span>
                  <ChevronRight size={13} />
                </button>
              )}
            </div>

            {isLoading ? (
              <div className="p-8 flex flex-col items-center justify-center gap-2 text-center text-xs text-[var(--text-muted)] rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <Loader2 size={20} className="animate-spin text-indigo-500" />
                <span>Loading finding telemetry…</span>
              </div>
            ) : fetchError ? (
              <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center text-xs text-amber-500 dark:text-amber-400">
                <span>{fetchError} Full findings remain accessible on the details page.</span>
              </div>
            ) : topCriticalFindings.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center text-xs text-[var(--text-muted)]">
                No active security findings in this deliverable.
              </div>
            ) : (
              <div className="space-y-2.5">
                {topCriticalFindings.map((f) => (
                  <div
                    key={f.id}
                    className="p-3.5 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] transition-colors space-y-1.5 shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <SeverityBadge severity={f.severity} />
                        {f.cwe_id && (
                          <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                            {f.cwe_id}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-indigo-400 font-medium">
                        {getToolDisplayName(f.tool)}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-[var(--text-primary)] m-0 leading-snug">
                      {f.title}
                    </h4>

                    {f.description && (
                      <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 m-0">
                        {f.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition cursor-pointer shadow-2xs"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => router.push(`/dashboard/reports/${reportItem.scan_id}`)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] transition cursor-pointer shadow-md shadow-indigo-500/20"
          >
            <span>Full Assessment Details</span>
            <ChevronRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
