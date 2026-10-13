// Path: src/app/admin/users/[id]/_components/UserDetailScansTab.tsx
// Recent Scans Tab Panel for User Detail Console

'use client';

import React from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  RefreshCw,
  Filter,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import type { PlatformUserRecentScan } from '@/features/platform-admin/types';
import {
  formatScanStatus,
  formatLogTimestamp,
} from './utils';

interface UserDetailScansTabProps {
  scansList: PlatformUserRecentScan[];
  totalScansCount: number;
  scanFilter: 'ALL' | 'COMPLETED' | 'RUNNING' | 'FAILED' | 'QUEUED';
  scanPage: number;
  scansPerPage: number;
  isLoading: boolean;
  isError: boolean;
  onFilterChange: (filter: 'ALL' | 'COMPLETED' | 'RUNNING' | 'FAILED' | 'QUEUED') => void;
  onPageChange: (page: number) => void;
  onRefetch: () => void;
}

export function UserDetailScansTab({
  scansList,
  totalScansCount,
  scanFilter,
  scanPage,
  scansPerPage,
  isLoading,
  isError,
  onFilterChange,
  onPageChange,
  onRefetch,
}: UserDetailScansTabProps) {
  const totalPages = Math.max(1, Math.ceil(totalScansCount / scansPerPage));
  const scanStart = totalScansCount === 0 ? 0 : (scanPage - 1) * scansPerPage + 1;
  const scanEnd = Math.min(totalScansCount, scanPage * scansPerPage);

  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs space-y-0">
      <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <Activity size={16} className="text-emerald-500" />
            Recent Security Scans Launched
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Audit security scans initiated by this user across workspaces and targets.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 bg-[var(--bg-elevated)] p-1 rounded-xl border border-[var(--border-default)] self-start sm:self-auto overflow-x-auto">
          <button
            type="button"
            onClick={() => onFilterChange('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              scanFilter === 'ALL'
                ? 'bg-[#FFFFFF] text-[#172033] shadow-xs border border-[#CBD5E1]'
                : 'text-[#64748B] hover:text-[#172033]'
            }`}
          >
            All Scans
          </button>
          <button
            type="button"
            onClick={() => onFilterChange('RUNNING')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              scanFilter === 'RUNNING'
                ? 'bg-[#DBEAFE] text-[#1E40AF] border border-[#BFDBFE]'
                : 'text-[#64748B] hover:text-[#172033]'
            }`}
          >
            Running
          </button>
          <button
            type="button"
            onClick={() => onFilterChange('COMPLETED')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              scanFilter === 'COMPLETED'
                ? 'bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0]'
                : 'text-[#64748B] hover:text-[#172033]'
            }`}
          >
            Completed
          </button>
          <button
            type="button"
            onClick={() => onFilterChange('FAILED')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              scanFilter === 'FAILED'
                ? 'bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA]'
                : 'text-[#64748B] hover:text-[#172033]'
            }`}
          >
            Failed
          </button>
          <button
            type="button"
            onClick={() => onFilterChange('QUEUED')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              scanFilter === 'QUEUED'
                ? 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]'
                : 'text-[#64748B] hover:text-[#172033]'
            }`}
          >
            Queued
          </button>
        </div>
      </div>

      {isError ? (
        <div className="p-12 text-center text-xs text-[var(--text-muted)] space-y-3">
          <AlertTriangle size={32} className="mx-auto text-rose-500" />
          <div>
            <p className="font-bold text-sm text-[var(--text-primary)]">Failed to Load Scans</p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              An error occurred while retrieving scans for this user.
            </p>
          </div>
          <button
            type="button"
            onClick={onRefetch}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 transition cursor-pointer"
          >
            <RefreshCw size={12} />
            Retry
          </button>
        </div>
      ) : isLoading ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[11px] tracking-wider font-bold">
              <tr>
                <th className="py-3 px-4 sm:px-5">Scan</th>
                <th className="py-3 px-4">Target</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Started</th>
                <th className="py-3 px-4">Completed</th>
                <th className="py-3 px-4 sm:px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {[...Array(5)].map((_, i) => (
                <tr key={i} className="animate-pulse h-14">
                  <td className="py-3 px-4 sm:px-5">
                    <div className="h-4 w-28 bg-[var(--bg-elevated)] rounded" />
                  </td>
                  <td className="py-3 px-4">
                    <div className="h-4 w-40 bg-[var(--bg-elevated)] rounded" />
                  </td>
                  <td className="py-3 px-4">
                    <div className="h-5 w-16 bg-[var(--bg-elevated)] rounded" />
                  </td>
                  <td className="py-3 px-4">
                    <div className="h-5 w-20 bg-[var(--bg-elevated)] rounded-full" />
                  </td>
                  <td className="py-3 px-4">
                    <div className="h-4 w-28 bg-[var(--bg-elevated)] rounded" />
                  </td>
                  <td className="py-3 px-4">
                    <div className="h-4 w-28 bg-[var(--bg-elevated)] rounded" />
                  </td>
                  <td className="py-3 px-4 sm:px-5 text-right">
                    <div className="h-7 w-20 bg-[var(--bg-elevated)] rounded ml-auto" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : scansList.length > 0 ? (
        <div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[11px] tracking-wider font-bold">
                <tr>
                  <th className="py-3 px-4 sm:px-5">Scan</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Started</th>
                  <th className="py-3 px-4">Completed</th>
                  <th className="py-3 px-4 sm:px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {scansList.map((scan) => {
                  const st = formatScanStatus(scan.status);
                  const startedTs = formatLogTimestamp(scan.started_at || scan.created_at);
                  const completedTs = formatLogTimestamp(scan.completed_at);
                  const scanType = (scan.preset || scan.scan_mode || 'standard').toUpperCase();

                  return (
                    <tr key={scan.id} className="hover:bg-[var(--bg-elevated)]/30 transition h-14">
                      <td className="py-2.5 px-4 sm:px-5">
                        <div className="flex flex-col">
                          <span
                            className="font-mono font-bold text-xs text-[var(--text-primary)]"
                            title={scan.id}
                          >
                            {scan.id.length > 18 ? `${scan.id.slice(0, 16)}...` : scan.id}
                          </span>
                          {typeof scan.findings_count === 'number' && scan.findings_count > 0 && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-[#DC2626] mt-0.5">
                              {scan.findings_count} findings
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-2.5 px-4 font-mono font-semibold text-xs text-[var(--text-primary)]">
                        <span className="truncate max-w-[220px] inline-block" title={scan.target}>
                          {scan.target}
                        </span>
                      </td>

                      <td className="py-2.5 px-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                          {scanType}
                        </span>
                      </td>

                      <td className="py-2.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${st.badgeClass}`}
                        >
                          <span className={`size-1.5 rounded-full ${st.dotClass}`} />
                          {st.label}
                        </span>
                      </td>

                      <td
                        className="py-2.5 px-4 text-xs font-mono text-[var(--text-secondary)] whitespace-nowrap"
                        title={startedTs.full}
                      >
                        {startedTs.formatted}
                      </td>

                      <td
                        className="py-2.5 px-4 text-xs font-mono text-[var(--text-secondary)] whitespace-nowrap"
                        title={completedTs.full}
                      >
                        {completedTs.formatted}
                      </td>

                      <td className="py-2.5 px-4 sm:px-5 text-right whitespace-nowrap">
                        <Link
                          href={`/dashboard/scans/${scan.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#5B4BDB] hover:text-[#FFFFFF] bg-[#F0EDFF] hover:bg-[#5B4BDB] border border-[#C7D2FE] transition cursor-pointer shadow-2xs"
                          title="Open scan report details"
                        >
                          <ExternalLink size={12} />
                          <span>View Scan</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Scans Pagination Footer */}
          {totalScansCount > 0 && (
            <div className="p-3 sm:p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <span className="text-[var(--text-muted)] font-medium">
                Showing{' '}
                <strong className="text-[var(--text-primary)] font-bold">
                  {scanStart}–{scanEnd}
                </strong>{' '}
                of <strong className="text-[var(--text-primary)] font-bold">{totalScansCount}</strong> scans
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onPageChange(Math.max(1, scanPage - 1))}
                  disabled={scanPage <= 1 || isLoading}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-elevated)] disabled:opacity-40 disabled:cursor-not-allowed transition shadow-2xs cursor-pointer"
                >
                  <ChevronLeft size={14} />
                  Previous
                </button>

                <span className="px-2 text-xs font-mono font-medium text-[var(--text-secondary)]">
                  Page <strong className="text-[var(--text-primary)] font-bold">{scanPage}</strong> of{' '}
                  <strong className="text-[var(--text-primary)] font-bold">{totalPages}</strong>
                </span>

                <button
                  type="button"
                  onClick={() => onPageChange(scanPage + 1)}
                  disabled={scanPage >= totalPages || isLoading}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-elevated)] disabled:opacity-40 disabled:cursor-not-allowed transition shadow-2xs cursor-pointer"
                >
                  Next
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : scanFilter !== 'ALL' ? (
        <div className="p-14 text-center text-xs text-[var(--text-muted)] space-y-2">
          <Filter size={32} className="mx-auto mb-1 text-[var(--text-muted)]/50" />
          <p className="font-bold text-sm text-[var(--text-primary)]">No Matching Scans</p>
          <p>No scans match this filter.</p>
          <button
            type="button"
            onClick={() => onFilterChange('ALL')}
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-card)] transition cursor-pointer"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="p-14 text-center text-xs text-[var(--text-muted)] space-y-1.5">
          <Activity size={32} className="mx-auto mb-2 text-[var(--text-muted)]/50" />
          <p className="font-bold text-sm text-[var(--text-primary)]">No Scans Initiated</p>
          <p>No scans have been initiated by this user.</p>
        </div>
      )}
    </div>
  );
}
