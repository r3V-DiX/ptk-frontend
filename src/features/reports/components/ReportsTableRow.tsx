'use client';

/**
 * src/features/reports/components/ReportsTableRow.tsx
 *
 * One row of the new Reports table (Chunk 5). Maps a ReportListItem
 * directly to cells — status, findings count, severity breakdown,
 * available formats, and the latest-attempt/latest-ready-report split all
 * come straight from the backend (GET /api/v2/reports). Nothing here
 * recomputes deduplication, artifact status, or severity counts from scan
 * data; that would reintroduce the exact double-counting/staleness risk
 * the new backend endpoint exists to avoid (see the Chunk 2A/2B reports).
 */

import { Globe, Eye, Download, Loader2, FileText, FileCode, Table as TableIcon } from 'lucide-react';
import { TableRow, TableCell } from '@/components/ui/Table';
import { relativeTime, formatDateTime } from '@/lib/utils/time';
import { getPresetInfo } from '@/app/dashboard/reports/shared';
import { ReportSeverityBreakdown } from './ReportSeverityBreakdown';
import { StatusBadge } from '@/components/ui/status/StatusBadge';
import { ReportActionsMenu } from './ReportActionsMenu';
import { REPORT_COLUMN_CLASSES } from './ReportsTable';
import type { ReportListItem, ReportFormat } from '../types';

/**
 * Generated-timestamp fallback chain (deliberate, not incidental):
 *   1. latest_ready_report.completed_at — for a READY artifact, "generated"
 *      means "successfully completed", which is exactly this field.
 *   2. report.completed_at — the latest attempt reached a terminal state
 *      (FAILED/BLOCKED) without ever producing a READY artifact; this is
 *      when that attempt ended, more meaningful than showing nothing.
 *   3. report.created_at — the latest attempt is still QUEUED/RUNNING (no
 *      completed_at exists yet); this is when it was queued/started.
 */
function getGeneratedTimestamp(item: ReportListItem): string | null {
  if (item.latest_ready_report?.completed_at) return item.latest_ready_report.completed_at;
  if (item.report.completed_at) return item.report.completed_at;
  return item.report.created_at ?? null;
}

export interface ReportsTableRowProps {
  item: ReportListItem;
  onView: (scanId: string) => void;
  onDownload: (scanId: string, format: ReportFormat) => void;
  onShare?: (scanId: string) => void;
  onQuickPreview?: (item: ReportListItem) => void;
  onGenerateDeliverable?: (scanId: string) => void;
  downloadingKeys: Record<string, boolean>;
}

