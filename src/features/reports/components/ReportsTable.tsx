'use client';

/**
 * src/features/reports/components/ReportsTable.tsx
 *
 * The new Reports table (Chunk 5) — replaces the old client-side
 * scan+bulk-scan list. Backed entirely by GET /api/v2/reports via
 * useReportsList(); server-side pagination only, via the previously
 * unused Table/Pagination primitives (src/components/ui/Table.tsx) rather
 * than hand-rolled markup — Phase 1 flagged that component as built but
 * never adopted anywhere; this is where it finally gets used.
 */

import { AlertTriangle, FileText, Play, SearchX } from 'lucide-react';
import Link from 'next/link';
import { Table, TableHeader, TableBody, TableRow, TableHead, Pagination } from '@/components/ui/Table';
import { Skeleton } from '@/components/ui/design-system/metrics';
import { ReportsTableRow } from './ReportsTableRow';
import type { ReportListItem, ReportsListPagination, ReportFormat } from '../types';

const COLUMNS = ['Target / Assessment', 'Findings', 'Severity', 'Artifacts', 'Status', 'Actions'];

export const REPORT_COLUMN_CLASSES = {
  target: 'w-[28%] min-w-[200px] text-left',
  findings: 'w-[8%] min-w-[65px] text-center',
  severity: 'w-[16%] min-w-[140px] text-left',
  artifacts: 'w-[16%] min-w-[125px] text-left',
  status: 'w-[10%] min-w-[80px] text-left',
  actions: 'w-[22%] min-w-[190px] text-right',
};

function SkeletonRow() {
  return (
    <TableRow>
      <td className={`py-2.5 px-4 ${REPORT_COLUMN_CLASSES.target}`}><Skeleton width={170} height={14} /><div className="mt-1.5"><Skeleton width={110} height={11} /></div></td>
      <td className={`py-2.5 px-4 ${REPORT_COLUMN_CLASSES.findings}`}><div className="flex justify-center"><Skeleton width={28} height={12} /></div></td>
      <td className={`py-2.5 px-4 ${REPORT_COLUMN_CLASSES.severity}`}><Skeleton width={130} height={12} /></td>
      <td className={`py-2.5 px-4 ${REPORT_COLUMN_CLASSES.artifacts}`}><div className="flex gap-1"><Skeleton width={38} height={20} radius={6} /><Skeleton width={42} height={20} radius={6} /></div></td>
      <td className={`py-2.5 px-4 ${REPORT_COLUMN_CLASSES.status}`}><Skeleton width={55} height={12} /></td>
      <td className={`py-2.5 px-4 ${REPORT_COLUMN_CLASSES.actions}`}><div className="flex justify-end gap-1.5"><Skeleton width={28} height={28} radius={8} /><Skeleton width={56} height={28} radius={8} /><Skeleton width={45} height={28} radius={8} /><Skeleton width={28} height={28} radius={8} /></div></td>
    </TableRow>
  );
}

export interface ReportsTableProps {
  reports: ReportListItem[];
  pagination: ReportsListPagination;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  page: number;
  onPageChange: (page: number) => void;
  onView: (scanId: string) => void;
  onDownload: (scanId: string, format: ReportFormat) => void;
  onShare?: (scanId: string) => void;
  onQuickPreview?: (item: ReportListItem) => void;
  downloadingKeys: Record<string, boolean>;
  /** True when a non-default search/source filter is active — changes the
   * empty-state copy from "no reports yet" to "no matches". */
  hasActiveQuery: boolean;
  onClearQuery: () => void;
  onGenerateReport?: () => void;
  onGenerateDeliverable?: (scanId: string) => void;
  hasOtherOrgs?: boolean;
  orgName?: string;
  hasCompletedScans?: boolean;
}

