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

import { TableRow, TableCell } from '@/components/ui/Table';
import { relativeTime, formatDateTime } from '@/lib/utils/time';
import { getAssessmentTitle, getPresetInfo, TYPE_BADGE } from '@/app/dashboard/reports/shared';
import { ReportSeverityBreakdown } from './ReportSeverityBreakdown';
import { ReportStatusBadge } from './ReportStatusBadge';
import { ReportActionsMenu } from './ReportActionsMenu';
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
  downloadingKeys: Record<string, boolean>;
}

export function ReportsTableRow({ item, onView, onDownload, downloadingKeys }: ReportsTableRowProps) {
  // The one rule that governs View/Download availability everywhere in
  // this row: a usable artifact exists iff latest_ready_report is present
  // — never latest_status === 'READY'. A failed regeneration over an
  // older READY report must still expose that older artifact (Chunk 2A
  // "failed regeneration" semantics); a first-ever RUNNING/QUEUED attempt
  // with no prior READY report must not.
  const hasUsableArtifact = item.latest_ready_report != null;
  const artifactId = item.latest_ready_report?.id ?? item.report.id;
  const defaultFormat = item.latest_ready_report?.format;

  const preset = getPresetInfo(item.scan_type ?? undefined, []);
  const title = getAssessmentTitle(item.scan_type ?? undefined, [], false);
  const sourceCfg = TYPE_BADGE[item.source === 'scheduled' ? 'scheduled' : 'single'];

  const generatedAt = getGeneratedTimestamp(item);

  const downloadingFormats = item.available_formats.filter(
    (f) => downloadingKeys[`${item.scan_id}-${f}`]
  );

  return (
    <TableRow className="cursor-pointer" onClick={() => hasUsableArtifact && onView(item.scan_id)}>
      {/* Report */}
      <TableCell className="min-w-[200px]">
        <div className="font-semibold text-[var(--text-primary)] truncate max-w-[240px]">{title}</div>
        <div className="text-[11px] text-[var(--text-muted)] font-mono mt-0.5 flex items-center gap-1.5">
          <span className="truncate">{artifactId}</span>
          {defaultFormat && (
            <span className="uppercase shrink-0 text-[10px] font-bold text-[var(--text-faint)]">
              · {defaultFormat}
            </span>
          )}
        </div>
      </TableCell>

      {/* Target / Scan */}
      <TableCell className="min-w-[180px]">
        <div className="font-mono font-semibold text-[13px] text-[var(--text-primary)] truncate max-w-[220px]">
          {item.target.display_name}
        </div>
        <div className="text-[11px] text-[var(--text-muted)] mt-0.5 flex items-center gap-1.5 flex-wrap">
          <span
            className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold"
            style={{ color: sourceCfg.color, backgroundColor: sourceCfg.bg, border: `1px solid ${sourceCfg.border}` }}
          >
            {sourceCfg.label}
          </span>
          <span className="font-mono truncate">{item.scan_id}</span>
        </div>
      </TableCell>

      {/* Type */}
      <TableCell className="min-w-[90px]">
        <span className="text-xs font-medium" style={{ color: preset.color }}>
          {preset.label}
        </span>
      </TableCell>

      {/* Findings */}
      <TableCell className="text-right font-mono text-xs font-bold text-[var(--text-primary)] min-w-[60px]">
        {item.findings_count.toLocaleString()}
      </TableCell>

      {/* Severity */}
      <TableCell className="min-w-[160px]">
        <ReportSeverityBreakdown severity={item.severity} />
      </TableCell>

      {/* Generated */}
      <TableCell className="min-w-[100px]" title={generatedAt ? formatDateTime(generatedAt) : undefined}>
        <span className="text-xs text-[var(--text-secondary)]">{relativeTime(generatedAt)}</span>
      </TableCell>

      {/* Status */}
      <TableCell className="min-w-[80px]">
        <ReportStatusBadge status={item.latest_status} />
      </TableCell>

      {/* Actions */}
      <TableCell className="min-w-[110px]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={!hasUsableArtifact}
            onClick={() => onView(item.scan_id)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold bg-[var(--bg-card)] hover:bg-[var(--accent-primary)] text-[var(--text-secondary)] hover:text-white border border-[var(--border-default)] hover:border-[var(--accent-primary)] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[var(--bg-card)] disabled:hover:text-[var(--text-secondary)] whitespace-nowrap"
          >
            View
          </button>
          <ReportActionsMenu
            scanId={item.scan_id}
            availableFormats={item.available_formats}
            canView={hasUsableArtifact}
            onView={() => onView(item.scan_id)}
            onDownload={(fmt) => onDownload(item.scan_id, fmt)}
            downloadingFormats={downloadingFormats}
          />
        </div>
      </TableCell>
    </TableRow>
  );
}
