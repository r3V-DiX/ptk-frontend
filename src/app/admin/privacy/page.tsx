// Path: src/app/admin/privacy/page.tsx
// Authoritative Pentoolkit V2 DPDP & Privacy / GDPR Deletion & Retention Governance (FE-V2-ADMIN-PARITY-1)

'use client';

import React, { useState } from 'react';
import {
  ShieldAlert,
  RefreshCw,
  AlertTriangle,
  Radio,
} from 'lucide-react';
import {
  usePlatformPrivacyRequests,
  usePlatformPrivacyStats,
  useUpdatePlatformPrivacyRequest,
  useProcessPlatformPrivacyRequest,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformPrivacyRequestItem } from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { PrivacyKpiCards } from './_components/PrivacyKpiCards';
import { PrivacyTable } from './_components/PrivacyTable';
import { PrivacyDetailModal } from './_components/PrivacyDetailModal';

export default function AdminPrivacyPage() {
  const { success: showSuccess, error: showError } = useToast();

  const [autoPoll, setAutoPoll] = useState(true);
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

  // Detail modal
  const [inspectItem, setInspectItem] = useState<PlatformPrivacyRequestItem | null>(null);

  const { data: statsData } = usePlatformPrivacyStats();
  const { data, isLoading, isError, error, refetch, isFetching, dataUpdatedAt } = usePlatformPrivacyRequests(
    {
      status: statusFilter !== 'ALL' ? statusFilter.toLowerCase() : undefined,
      overdue_only: overdueOnly || undefined,
      limit,
      offset: page * limit,
    },
    { refetchInterval: autoPoll ? 15_000 : false }
  );

  const updateMutation = useUpdatePlatformPrivacyRequest();
  const processMutation = useProcessPlatformPrivacyRequest();

  const items = data?.items || [];
  const total = data?.total || 0;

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

  const secondsAgo = dataUpdatedAt ? Math.max(0, Math.floor((Date.now() - dataUpdatedAt) / 1000)) : 0;
  const updatedString = secondsAgo === 0 ? 'just now' : `${secondsAgo}s ago`;

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── 1. Top Summary & Action Header ───────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center">
              <ShieldAlert size={20} strokeWidth={2.4} />
            </div>
            <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
              DPDP &amp; Privacy Governance
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 shadow-2xs">
              <span className="size-2 rounded-full bg-rose-400 shadow-sm shadow-rose-400/50" />
              Statutory Enforcement
            </span>
          </div>

          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
            <span>India DPDP Act 2023</span>
            <span>·</span>
            <span>EU GDPR Ready</span>
            <span>·</span>
            <span>45-Day Erasure Cooling</span>
            <span>·</span>
            <span>Updated {updatedString}</span>
          </p>
        </div>

        {/* Polling & Refresh Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-elevated)] px-3 py-2.5 border border-[var(--border-default)] rounded-xl shadow-2xs hover:bg-[var(--bg-hover)] transition-colors">
            <input
              type="checkbox"
              checked={autoPoll}
              onChange={(e) => setAutoPoll(e.target.checked)}
              className="rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer"
            />
            <span className="flex items-center gap-1.5">
              <Radio size={13} className={autoPoll ? 'text-emerald-500 animate-pulse' : 'text-[var(--text-muted)]'} />
              <span>Auto-poll (15s)</span>
            </span>
          </label>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              strokeWidth={2.4}
              className={isFetching || isLoading ? 'animate-spin text-rose-500' : 'text-[var(--text-muted)]'}
            />
            <span>Poll Now</span>
          </button>
        </div>
      </div>

      {/* ── 2. Telemetry KPI Strip ───────────────────────────────────────── */}
      <PrivacyKpiCards stats={stats} />

      {/* ── 3. Filters & Search Section ─────────────────────────────────── */}
      <section aria-labelledby="privacy-table-title" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-0.5">
          <h2 id="privacy-table-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-rose-500" />
            Data Subject Requests &amp; Erasure Queue
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">
            Showing <strong className="text-[var(--text-primary)]">{items.length}</strong> of{' '}
            <strong className="text-[var(--text-primary)]">{total}</strong> statutory requests
          </span>
        </div>

        {/* Filter bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOverdueOnly(!overdueOnly);
                setPage(0);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer shadow-2xs ${
                overdueOnly
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                  : 'border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <AlertTriangle size={14} className={overdueOnly ? 'text-rose-400 animate-pulse' : 'text-[var(--text-muted)]'} />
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
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-gradient-to-r from-rose-500 to-red-600 text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* ── 4. Requests Table ─────────────────────────────────────────── */}
        <PrivacyTable
          items={items}
          isLoading={isLoading}
          isError={isError}
          error={error}
          total={total}
          page={page}
          limit={limit}
          onInspect={setInspectItem}
          onRequestAction={(req, action) => setDialogState({ open: true, requestItem: req, action })}
          onPageChange={setPage}
        />
      </section>

      {/* ── 5. Detail Modal ─────────────────────────────────────────────── */}
      {inspectItem && (
        <PrivacyDetailModal
          requestItem={inspectItem}
          onApprove={() => {
            const item = inspectItem;
            setInspectItem(null);
            setDialogState({ open: true, requestItem: item, action: 'approve' });
          }}
          onReject={() => {
            const item = inspectItem;
            setInspectItem(null);
            setDialogState({ open: true, requestItem: item, action: 'reject' });
          }}
          onClose={() => setInspectItem(null)}
        />
      )}

      {/* ── 6. Confirmation Dialog ──────────────────────────────────────── */}
      <ConfirmDialog
        open={dialogState.open}
        title={
          dialogState.action === 'approve'
            ? 'Approve Privacy Request'
            : dialogState.action === 'reject'
            ? 'Reject Privacy Request'
            : 'Immediate Irreversible Erasure'
        }
        badgeLabel={
          dialogState.action === 'process_now'
            ? 'STATUTORY DELETION'
            : dialogState.action === 'reject'
            ? 'REQUEST REJECTION'
            : 'SLA APPROVAL'
        }
        message={
          dialogState.action === 'approve'
            ? `Approve data request for user "${dialogState.requestItem?.email}"? This will arm the statutory 45-day erasure cooling timer and dispatch the confirmation email.`
            : dialogState.action === 'reject'
            ? `Reject privacy request for user "${dialogState.requestItem?.email}"? This action is terminal and will record administrative justification.`
            : `WARNING: This is a DESTRUCTIVE, IRREVERSIBLE operation. Immediate erasure will permanently purge all scans, findings, targets, and consent logs for user "${dialogState.requestItem?.user_id}".`
        }
        detail={
          dialogState.action === 'process_now'
            ? 'All associated personal data will be irrevocably expunged across database clusters.'
            : 'Statutory DPDP timers and audit logs will be updated accordingly.'
        }
        structuredDetails={
          dialogState.requestItem
            ? {
                warningTitle:
                  dialogState.action === 'process_now'
                    ? 'Irreversible Data Deletion Warning'
                    : dialogState.action === 'reject'
                    ? 'Request Rejection Warning'
                    : 'Statutory Approval Notice',
                warningText: `Target Data Subject: ${dialogState.requestItem.email}`,
                warningSubtext: `Request ID: ${dialogState.requestItem.id} · Type: ${dialogState.requestItem.request_type.toUpperCase()}`,
                sectionTitle: 'Privacy Request Parameters',
                scheduleName: dialogState.requestItem.email,
                scheduleSubname: `User ID: ${dialogState.requestItem.user_id}`,
                target: `Type: ${dialogState.requestItem.request_type.toUpperCase()}`,
                targetCount: `Status: ${dialogState.requestItem.status.toUpperCase()}`,
                nextRun: dialogState.requestItem.due_at ? `Due: ${new Date(dialogState.requestItem.due_at).toLocaleDateString()}` : 'No SLA Set',
                whatHappensNext: [
                  dialogState.action === 'process_now'
                    ? 'All user telemetry and scans are permanently expunged'
                    : dialogState.action === 'reject'
                    ? 'Request is closed and user is notified'
                    : '45-day erasure cooling window is initiated',
                  'Tamper-evident audit log entry is recorded',
                  'Compliance register is updated',
                ],
                auditLogged: true,
              }
            : undefined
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
