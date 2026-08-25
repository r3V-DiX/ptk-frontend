// Path: src/app/admin/privacy/_components/PrivacyTable.tsx
// Authoritative Pentoolkit V2 Clean DPDP & Privacy Requests Table

'use client';

import React from 'react';
import {
  FileText,
  ShieldAlert,
  RefreshCw,
  Eye,
  Check,
  X,
  Trash2,
  ChevronLeft,
  ChevronRight,
  User,
} from 'lucide-react';
import type { PlatformPrivacyRequestItem } from '@/features/platform-admin/types';
import { RequestTypeBadge, StatusBadge } from './PrivacyDetailModal';

interface PrivacyTableProps {
  items: PlatformPrivacyRequestItem[];
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  total: number;
  page: number;
  limit: number;
  onInspect: (item: PlatformPrivacyRequestItem) => void;
  onRequestAction: (item: PlatformPrivacyRequestItem, action: 'approve' | 'reject' | 'process_now') => void;
  onPageChange: (newPage: number) => void;
}

export function PrivacyTable({
  items,
  isLoading,
  isError,
  error,
  total,
  page,
  limit,
  onInspect,
  onRequestAction,
  onPageChange,
}: PrivacyTableProps) {
  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <th className="py-3.5 px-4 sm:px-6">Data Subject (User)</th>
              <th className="py-3.5 px-4">Request Type</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4">45-Day SLA Deadline</th>
              <th className="py-3.5 px-4">Reason / Notes</th>
              <th className="py-3.5 px-4">Submitted At</th>
              <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="py-24 text-center text-[var(--text-muted)]">
                  <RefreshCw size={28} className="animate-spin mx-auto mb-3 text-indigo-500" />
                  <span className="font-medium text-xs">Loading privacy requests...</span>
                </td>
              </tr>
            ) : isError ? (
              <tr>
                <td colSpan={7} className="py-16 text-center text-rose-400">
                  <ShieldAlert size={32} className="mx-auto mb-2 text-rose-400" />
                  <p className="font-bold text-sm text-[var(--text-primary)] m-0">Failed to load privacy requests</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    {error instanceof Error ? error.message : 'Server returned an error.'}
                  </p>
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-20 text-center text-[var(--text-muted)]">
                  <FileText size={36} className="mx-auto mb-2 text-[var(--text-muted)]/50" />
                  <p className="font-bold text-sm text-[var(--text-primary)] m-0">No privacy requests</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">No data subject requests match the current filter.</p>
                </td>
              </tr>
            ) : (
              items.map((req) => (
                <tr key={req.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors group">
                  {/* Data Subject (User) */}
                  <td className="py-3.5 px-4 sm:px-6">
                    <div className="flex items-center gap-3">
                      <div className="size-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 shadow-2xs">
                        <User size={14} strokeWidth={2.2} />
                      </div>
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-sm text-[var(--text-primary)] truncate block max-w-[200px]" title={req.email}>
                          {req.email}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Request Type */}
                  <td className="py-3.5 px-4">
                    <RequestTypeBadge type={req.request_type} />
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-4">
                    <StatusBadge status={req.status} isOverdue={req.is_overdue} />
                  </td>

                  {/* 45-Day SLA Deadline */}
                  <td className="py-3.5 px-4">
                    <div className="flex flex-col gap-0.5 font-mono">
                      {req.due_at ? (
                        <span className={`text-xs font-bold ${req.is_overdue ? 'text-rose-400' : 'text-[var(--text-primary)]'}`}>
                          {new Date(req.due_at).toLocaleDateString()}
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)]">—</span>
                      )}
                      {req.days_remaining !== undefined && req.status !== 'completed' && req.status !== 'rejected' && (
                        <span className={`text-[10px] font-bold ${req.is_overdue ? 'text-rose-400' : 'text-[var(--text-muted)]'}`}>
                          {req.is_overdue ? 'OVERDUE' : `${req.days_remaining}d remaining`}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Reason / Notes */}
                  <td className="py-3.5 px-4 max-w-[220px]">
                    <span className="line-clamp-1 text-[11px] text-[var(--text-secondary)]" title={req.notes || req.admin_notes || '—'}>
                      {req.notes || req.admin_notes || '—'}
                    </span>
                  </td>

                  {/* Submitted At */}
                  <td className="py-3.5 px-4 font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                    {req.created_at ? new Date(req.created_at).toLocaleDateString() : '—'}
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-4 sm:px-6 text-right">
                    <div className="inline-flex items-center gap-1.5 justify-end">
                      <button
                        type="button"
                        onClick={() => onInspect(req)}
                        className="p-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer"
                        title="Inspect details"
                      >
                        <Eye size={13} />
                      </button>

                      {req.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onRequestAction(req, 'approve')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-all shadow-2xs cursor-pointer"
                          >
                            <Check size={12} />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestAction(req, 'reject')}
                            className="p-2 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-all shadow-2xs cursor-pointer"
                            title="Reject request"
                          >
                            <X size={12} />
                          </button>
                        </>
                      )}

                      {req.status === 'processing' && req.request_type === 'delete' && (
                        <button
                          type="button"
                          onClick={() => onRequestAction(req, 'process_now')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-all shadow-2xs cursor-pointer"
                        >
                          <Trash2 size={12} />
                          <span>Erase Now</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="p-4 sm:px-6 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
          <span className="text-xs text-[var(--text-muted)]">
            Showing <span className="font-bold text-[var(--text-primary)]">{page * limit + 1}</span> to{' '}
            <span className="font-bold text-[var(--text-primary)]">{Math.min((page + 1) * limit, total)}</span> of{' '}
            <span className="font-bold text-[var(--text-primary)]">{total}</span> requests
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => onPageChange(Math.max(0, page - 1))}
              className="p-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
              aria-label="Previous Page"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="px-2 text-xs font-mono font-bold text-[var(--text-primary)]">
              {page + 1} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages - 1}
              onClick={() => onPageChange(page + 1)}
              className="p-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
              aria-label="Next Page"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
