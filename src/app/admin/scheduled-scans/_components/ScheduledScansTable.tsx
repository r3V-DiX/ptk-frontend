'use client';

import React from 'react';
import { RefreshCw, AlertTriangle, CalendarClock } from 'lucide-react';
import { PlatformScheduledScanItem } from '@/features/platform-admin/types';
import { ScheduledScansTableRow } from './ScheduledScansTableRow';
import { ScheduledScansPagination } from './ScheduledScansPagination';

export interface ScheduledScansTableProps {
  isLoading: boolean;
  isScansError: boolean;
  scansError: unknown;
  items: PlatformScheduledScanItem[];
  total: number;
  page: number;
  limit: number;
  copiedId: string | null;
  onCopy: (id: string, text: string) => void;
  onRetry: () => void;
  onSelectScan: (scan: PlatformScheduledScanItem) => void;
  onRunNow: (scan: PlatformScheduledScanItem) => void;
  onToggleStatus: (scan: PlatformScheduledScanItem) => void;
  onDelete: (scan: PlatformScheduledScanItem) => void;
  onPageChange: (newPage: number) => void;
  isUpdatingStatus: boolean;
  getErrorMessage: (err: unknown, fallback: string) => string;
}

export function ScheduledScansTable({
  isLoading,
  isScansError,
  scansError,
  items,
  total,
  page,
  limit,
  copiedId,
  onCopy,
  onRetry,
  onSelectScan,
  onRunNow,
  onToggleStatus,
  onDelete,
  onPageChange,
  isUpdatingStatus,
  getErrorMessage,
}: ScheduledScansTableProps) {
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3">
          <RefreshCw size={24} className="animate-spin text-amber-500" />
          <span className="text-xs font-mono text-[var(--text-muted)]">Loading scheduled scan fleet...</span>
        </div>
      ) : isScansError ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-center px-4">
          <div className="size-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200">
            <AlertTriangle size={24} />
          </div>
          <span className="text-sm font-bold text-[var(--text-primary)]">Failed to load fleet schedules</span>
          <span className="text-xs text-[var(--text-muted)] max-w-md">
            {getErrorMessage(scansError, 'An error occurred while fetching scheduled scans from the platform admin API.')}
          </span>
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 px-4 py-2 text-xs font-bold rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="py-20 flex flex-col items-center justify-center gap-2 text-center px-4">
          <CalendarClock size={36} className="text-[var(--text-muted)]/40" />
          <span className="text-sm font-bold text-[var(--text-primary)]">No scheduled scans found</span>
          <span className="text-xs text-[var(--text-muted)]">No recurring scan schedules match the active search or filter criteria.</span>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <th className="py-3.5 px-4 sm:px-6">Target &amp; Tools</th>
                <th className="py-3.5 px-4">Fleet Status</th>
                <th className="py-3.5 px-4">Cron Expression</th>
                <th className="py-3.5 px-4">Organization &amp; User</th>
                <th className="py-3.5 px-4">Next Dispatch</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
              {items.map((scan) => (
                <ScheduledScansTableRow
                  key={scan.id}
                  scan={scan}
                  copiedId={copiedId}
                  onCopy={onCopy}
                  onSelectScan={onSelectScan}
                  onRunNow={onRunNow}
                  onToggleStatus={onToggleStatus}
                  onDelete={onDelete}
                  isUpdatingStatus={isUpdatingStatus}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Footer */}
      <ScheduledScansPagination
        page={page}
        limit={limit}
        total={total}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </div>
  );
}
