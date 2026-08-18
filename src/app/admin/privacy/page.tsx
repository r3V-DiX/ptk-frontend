// Path: src/app/admin/privacy/page.tsx
// Authoritative Pentoolkit V2 DPDP & Privacy / GDPR Deletion & Retention Governance (FE-V2-ADMIN-PARITY-1)

'use client';

import React, { useState } from 'react';
import {
  ShieldAlert,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Clock,
  AlertTriangle,
  FileText,
  Trash2,
  CheckCircle2,
  XCircle,
  Eye,
  Check,
  X,
} from 'lucide-react';
import {
  usePlatformPrivacyRequests,
  usePlatformPrivacyStats,
  useUpdatePlatformPrivacyRequest,
  useProcessPlatformPrivacyRequest,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformPrivacyRequestItem } from '@/features/platform-admin/types';
import CountUp from '@/components/ui/CountUp';
import { useToast } from '@/contexts/toast-context';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

function RequestTypeBadge({ type }: { type: string }) {
  const t = (type || '').toLowerCase();
  if (t === 'delete') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
        <Trash2 size={10} />
        ERASURE
      </span>
    );
  }
  if (t === 'export') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
        <FileText size={10} />
        EXPORT
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
      {type?.toUpperCase() || 'REQUEST'}
    </span>
  );
}

function StatusBadge({ status, isOverdue }: { status: string; isOverdue?: boolean }) {
  const s = (status || '').toUpperCase();
  if (isOverdue && (s === 'PENDING' || s === 'PROCESSING')) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse">
        <AlertTriangle size={10} />
        OVERDUE ({s})
      </span>
    );
  }
  if (s === 'COMPLETED') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
        <CheckCircle2 size={10} />
        COMPLETED
      </span>
    );
  }
  if (s === 'PROCESSING') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
        <Clock size={10} className="animate-spin" />
        PROCESSING (45d)
      </span>
    );
  }
  if (s === 'REJECTED' || s === 'CANCELLED') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-gray-500/15 text-gray-400 border border-gray-500/30">
        <XCircle size={10} />
        {s}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
      <span className="size-1.5 rounded-full bg-blue-400" />
      PENDING REVIEW
    </span>
  );
}