export function ReportsTableRow({
  item,
  onView,
  onDownload,
  onShare,
  onQuickPreview,
  onGenerateDeliverable,
  downloadingKeys,
}: ReportsTableRowProps) {
  // The one rule that governs View/Download availability everywhere in
  // this row: a usable artifact exists iff latest_ready_report is present
  // — never latest_status === 'READY'. A failed regeneration over an
  // older READY report must still expose that older artifact (Chunk 2A
  // "failed regeneration" semantics); a first-ever RUNNING/QUEUED attempt
  // with no prior READY report must not.
  const hasUsableArtifact = item.latest_ready_report != null;
  const preset = getPresetInfo(item.scan_type ?? undefined, []);
  const sourceLabel = item.source === 'scheduled' ? 'Scheduled' : 'Single Scan';
  const generatedAt = getGeneratedTimestamp(item);

  const downloadingFormats = item.available_formats.filter(
    (f) => downloadingKeys[`${item.scan_id}-${f}`]
  );

  return (
    <TableRow
      tabIndex={hasUsableArtifact ? 0 : undefined}
      onKeyDown={(e) => {
        if (hasUsableArtifact && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onView(item.scan_id);
        }
      }}
      className={`transition-colors duration-150 ease-out group ${
        hasUsableArtifact
          ? 'cursor-pointer hover:bg-[var(--bg-hover)]/70 focus-visible:bg-[var(--bg-hover)] focus-visible:outline-none'
          : 'hover:bg-[var(--bg-elevated)]/40'
      }`}
      onClick={() => hasUsableArtifact && onView(item.scan_id)}
    >
      {/* Target / Assessment (Primary Identity with Globe Icon & Timestamp) */}
      <TableCell className={`py-3 px-4 sm:px-5 ${REPORT_COLUMN_CLASSES.target}`}>
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] flex items-center justify-center shrink-0 shadow-2xs group-hover:border-indigo-500/30 group-hover:text-indigo-400 transition-colors">
            <Globe size={15} strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <div className="font-sans font-semibold text-[13.5px] sm:text-sm text-[var(--text-primary)] group-hover:text-indigo-400 transition-colors duration-150 truncate max-w-[270px]">
              {item.target.display_name}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5 flex items-center gap-1.5 truncate">
              <span className="font-medium text-[var(--text-secondary)]">{preset.label}</span>
              <span className="text-[var(--text-faint)]">&bull;</span>
              <span className={item.source === 'scheduled' ? 'text-indigo-400 font-medium' : 'text-[var(--text-muted)]'}>
                {sourceLabel}
              </span>
              {generatedAt && (
                <>
                  <span className="text-[var(--text-faint)]">&bull;</span>
                  <span title={formatDateTime(generatedAt)} className="text-[var(--text-muted)]">
                    {relativeTime(generatedAt)}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </TableCell>

      {/* Findings */}
      <TableCell className={`py-2.5 px-4 font-mono text-[13px] font-semibold text-[var(--text-primary)] ${REPORT_COLUMN_CLASSES.findings}`}>
        {item.findings_count.toLocaleString()}
      </TableCell>

      {/* Severity */}
      <TableCell className={`py-2.5 px-4 ${REPORT_COLUMN_CLASSES.severity}`}>
        <ReportSeverityBreakdown severity={item.severity} />
      </TableCell>

      {/* Artifacts (Interactive 1-Click Format Badges) */}
      <TableCell className={`py-2.5 px-4 ${REPORT_COLUMN_CLASSES.artifacts}`} onClick={(e) => e.stopPropagation()}>
        {item.available_formats.length > 0 ? (
          <div className="flex items-center gap-1.5 flex-wrap">
            {item.available_formats.map((fmt) => {
              const busy = Boolean(downloadingKeys[`${item.scan_id}-${fmt}`]);
              const isPdf = fmt === 'pdf';
              const isHtml = fmt === 'html';
              const isCsv = fmt === 'csv';

              const badgeColorClass = isPdf
                ? 'bg-amber-500/10 text-amber-500 dark:text-amber-400 border-amber-500/25 hover:bg-amber-500/20'
                : isHtml
                ? 'bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 border-indigo-500/25 hover:bg-indigo-500/20'
                : isCsv
                ? 'bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/20'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-default)] hover:bg-[var(--bg-hover)]';

              return (
                <button
                  key={fmt}
                  type="button"
                  disabled={busy}
                  onClick={() => onDownload(item.scan_id, fmt)}
                  title={`Download ${fmt.toUpperCase()} report deliverable`}
                  aria-label={`Download ${fmt.toUpperCase()} deliverable`}
                  className={`inline-flex items-center gap-1 h-6 px-2 rounded-md text-[10px] font-bold font-mono border transition-all cursor-pointer shadow-2xs uppercase ${badgeColorClass} disabled:opacity-50`}
                >
                  {busy ? (
                    <Loader2 size={10} className="animate-spin" />
                  ) : isPdf ? (
                    <FileText size={10} strokeWidth={2.5} />
                  ) : isHtml ? (
                    <FileCode size={10} strokeWidth={2.5} />
                  ) : isCsv ? (
                    <TableIcon size={10} strokeWidth={2.5} />
                  ) : (
                    <Download size={10} strokeWidth={2.5} />
                  )}
                  <span>{fmt}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <span className="text-[11px] text-[var(--text-muted)] italic">
            {hasUsableArtifact ? 'Ready' : 'Pending…'}
          </span>
        )}
      </TableCell>

      {/* Status */}
      <TableCell className={`py-2.5 px-4 ${REPORT_COLUMN_CLASSES.status}`}>
        <StatusBadge status={item.latest_status} />
      </TableCell>

      {/* Actions */}
      <TableCell className={`py-2.5 px-4 ${REPORT_COLUMN_CLASSES.actions}`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-end gap-1.5">
          {/* Quick Preview Eye Button */}
          {onQuickPreview && (
            <button
              type="button"
              disabled={!hasUsableArtifact}
              onClick={() => onQuickPreview(item)}
              title="Quick Peek preview: view executive summary & top findings"
              aria-label="Quick peek preview of report"
              className="inline-flex items-center justify-center size-8 rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-[var(--border-default)] hover:border-[var(--border-strong)] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
            >
              <Eye size={14} aria-hidden="true" />
            </button>
          )}

          {/* 1-Click PDF Download Button */}
          {(() => {
            const isPdfBusy = Boolean(downloadingKeys[`${item.scan_id}-pdf`]);
            const isPdfReady =
              hasUsableArtifact &&
              (item.available_formats.length === 0 || item.available_formats.includes('pdf'));

            return (
              <button
                type="button"
                disabled={!isPdfReady || isPdfBusy}
                onClick={() => onDownload(item.scan_id, 'pdf')}
                title={
                  !hasUsableArtifact
                    ? 'Report deliverable pending or generating'
                    : !isPdfReady
                    ? 'PDF format not generated for this assessment'
                    : '1-Click Download PDF Deliverable'
                }
                aria-label="1-Click Download PDF Deliverable"
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-bold bg-[var(--bg-card)] hover:bg-amber-500/10 text-amber-500 dark:text-amber-400 border border-[var(--border-default)] hover:border-amber-500/30 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
              >
                {isPdfBusy ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <FileText size={12} strokeWidth={2.5} />
                )}
                <span>↓ PDF</span>
              </button>
            );
          })()}

          {/* View Report Details */}
          <button
            type="button"
            disabled={!hasUsableArtifact}
            onClick={() => onView(item.scan_id)}
            className="inline-flex items-center justify-center h-8 px-3 rounded-lg text-xs font-semibold bg-[var(--bg-card)] hover:bg-[var(--accent-primary)] group-hover:border-[var(--accent-border)] text-[var(--text-secondary)] hover:text-white border border-[var(--border-default)] hover:border-[var(--accent-primary)] transition-all duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[var(--bg-card)] disabled:hover:text-[var(--text-secondary)] whitespace-nowrap shadow-2xs"
          >
            View
          </button>

          {/* More actions: other formats, copy link, share, generate deliverable */}
          <ReportActionsMenu
            scanId={item.scan_id}
            availableFormats={item.available_formats}
            canView={hasUsableArtifact}
            onView={() => onView(item.scan_id)}
            onDownload={(fmt) => onDownload(item.scan_id, fmt)}
            onShare={onShare ? () => onShare(item.scan_id) : undefined}
            onGenerateDeliverable={
              onGenerateDeliverable ? () => onGenerateDeliverable(item.scan_id) : undefined
            }
            downloadingFormats={downloadingFormats}
          />
        </div>
      </TableCell>
    </TableRow>
  );
}
