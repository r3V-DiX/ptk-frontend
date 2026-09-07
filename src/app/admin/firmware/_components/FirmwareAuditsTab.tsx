// Path: src/app/admin/firmware/_components/FirmwareAuditsTab.tsx
'use client';

import React from 'react';
import Link from 'next/link';
import {
  Search,
  RefreshCw,
  XCircle,
  Play,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { PaginatedResult, PlatformFirmwareAuditItem } from '@/features/platform-admin/types';

interface FirmwareAuditsTabProps {
  auditsData?: PaginatedResult<PlatformFirmwareAuditItem>;
  loading: boolean;
  search: string;
  setSearch: (val: string) => void;
  status: string;
  setStatus: (val: string) => void;
  page: number;
  setPage: (val: number) => void;
  onCancelAudit: (id: string) => void;
  onRetryAudit: (id: string) => void;
}

export function FirmwareAuditsTab({
  auditsData,
  loading,
  search,
  setSearch,
  status,
  setStatus,
  page,
  setPage,
  onCancelAudit,
  onRetryAudit,
}: FirmwareAuditsTabProps) {
  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-80">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search audit ID, filename, org ID..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg text-xs bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-hidden focus:border-indigo-500"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(0);
            }}
            className="px-3 py-1.5 rounded-lg text-xs bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] focus:outline-hidden"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="extracting">Extracting</option>
            <option value="analyzing">Analyzing</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="text-xs text-[var(--text-muted)]">
          Showing {auditsData?.items.length ?? 0} of {auditsData?.total ?? 0} audits
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)] border-b border-[var(--border-subtle)] font-mono uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Audit / Binary</th>
                <th className="py-3 px-4">Organization</th>
                <th className="py-3 px-4">Status & Stage</th>
                <th className="py-3 px-4">Security Grade</th>
                <th className="py-3 px-4">Findings & CVEs</th>
                <th className="py-3 px-4">Created / Duration</th>
                <th className="py-3 px-4 text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-[var(--text-muted)]">
                    <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-indigo-400" />
                    Loading cluster audits...
                  </td>
                </tr>
              ) : auditsData?.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-[var(--text-muted)]">
                    No firmware audits match current criteria.
                  </td>
                </tr>
              ) : (
                auditsData?.items.map((audit) => {
                  const isFailed = audit.status === 'failed';
                  const isRunning =
                    audit.status === 'extracting' || audit.status === 'analyzing' || audit.status === 'pending';

                  return (
                    <tr key={audit.id} className="hover:bg-[var(--bg-elevated)]/50 transition-colors">
                      <td className="py-3 px-4 font-mono">
                        <div className="font-semibold text-[var(--text-primary)]">
                          {audit.asset_filename}
                        </div>
                        <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
                          ID: {audit.id}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-zinc-500/10 text-zinc-400 border border-zinc-500/20">
                          {audit.org_id}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-1">
                          <div>
                            {audit.status === 'completed' && (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                <span className="size-1.5 rounded-full bg-emerald-400" /> COMPLETED
                              </span>
                            )}
                            {isRunning && (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 animate-pulse">
                                <span className="size-1.5 rounded-full bg-amber-400" /> {audit.status.toUpperCase()} ({audit.progress_percentage}%)
                              </span>
                            )}
                            {isFailed && (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                                <span className="size-1.5 rounded-full bg-rose-400" /> FAILED
                              </span>
                            )}
                            {audit.status === 'cancelled' && (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-zinc-500/15 text-zinc-400 border border-zinc-500/30">
                                CANCELLED
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-[var(--text-muted)] truncate max-w-[200px]" title={audit.current_stage}>
                            {audit.current_stage || 'Queued'}
                          </span>
                          {audit.error_message && (
                            <span className="text-[10px] text-rose-400 line-clamp-1 max-w-[220px]" title={audit.error_message}>
                              {audit.error_message}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-1 rounded-md text-xs font-black font-mono ${
                            audit.security_grade === 'A' || audit.security_grade === 'A+'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : audit.security_grade === 'B' || audit.security_grade === 'C'
                              ? 'bg-amber-500/15 text-amber-400'
                              : 'bg-rose-500/15 text-rose-400'
                          }`}
                        >
                          Grade {audit.security_grade || 'A'} ({Math.round(audit.security_score || 100)})
                        </span>
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px]">
                        <div>Findings: <span className="text-indigo-400 font-bold">{audit.total_findings}</span></div>
                        <div className="text-[10px] text-[var(--text-muted)]">
                          Secrets: <span className="text-amber-400">{audit.secrets_count}</span> | CVEs: <span className="text-rose-400">{audit.total_cves}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-[11px] text-[var(--text-muted)]">
                        <div>{audit.created_at ? new Date(audit.created_at).toLocaleString() : '—'}</div>
                        <div className="text-[10px]">{audit.duration_seconds ? `${audit.duration_seconds.toFixed(1)}s` : '—'}</div>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {isRunning && (
                            <button
                              onClick={() => onCancelAudit(audit.id)}
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-colors"
                              title="Force Cancel Audit"
                            >
                              <XCircle size={14} />
                            </button>
                          )}
                          {(isFailed || audit.status === 'cancelled') && (
                            <button
                              onClick={() => onRetryAudit(audit.id)}
                              className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 transition-colors"
                              title="Re-run Audit"
                            >
                              <Play size={14} />
                            </button>
                          )}
                          <Link
                            href={`/firmware/audits/${audit.id}`}
                            target="_blank"
                            className="p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-subtle)] transition-colors inline-flex"
                            title="Open Tenant Audit Report"
                          >
                            <ExternalLink size={14} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="p-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
          <div>Page {page + 1}</div>
          <div className="flex items-center gap-2">
            <button
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-30"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              disabled={(page + 1) * 25 >= (auditsData?.total ?? 0)}
              onClick={() => setPage(page + 1)}
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-30"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