export default function AdminPrivacyPage() {
  const { success: showSuccess, error: showError } = useToast();

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [page, setPage] = useState(0);
  const limit = 20;

  // Confirm dialog state for approval/rejection/immediate processing
  const [dialogState, setDialogState] = useState<{
    open: boolean;
    requestItem?: PlatformPrivacyRequestItem;
    action?: 'approve' | 'reject' | 'process_now';
  }>({ open: false });

  // Detail drawer / inspection modal
  const [inspectItem, setInspectItem] = useState<PlatformPrivacyRequestItem | null>(null);

  const { data: statsData } = usePlatformPrivacyStats();
  const { data, isLoading, isError, error, refetch, isFetching } = usePlatformPrivacyRequests(
    {
      status: statusFilter !== 'ALL' ? statusFilter.toLowerCase() : undefined,
      overdue_only: overdueOnly || undefined,
      limit,
      offset: page * limit,
    },
    { refetchInterval: 15_000 }
  );

  const updateMutation = useUpdatePlatformPrivacyRequest();
  const processMutation = useProcessPlatformPrivacyRequest();

  const items = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / limit);

  const stats = statsData || {
    total_requests: total,
    pending_requests: items.filter((r) => (r.status || '').toLowerCase() === 'pending').length,
    processing_requests: items.filter((r) => (r.status || '').toLowerCase() === 'processing').length,
    overdue_requests: items.filter((r) => r.is_overdue).length,
    total_consents: 0,
    active_consents: 0,
    withdrawals: 0,
    completed_requests: 0,
  };

  const handleConfirmAction = () => {
    if (!dialogState.requestItem || !dialogState.action) return;
    const reqItem = dialogState.requestItem;

    if (dialogState.action === 'approve') {
      updateMutation.mutate(
        {
          id: reqItem.id,
          payload: {
            status: 'processing',
            admin_notes: 'Platform Admin approved request; 45-day erasure cooling window scheduled.',
          },
        },
        {
          onSuccess: () => {
            showSuccess('Request Approved', `Privacy request for ${reqItem.email} moved to PROCESSING (45d timer armed).`);
            setDialogState({ open: false });
          },
          onError: (err: any) => {
            showError('Approval Failed', err?.response?.data?.message || err?.message || 'Failed to approve request');
          },
        }
      );
    } else if (dialogState.action === 'reject') {
      updateMutation.mutate(
        {
          id: reqItem.id,
          payload: {
            status: 'rejected',
            admin_notes: 'Platform Admin rejected privacy request after identity verification check.',
          },
        },
        {
          onSuccess: () => {
            showSuccess('Request Rejected', `Privacy request for ${reqItem.email} marked REJECTED.`);
            setDialogState({ open: false });
          },
          onError: (err: any) => {
            showError('Rejection Failed', err?.response?.data?.message || err?.message || 'Failed to reject request');
          },
        }
      );
    } else if (dialogState.action === 'process_now') {
      processMutation.mutate(reqItem.id, {
        onSuccess: () => {
          showSuccess('Immediate Erasure Completed', `All personal data for user ${reqItem.user_id} has been permanently erased.`);
          setDialogState({ open: false });
        },
        onError: (err: any) => {
          showError('Erasure Failed', err?.response?.data?.message || err?.message || 'Failed to process erasure');
        },
      });
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full pb-16">
      {/* ── Header Banner ──────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="size-8 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shadow-2xs">
              <ShieldAlert size={18} strokeWidth={2.2} />
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
              DPDP &amp; Privacy Governance
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-md bg-rose-500/10 text-rose-400 border border-rose-500/25 shadow-2xs">
              Compliance Realm
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
            Statutory India DPDP / EU GDPR data subject requests, 45-day erasure cooling timers, consent revocations, and account expungement workflows.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw size={13} strokeWidth={2.2} className={isFetching ? 'animate-spin text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'} />
          <span>Refresh</span>
        </button>
      </div>

      {/* ── Telemetry KPI Strip ────────────────────────────── */}
      <section aria-labelledby="privacy-kpi-title" className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <h2 id="privacy-kpi-title" className="sr-only">Privacy Metrics</h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Total Privacy Requests
            </span>
            <div className="mt-3 font-mono text-3xl font-black text-[var(--text-primary)]">
              <CountUp target={stats.total_requests} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Data export, delete, &amp; correction</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              Pending Review
            </span>
            <div className="mt-3 font-mono text-3xl font-black text-amber-400">
              <CountUp target={stats.pending_requests} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Requires statutory officer decision</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-400">
              In Processing (45d)
            </span>
            <div className="mt-3 font-mono text-3xl font-black text-blue-400">
              <CountUp target={stats.processing_requests} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Erasure cooling window armed</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
                SLA Overdue (&gt;45d)
              </span>
              {stats.overdue_requests > 0 && <span className="size-2 rounded-full bg-rose-400 animate-pulse" />}
            </div>
            <div className="mt-3 font-mono text-3xl font-black text-rose-400">
              <CountUp target={stats.overdue_requests} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Statutory DPDP deadline exceeded</span>
          </div>
        </div>
      </section>

      {/* ── Filters & Controls ──────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setOverdueOnly(!overdueOnly);
              setPage(0);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border transition-all cursor-pointer shadow-2xs ${
              overdueOnly
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                : 'border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <AlertTriangle size={13} className={overdueOnly ? 'text-rose-400' : 'text-[var(--text-muted)]'} />
            <span>Overdue SLA Only</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 bg-[var(--bg-card)] border border-[var(--border-default)] p-1 rounded-xl shadow-2xs overflow-x-auto">
          {['ALL', 'PENDING', 'PROCESSING', 'COMPLETED', 'REJECTED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(0);
              }}
              className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* ── Requests Table ──────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <RefreshCw size={24} className="animate-spin text-[var(--accent-primary)]" />
            <span className="text-xs text-[var(--text-muted)] font-medium">Loading privacy requests...</span>
          </div>
        ) : isError ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-center px-4">
            <ShieldAlert size={28} className="text-rose-400" />
            <span className="text-sm font-bold text-[var(--text-primary)]">Failed to load privacy requests</span>
            <span className="text-xs text-[var(--text-muted)] max-w-sm">
              {error instanceof Error ? error.message : 'Server returned an error fetching requests.'}
            </span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center gap-2 text-center px-4">
            <FileText size={32} className="text-[var(--text-muted)]/40" />
            <span className="text-sm font-bold text-[var(--text-primary)]">No privacy requests</span>
            <span className="text-xs text-[var(--text-muted)]">No data subject requests match the current filters.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-3 px-4">Request Type &amp; User</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">45-Day SLA Deadline</th>
                  <th className="py-3 px-4">Notes / Details</th>
                  <th className="py-3 px-4">Submitted At</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {items.map((req: PlatformPrivacyRequestItem) => (
                  <tr key={req.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5">
                          <RequestTypeBadge type={req.request_type} />
                          <span className="font-mono font-bold text-[var(--text-primary)]">{req.email}</span>
                        </div>
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                          User ID: {req.user_id?.slice(0, 12)}... • Req: {req.id.slice(0, 8)}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={req.status} isOverdue={req.is_overdue} />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col">
                        {req.due_at ? (
                          <span className={`font-mono text-xs font-bold ${req.is_overdue ? 'text-rose-400' : 'text-[var(--text-primary)]'}`}>
                            {new Date(req.due_at).toLocaleDateString()}
                          </span>
                        ) : (
                          <span className="text-[var(--text-muted)]">—</span>
                        )}
                        {req.days_remaining !== undefined && req.status !== 'completed' && req.status !== 'rejected' && (
                          <span className={`text-[10px] ${req.is_overdue ? 'text-rose-400 font-bold' : 'text-[var(--text-muted)]'}`}>
                            {req.is_overdue ? 'OVERDUE' : `${req.days_remaining} days remaining`}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 max-w-[220px]">
                      <div className="truncate text-[11px] text-[var(--text-muted)]" title={req.notes || req.admin_notes || '—'}>
                        {req.notes || req.admin_notes || '—'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[11px] text-[var(--text-muted)]">
                      {req.created_at ? new Date(req.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInspectItem(req)}
                          className="p-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-all cursor-pointer shadow-2xs"
                          title="Inspect details"
                        >
                          <Eye size={13} />
                        </button>

                        {req.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => setDialogState({ open: true, requestItem: req, action: 'approve' })}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-all cursor-pointer shadow-2xs"
                            >
                              <Check size={11} />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDialogState({ open: true, requestItem: req, action: 'reject' })}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-all cursor-pointer shadow-2xs"
                            >
                              <X size={11} />
                            </button>
                          </>
                        )}

                        {req.status === 'processing' && req.request_type === 'delete' && (
                          <button
                            type="button"
                            onClick={() => setDialogState({ open: true, requestItem: req, action: 'process_now' })}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-all cursor-pointer shadow-2xs"
                          >
                            <Trash2 size={11} />
                            <span>Erase Now</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination Footer ────────────────────────────── */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
            <span className="text-xs text-[var(--text-muted)]">
              Showing <span className="font-bold text-[var(--text-primary)]">{page * limit + 1}</span> to{' '}
              <span className="font-bold text-[var(--text-primary)]">{Math.min((page + 1) * limit, total)}</span> of{' '}
              <span className="font-bold text-[var(--text-primary)]">{total}</span>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="p-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--text-primary)] transition-all cursor-pointer"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-2 text-xs font-mono font-bold text-[var(--text-primary)]">
                {page + 1} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--text-primary)] transition-all cursor-pointer"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Detail Modal ───────────────────────────────────── */}
      {inspectItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert size={18} className="text-rose-400" />
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Privacy Request Details</h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectItem(null)}
                className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex flex-col gap-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">Request ID:</span>
                <span className="font-mono text-[var(--text-primary)]">{inspectItem.id}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">User Email:</span>
                <span className="font-mono font-bold text-[var(--text-primary)]">{inspectItem.email}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">User ID:</span>
                <span className="font-mono text-[var(--text-primary)]">{inspectItem.user_id}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">Request Type:</span>
                <RequestTypeBadge type={inspectItem.request_type} />
              </div>
              <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">Status:</span>
                <StatusBadge status={inspectItem.status} isOverdue={inspectItem.is_overdue} />
              </div>
              <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">45-Day Due Date:</span>
                <span className="font-mono text-[var(--text-primary)]">
                  {inspectItem.due_at ? new Date(inspectItem.due_at).toLocaleString() : '—'}
                </span>
              </div>
              {inspectItem.notes && (
                <div className="flex flex-col gap-1 py-1.5 border-b border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)] font-bold">User Submission Notes:</span>
                  <p className="p-2.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] font-mono text-[11px] m-0 whitespace-pre-wrap">
                    {inspectItem.notes}
                  </p>
                </div>
              )}
              {inspectItem.admin_notes && (
                <div className="flex flex-col gap-1 py-1.5">
                  <span className="text-[var(--text-muted)] font-bold">Administrative Log:</span>
                  <p className="p-2.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] font-mono text-[11px] m-0 whitespace-pre-wrap">
                    {inspectItem.admin_notes}
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setInspectItem(null)}
              className="mt-2 w-full py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ── Confirmation Dialog ────────────────────────────── */}
      <ConfirmDialog
        open={dialogState.open}
        title={
          dialogState.action === 'approve'
            ? 'Approve Privacy Request?'
            : dialogState.action === 'reject'
            ? 'Reject Privacy Request?'
            : 'Immediate Irreversible Erasure?'
        }
        message={
          dialogState.action === 'approve'
            ? `Approve data request for user "${dialogState.requestItem?.email}"? For deletion requests, this will arm the statutory 45-day erasure cooling timer and dispatch the confirmation email with cancellation link.`
            : dialogState.action === 'reject'
            ? `Reject privacy request for user "${dialogState.requestItem?.email}"? This action is terminal and will notify the user.`
            : `WARNING: This is a DESTRUCTIVE, IRREVERSIBLE operation. Immediate erasure will permanently purge all scans, findings, targets, and consent logs for user "${dialogState.requestItem?.user_id}". Unrelated tenant data is protected.`
        }
        confirmLabel={
          dialogState.action === 'approve'
            ? 'Confirm Approval'
            : dialogState.action === 'reject'
            ? 'Confirm Rejection'
            : 'Permanently Erase User Data'
        }
        variant={dialogState.action === 'approve' ? 'info' : 'danger'}
        loading={updateMutation.isPending || processMutation.isPending}
        onConfirm={handleConfirmAction}
        onCancel={() => setDialogState({ open: false })}
      />
    </div>
  );
}
