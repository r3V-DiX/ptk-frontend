'use client';
// src/features/reports/components/ReportQuickPreviewDrawer.tsx
// Quick-Preview Drawer (Side-sheet) for Pentoolkit V2 Reports

import React, { useEffect, useState } from 'react';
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
}

export function ReportQuickPreviewDrawer({
  reportItem,
  onClose,
  onShare,
}: ReportQuickPreviewDrawerProps) {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const [reportData, setReportData] = useState<ScanReportData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [downloadingFormat, setDownloadingFormat] = useState<ReportFormat | null>(null);

  useEffect(() => {
    if (!reportItem) {
      setReportData(null);
      return;
    }

    let mounted = true;
    setIsLoading(true);

    getScanReport(reportItem.scan_id)
      .then((data) => {
        if (mounted) setReportData(data);
      })
      .catch((err) => {
        console.error('Failed to load report quick preview:', err);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [reportItem]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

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
      await downloadReport(reportItem.scan_id, fmt);
      success(`${fmt.toUpperCase()} report downloaded`);
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string }; message?: string };
      toastError(e?.error?.detail ?? e?.message ?? 'Download failed');
    } finally {
      setDownloadingFormat(null);
    }
  };

  const findingsList = reportData?.findings?.slice(0, 5) || [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Report quick preview"
      className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end transition-opacity duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-[var(--bg-card)] border-l border-[var(--border-default)] h-full shadow-2xl flex flex-col justify-between animate-slideLeft">
        {/* Drawer Header */}
        <div className="p-5 sm:p-6 border-b border-[var(--border-default)] flex items-start justify-between gap-4 bg-[var(--bg-card)] shrink-0">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono uppercase bg-[var(--bg-elevated)] text-indigo-400 border border-[var(--border-subtle)]">
                {preset.label}
              </span>
              <span className="text-[11px] text-[var(--text-muted)] font-mono">
                {reportItem.scan_id.slice(0, 12)}…
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0 truncate">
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

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => router.push(`/dashboard/reports/${reportItem.scan_id}`)}
              title="Open full report page"
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] transition-colors cursor-pointer"
            >
              <ExternalLink size={15} />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close drawer"
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] transition-colors cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Drawer Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {/* Severity Breakdown Bar */}
          <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Vulnerability Posture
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

            <div className="grid grid-cols-5 gap-1.5 pt-1">
              {SEVERITY_ORDER.map((s) => {
                const count = sev[s] || 0;
                const cfg = SEVERITY_CFG[s];
                return (
                  <div key={s} className="text-center p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]">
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

          {/* Quick Export / Actions Bar */}
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Quick Deliverables
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => onShare(reportItem.scan_id)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/25 transition-colors cursor-pointer"
              >
                <Share2 size={13} />
                <span>Share Client Link</span>
              </button>

              <button
                type="button"
                disabled={downloadingFormat === 'pdf'}
                onClick={() => handleDownload('pdf')}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer disabled:opacity-50"
              >
                {downloadingFormat === 'pdf' ? (
                  <Loader2 size={13} className="animate-spin text-amber-400" />
                ) : (
                  <FileText size={13} className="text-amber-400" />
                )}
                <span>PDF Report</span>
              </button>

              <button
                type="button"
                disabled={downloadingFormat === 'html'}
                onClick={() => handleDownload('html')}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer disabled:opacity-50"
              >
                {downloadingFormat === 'html' ? (
                  <Loader2 size={13} className="animate-spin text-indigo-400" />
                ) : (
                  <FileCode size={13} className="text-indigo-400" />
                )}
                <span>HTML View</span>
              </button>

              <button
                type="button"
                disabled={downloadingFormat === 'csv'}
                onClick={() => handleDownload('csv')}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer disabled:opacity-50"
              >
                {downloadingFormat === 'csv' ? (
                  <Loader2 size={13} className="animate-spin text-emerald-400" />
                ) : (
                  <TableIcon size={13} className="text-emerald-400" />
                )}
                <span>CSV</span>
              </button>
            </div>
          </div>

          {/* Top Vulnerabilities Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Highest Priority Findings
              </span>
              {reportData && totalFindings > 5 && (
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
              <div className="p-8 flex flex-col items-center justify-center gap-2 text-center text-xs text-[var(--text-muted)]">
                <Loader2 size={20} className="animate-spin text-indigo-500" />
                <span>Loading finding telemetry…</span>
              </div>
            ) : findingsList.length === 0 ? (
              <div className="p-6 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center text-xs text-[var(--text-muted)]">
                No active security findings in this deliverable.
              </div>
            ) : (
              <div className="space-y-2">
                {findingsList.map((f) => (
                  <div
                    key={f.id}
                    className="p-3.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] transition-colors space-y-1.5"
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
                      <span className="text-[11px] font-mono text-indigo-400">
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

        {/* Drawer Footer */}
        <div className="p-4 sm:p-5 border-t border-[var(--border-default)] bg-[var(--bg-card)] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] transition-colors cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => router.push(`/dashboard/reports/${reportItem.scan_id}`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white transition-colors cursor-pointer shadow-2xs"
          >
            <span>Open Comprehensive Report</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