export function ReportsTable({
  reports,
  pagination,
  isLoading,
  error,
  onRetry,
  page,
  onPageChange,
  onView,
  onDownload,
  onShare,
  onQuickPreview,
  downloadingKeys,
  hasActiveQuery,
  onClearQuery,
  onGenerateReport,
  onGenerateDeliverable,
  hasOtherOrgs = false,
  orgName,
  hasCompletedScans = false,
}: ReportsTableProps) {
  if (error) {
    return (
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden shadow-xs">
        <div className="p-10 flex flex-col items-center justify-center text-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] flex items-center justify-center shadow-xs">
            <AlertTriangle size={22} aria-hidden="true" />
          </div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Unable to load reports.</h3>
          <p className="text-xs text-[var(--text-muted)] max-w-sm m-0">Check your network connection and retry.</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 px-4 py-2 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const columnKeys = ['target', 'findings', 'severity', 'artifacts', 'status', 'actions'] as const;

  return (
    <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden shadow-xs">
      <Table className="table-fixed min-w-[840px]">
        <TableHeader>
          <TableRow>
            {COLUMNS.map((c, idx) => {
              const key = columnKeys[idx];
              const colClass = REPORT_COLUMN_CLASSES[key];
              return (
                <TableHead key={c} className={colClass}>
                  {c}
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading &&
            Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)}

          {!isLoading && reports.length === 0 && (
            <tr>
              <td colSpan={COLUMNS.length} className="p-0">
                {hasActiveQuery ? (
                  <div className="p-12 flex flex-col items-center justify-center text-center max-w-sm mx-auto">
                    <SearchX size={24} className="text-[var(--text-muted)] mb-2" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                      No reports match your current search or filters.
                    </h3>
                    <button
                      type="button"
                      onClick={onClearQuery}
                      className="mt-4 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  </div>
                ) : (
                  <div className="p-12 sm:p-16 flex flex-col items-center justify-center text-center max-w-md mx-auto">
                    <div className="w-14 h-14 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] flex items-center justify-center mb-4 shadow-xs">
                      <FileText size={26} strokeWidth={2.2} aria-hidden="true" />
                    </div>
                    
                    {hasOtherOrgs ? (
                      <>
                        <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
                          {orgName ? `No reports in ${orgName}` : 'No reports in this workspace'}
                        </h3>
                        <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 mb-5 leading-relaxed">
                          Reports are organization-specific. Switch organizations to view reports from another workspace, or generate a report from a completed assessment here.
                        </p>
                        <div className="flex items-center gap-2.5 flex-wrap justify-center">
                          {onGenerateReport && (
                            <button
                              type="button"
                              onClick={onGenerateReport}
                              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white transition-colors cursor-pointer shadow-2xs"
                            >
                              <span>Generate Report</span>
                            </button>
                          )}
                          <Link
                            href="/dashboard/scans/new"
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-colors no-underline shadow-2xs"
                          >
                            <Play size={12} className="fill-current" aria-hidden="true" />
                            <span>New Scan</span>
                          </Link>
                        </div>
                      </>
                    ) : hasCompletedScans ? (
                      <>
                        <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">No reports generated yet</h3>
                        <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 mb-5 leading-relaxed">
                          Generate a report from one of your completed assessments.
                        </p>
                        <div className="flex items-center gap-2.5 flex-wrap justify-center">
                          {onGenerateReport && (
                            <button
                              type="button"
                              onClick={onGenerateReport}
                              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white transition-colors cursor-pointer shadow-2xs"
                            >
                              <span>Generate Report</span>
                            </button>
                          )}
                          <Link
                            href="/dashboard/scans/new"
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-colors no-underline shadow-2xs"
                          >
                            <Play size={12} className="fill-current" aria-hidden="true" />
                            <span>New Scan</span>
                          </Link>
                        </div>
                      </>
                    ) : (
                      <>
                        <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">No reports generated yet</h3>
                        <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 mb-5 leading-relaxed">
                          Run your first security assessment to generate a report.
                        </p>
                        <Link
                          href="/dashboard/scans/new"
                          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white no-underline transition-colors shadow-2xs"
                        >
                          <Play size={12} className="fill-current" aria-hidden="true" />
                          <span>New Scan</span>
                        </Link>
                      </>
                    )}
                  </div>
                )}
              </td>
            </tr>
          )}

          {!isLoading &&
            reports.map((item) => (
              <ReportsTableRow
                key={item.scan_id}
                item={item}
                onView={onView}
                onDownload={onDownload}
                onShare={onShare}
                onQuickPreview={onQuickPreview}
                onGenerateDeliverable={onGenerateDeliverable}
                downloadingKeys={downloadingKeys}
              />
            ))}
        </TableBody>
      </Table>

      {!isLoading && pagination.total > 0 && (
        <Pagination page={page} pageSize={pagination.limit} total={pagination.total} onPageChange={onPageChange} />
      )}
    </div>
  );
}
