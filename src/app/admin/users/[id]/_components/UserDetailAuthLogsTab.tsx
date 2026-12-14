// Path: src/app/admin/users/[id]/_components/UserDetailAuthLogsTab.tsx
// Security & Auth Logs Tab Panel for User Detail Console

'use client';

import React from 'react';
import {
  History,
  Lock,
  LogOut,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import type { PlatformUserAuthLog } from '@/features/platform-admin/types';
import { AuthProviderLabel } from '../../_components/AuthProviderIcon';
import {
  formatAuthEvent,
  formatAuthMetadata,
  formatLogTimestamp,
  getLogProvider,
} from './utils';

interface UserDetailAuthLogsTabProps {
  authLogsList: PlatformUserAuthLog[];
  totalLogs: number;
  logFilter: 'all' | 'success' | 'failed' | 'security';
  logPage: number;
  logsPerPage: number;
  isLoading: boolean;
  isError: boolean;
  onFilterChange: (filter: 'all' | 'success' | 'failed' | 'security') => void;
  onPageChange: (page: number) => void;
  onRefetch: () => void;
}

export function UserDetailAuthLogsTab({
  authLogsList,
  totalLogs,
  logFilter,
  logPage,
  logsPerPage,
  isLoading,
  isError,
  onFilterChange,
  onPageChange,
  onRefetch,
}: UserDetailAuthLogsTabProps) {
  const totalPages = Math.max(1, Math.ceil(totalLogs / logsPerPage));
  const startRecord = totalLogs === 0 ? 0 : (logPage - 1) * logsPerPage + 1;
  const endRecord = Math.min(totalLogs, logPage * logsPerPage);

  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs space-y-0">
      <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <History size={16} className="text-indigo-500" />
            Security &amp; Authentication Audit Trail
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Chronological security events, logins, failures, and account state transitions.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 bg-[var(--bg-elevated)] p-1 rounded-xl border border-[var(--border-default)] self-start sm:self-auto overflow-x-auto">
          <button
            type="button"
            onClick={() => onFilterChange('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              logFilter === 'all'
                ? 'bg-[#FFFFFF] text-[#172033] shadow-xs border border-[#CBD5E1]'
                : 'text-[#64748B] hover:text-[#172033]'
            }`}
          >
            All Events
          </button>
          <button
            type="button"
            onClick={() => onFilterChange('success')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              logFilter === 'success'
                ? 'bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0]'
                : 'text-[#64748B] hover:text-[#172033]'
            }`}
          >
            Successful
          </button>
          <button
            type="button"
            onClick={() => onFilterChange('failed')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              logFilter === 'failed'
                ? 'bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA]'
                : 'text-[#64748B] hover:text-[#172033]'
            }`}
          >
            Failed
          </button>
          <button
            type="button"
            onClick={() => onFilterChange('security')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              logFilter === 'security'
                ? 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]'
                : 'text-[#64748B] hover:text-[#172033]'
            }`}
          >
            Security Events
          </button>
        </div>
      </div>

      {isError ? (
        <div className="p-12 text-center text-xs text-[var(--text-muted)] space-y-3">
          <AlertTriangle size={32} className="mx-auto text-rose-500" />
          <div>
            <p className="font-bold text-sm text-[var(--text-primary)]">Failed to Load Logs</p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              An error occurred while retrieving authentication history.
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
                <th className="py-3 px-4 sm:px-5">Event</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">IP Address</th>
                <th className="py-3 px-4">Device / Client</th>
                <th className="py-3 px-4 sm:px-5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {[...Array(5)].map((_, i) => (
                <tr key={i} className="animate-pulse h-14">
                  <td className="py-3 px-4 sm:px-5">
                    <div className="h-4 w-32 bg-[var(--bg-elevated)] rounded mb-1.5" />
                    <div className="h-3 w-20 bg-[var(--bg-elevated)]/60 rounded" />
                  </td>
                  <td className="py-3 px-4">
                    <div className="h-6 w-20 bg-[var(--bg-elevated)] rounded-full" />
                  </td>
                  <td className="py-3 px-4">
                    <div className="h-4 w-24 bg-[var(--bg-elevated)] rounded" />
                  </td>
                  <td className="py-3 px-4">
                    <div className="h-4 w-28 bg-[var(--bg-elevated)] rounded mb-1" />
                    <div className="h-3 w-36 bg-[var(--bg-elevated)]/60 rounded" />
                  </td>
                  <td className="py-3 px-4 sm:px-5">
                    <div className="h-4 w-32 bg-[var(--bg-elevated)] rounded" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : authLogsList.length > 0 ? (
        <div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[11px] tracking-wider font-bold">
                <tr>
                  <th className="py-3 px-4 sm:px-5">Event</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">IP Address</th>
                  <th className="py-3 px-4">Device / Client</th>
                  <th className="py-3 px-4 sm:px-5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {authLogsList.map((log) => {
                  const isSuccess = log.success;
                  const isLogout = log.event?.toLowerCase().includes('logout');
                  const isSecurity =
                    log.event?.toLowerCase().includes('lock') ||
                    log.event?.toLowerCase().includes('suspend') ||
                    log.event?.toLowerCase().includes('block') ||
                    log.event?.toLowerCase().includes('fingerprint') ||
                    log.event?.toLowerCase().includes('invalid');

                  const formattedEventName = formatAuthEvent(log.event);
                  const logProvider = getLogProvider(log.event, log.inferred_provider);
                  // The provider is shown as icon + label, so drop the raw "provider: x" text.
                  const formattedMeta = formatAuthMetadata(log.metadata, logProvider ? ['provider'] : []);
                  const ts = formatLogTimestamp(log.timestamp);

                  return (
                    <tr key={log.id} className="hover:bg-[var(--bg-elevated)]/30 transition h-14">
                      <td className="py-2.5 px-4 sm:px-5">
                        <div className="flex flex-col">
                          <span
                            className="font-semibold text-xs text-[var(--text-primary)]"
                            title={`Event Code: ${log.event}`}
                          >
                            {formattedEventName}
                          </span>
                          {(logProvider || formattedMeta) && (
                            <div className="flex items-center gap-1.5 mt-0.5 min-w-0 max-w-[280px]">
                              {logProvider && <AuthProviderLabel provider={logProvider} />}
                              {logProvider && formattedMeta && (
                                <span className="text-[10px] text-[var(--text-muted)]" aria-hidden="true">
                                  •
                                </span>
                              )}
                              {formattedMeta && (
                                <span
                                  className="text-[10px] text-[var(--text-muted)] truncate"
                                  title={formattedMeta}
                                >
                                  {formattedMeta}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="py-2.5 px-4">
                        {isSecurity ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] whitespace-nowrap">
                            <Lock size={11} className="text-[#D97706]" />
                            Security
                          </span>
                        ) : isLogout ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1] whitespace-nowrap">
                            <LogOut size={11} className="text-[#64748B]" />
                            Logged Out
                          </span>
                        ) : isSuccess ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0] whitespace-nowrap">
                            <CheckCircle2 size={11} className="text-[#047857]" />
                            Success
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA] whitespace-nowrap">
                            <XCircle size={11} className="text-[#DC2626]" />
                            Failed
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-4 text-xs font-mono font-medium text-[var(--text-primary)]">
                        {log.ip_address || 'Unknown'}
                      </td>

                      <td className="py-2.5 px-4 text-xs">
                        <div className="font-medium text-[var(--text-primary)]">
                          {log.device_label || 'Web Client'}
                        </div>
                        {log.user_agent && (
                          <div
                            className="text-[10px] font-mono text-[var(--text-muted)] truncate max-w-[240px]"
                            title={log.user_agent}
                          >
                            {log.user_agent}
                          </div>
                        )}
                      </td>

                      <td
                        className="py-2.5 px-4 sm:px-5 text-xs font-mono text-[var(--text-secondary)] whitespace-nowrap"
                        title={ts.full}
                      >
                        {ts.formatted}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {totalLogs > 0 && (
            <div className="p-3 sm:p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <span className="text-[var(--text-muted)] font-medium">
                Showing{' '}
                <strong className="text-[var(--text-primary)] font-bold">
                  {startRecord}–{endRecord}
                </strong>{' '}
                of <strong className="text-[var(--text-primary)] font-bold">{totalLogs}</strong> events
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onPageChange(Math.max(1, logPage - 1))}
                  disabled={logPage <= 1 || isLoading}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-elevated)] disabled:opacity-40 disabled:cursor-not-allowed transition shadow-2xs cursor-pointer"
                >
                  <ChevronLeft size={14} />
                  Previous
                </button>

                <span className="px-2 text-xs font-mono font-medium text-[var(--text-secondary)]">
                  Page <strong className="text-[var(--text-primary)] font-bold">{logPage}</strong> of{' '}
                  <strong className="text-[var(--text-primary)] font-bold">{totalPages}</strong>
                </span>

                <button
                  type="button"
                  onClick={() => onPageChange(logPage + 1)}
                  disabled={logPage >= totalPages || isLoading}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-elevated)] disabled:opacity-40 disabled:cursor-not-allowed transition shadow-2xs cursor-pointer"
                >
                  Next
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : logFilter !== 'all' ? (
        <div className="p-14 text-center text-xs text-[var(--text-muted)] space-y-2">
          <Filter size={32} className="mx-auto mb-1 text-[var(--text-muted)]/50" />
          <p className="font-bold text-sm text-[var(--text-primary)]">No Matching Events</p>
          <p>No events match this filter.</p>
          <button
            type="button"
            onClick={() => onFilterChange('all')}
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-card)] transition cursor-pointer"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="p-14 text-center text-xs text-[var(--text-muted)] space-y-1.5">
          <History size={32} className="mx-auto mb-2 text-[var(--text-muted)]/50" />
          <p className="font-bold text-sm text-[var(--text-primary)]">No Security Logs Recorded</p>
          <p>No authentication activity recorded for this user.</p>
        </div>
      )}
    </div>
  );
}
