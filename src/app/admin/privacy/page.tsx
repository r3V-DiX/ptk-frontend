// Path: src/app/admin/privacy/page.tsx
// Authoritative Pentoolkit V2 DPDP & Privacy / GDPR Deletion & Retention Governance

'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ShieldAlert,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import CountUp from '@/components/ui/CountUp';
import { useToast } from '@/contexts/toast-context';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

interface PrivacyRequestItem {
  id: string;
  user_id: string;
  request_type: 'EXPORT' | 'DELETE' | 'REVOKE_CONSENT' | string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'REJECTED' | 'CANCELLED' | string;
  admin_notes?: string | null;
  deletion_scheduled_at?: string | null;
  resolved_by?: string | null;
  created_at: string;
}

interface PrivacyRequestsResponse {
  total: number;
  items: PrivacyRequestItem[];
}

export default function AdminPrivacyPage() {
  const { success: showSuccess, error: showError } = useToast();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(0);
  const limit = 20;

  // Confirm dialog state
  const [dialogState, setDialogState] = useState<{
    open: boolean;
    requestId?: string;
    action?: 'approve' | 'reject';
  }>({ open: false });

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery<PrivacyRequestsResponse>({
    queryKey: ['admin', 'privacy', 'requests', { status: statusFilter, page }],
    queryFn: async () => {
      const params: Record<string, string | number> = {
        skip: page * limit,
        limit,
      };
      if (statusFilter !== 'ALL') params.status = statusFilter;

      const res = await ptkClient.get('/api/v1/privacy/admin/requests', { params });
      const raw = res.data;
      return {
        total: raw.total ?? (Array.isArray(raw.data) ? raw.data.length : 0),
        items: raw.data ?? raw.items ?? [],
      };
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ requestId, status, notes }: { requestId: string; status: string; notes?: string }) => {
      await ptkClient.patch(`/api/v1/privacy/admin/requests/${requestId}`, {
        status,
        admin_notes: notes || `Admin updated status to ${status}`,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'privacy'] });
      showSuccess('Privacy request updated successfully');
      setDialogState({ open: false });
    },
    onError: (err: { response?: { data?: { message?: string } }; message?: string }) => {
      showError('Action Failed', err?.response?.data?.message || err?.message || 'Failed to update privacy request');
    },
  });

  const items = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / limit);

  const pendingCount = items.filter((r) => r.status === 'PENDING').length;
  const deleteCount = items.filter((r) => r.request_type === 'DELETE').length;

  const handleConfirmAction = () => {
    if (!dialogState.requestId || !dialogState.action) return;
    const newStatus = dialogState.action === 'approve' ? 'PROCESSING' : 'REJECTED';
    updateMutation.mutate({ requestId: dialogState.requestId, status: newStatus });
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
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Total Privacy Requests
            </span>
            <div className="mt-3 font-mono text-3xl font-black text-[var(--text-primary)]">
              <CountUp target={total} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Data export, delete, and consent logs</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              Pending Admin Review
            </span>
            <div className="mt-3 font-mono text-3xl font-black text-amber-400">
              <CountUp target={pendingCount} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Requires statutory officer approval</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
              Account Deletion Requests
            </span>
            <div className="mt-3 font-mono text-3xl font-black text-rose-400">
              <CountUp target={deleteCount} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Subject to 45-day cancellation grace</span>
          </div>
        </div>
      </section>

      {/* ── Filters Toolbar ────────────────────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Filter:</span>
          {['ALL', 'PENDING', 'PROCESSING', 'COMPLETED', 'REJECTED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(0);
              }}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border-[var(--accent-border)] shadow-2xs'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* ── Main Privacy Requests Table ───────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex flex-col items-center justify-center gap-3">
            <RefreshCw size={24} className="animate-spin text-[var(--accent-primary)]" />
            <span className="text-xs font-mono text-[var(--text-muted)]">Querying compliance logs...</span>
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-xs text-rose-400">
            Failed to load privacy requests. {error instanceof Error ? error.message : 'Unknown error'}
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-xs text-[var(--text-muted)]">
            No compliance or data deletion requests recorded.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-3.5 px-4 font-bold">Request ID</th>
                  <th className="py-3.5 px-4 font-bold">Type</th>
                  <th className="py-3.5 px-4 font-bold">Status</th>
                  <th className="py-3.5 px-4 font-bold">User</th>
                  <th className="py-3.5 px-4 font-bold">Created</th>
                  <th className="py-3.5 px-4 font-bold">Erasure Schedule</th>
                  <th className="py-3.5 px-4 font-bold text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {items.map((req) => (
                  <tr key={req.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-[var(--text-primary)]">
                      {req.id}
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <span className="px-2 py-0.5 rounded-md font-bold text-[10px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)]">
                        {req.request_type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full font-mono font-bold text-[10px] border ${
                        req.status === 'PENDING'
                          ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                          : req.status === 'PROCESSING'
                          ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                          : req.status === 'COMPLETED'
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                      }`}>
                        {req.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-[var(--text-secondary)]">
                      {req.user_id}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-[var(--text-muted)]">
                      {new Date(req.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px]">
                      {req.deletion_scheduled_at ? (
                        <span className="text-rose-400 font-bold">
                          {new Date(req.deletion_scheduled_at).toLocaleDateString()}
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)]">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {req.status === 'PENDING' ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setDialogState({ open: true, requestId: req.id, action: 'approve' })}
                            className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 transition-colors cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => setDialogState({ open: true, requestId: req.id, action: 'reject' })}
                            className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-rose-500/15 text-rose-400 border border-rose-500/30 hover:bg-rose-500/25 transition-colors cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] font-mono text-[var(--text-muted)]">Resolved</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>
            Showing <strong className="text-[var(--text-primary)]">{items.length}</strong> of{' '}
            <strong className="text-[var(--text-primary)]">{total}</strong> requests
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
              {page + 1} / {Math.max(1, totalPages)}
            </span>
            <button
              type="button"
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => p + 1)}
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={dialogState.open}
        title={dialogState.action === 'approve' ? 'Approve Privacy Request' : 'Reject Privacy Request'}
        message={
          dialogState.action === 'approve'
            ? 'Approving this request will initiate statutory processing. For account deletion requests, a 45-day erasure timer will be armed and the user will receive a cancellation token.'
            : 'Are you sure you want to reject this data subject request?'
        }
        confirmLabel={dialogState.action === 'approve' ? 'Approve & Schedule' : 'Reject Request'}
        danger={dialogState.action === 'reject'}
        onConfirm={handleConfirmAction}
        onCancel={() => setDialogState({ open: false })}
      />
    </div>
  );
}
