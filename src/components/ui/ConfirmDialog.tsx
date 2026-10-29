'use client';
// Path: src/components/ui/ConfirmDialog.tsx
// Authoritative Pentoolkit V2 Professional High-Fidelity Confirmation Modal

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import {
  AlertTriangle,
  Info,
  X,
  Loader2,
  Trash2,
  PauseCircle,
  PlayCircle,
  Lock,
} from 'lucide-react';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';

export interface StructuredDetails {
  warningTitle?: string;
  warningText?: string;
  warningSubtext?: string;
  sectionTitle?: string;
  scheduleName?: string;
  scheduleSubname?: string;
  target?: string;
  targetCount?: string;
  nextRun?: string;
  nextRunRelative?: string;
  whatHappensNext?: string[];
  auditLogged?: boolean;
}

interface Props {
  open: boolean;
  title: string;
  message: string;
  detail?: string;
  error?: string | null;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  variant?: 'danger' | 'warning' | 'info';
  loading?: boolean;
  badgeLabel?: string;
  structuredDetails?: StructuredDetails;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  message,
  detail,
  error,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  variant,
  loading = false,
  structuredDetails,
  onConfirm,
  onCancel,
}: Props) {
  const resolvedVariant = variant ?? (danger ? 'danger' : 'info');
  const trapRef = useFocusTrap(open);
  const titleId = 'confirm-dialog-title';

  const isPause =
    confirmLabel.toLowerCase().includes('pause') || title.toLowerCase().includes('pause');
  const isResume =
    confirmLabel.toLowerCase().includes('resume') ||
    title.toLowerCase().includes('resume') ||
    confirmLabel.toLowerCase().includes('activate');
  const isDelete =
    !isPause &&
    !isResume &&
    (confirmLabel.toLowerCase().includes('delete') ||
      confirmLabel.toLowerCase().includes('remove') ||
      confirmLabel.toLowerCase().includes('terminate') ||
      title.toLowerCase().includes('delete') ||
      resolvedVariant === 'danger');

  const isSchedule =
    title.toLowerCase().includes('schedule') ||
    confirmLabel.toLowerCase().includes('schedule');

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    window.addEventListener('keydown', handler);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handler);
    };
  }, [open, onCancel, loading]);

  if (!open || typeof document === 'undefined') return null;

  const displayMessage = structuredDetails?.warningText || message;
  const displayDetail = structuredDetails?.warningSubtext || detail;

  const defaultInstructions = isDelete
    ? isSchedule
      ? [
          'All future automated executions will be terminated',
          'Completed scan reports and findings remain preserved in your history',
          'You can re-create or configure a new schedule anytime',
        ]
      : [
          'The scan record and all associated findings will be removed',
          'Historical reports referencing this scan will no longer display its data',
          'This action cannot be undone',
        ]
    : isPause
    ? [
        'All future executions will be paused',
        'Running scans will be allowed to complete',
        'You can resume anytime',
      ]
    : isResume
    ? [
        'Automated scan runs will resume according to configured cadence',
        'Upcoming scheduled tasks will be dispatched to the scanner fleet',
        'You can pause the schedule anytime',
      ]
    : [
        'Changes will take effect immediately upon confirmation',
        'Configuration records and audit history will be updated',
      ];

  const resolvedInstructions =
    structuredDetails?.whatHappensNext && structuredDetails.whatHappensNext.length > 0
      ? structuredDetails.whatHappensNext
      : defaultInstructions;

  return createPortal(
    <div
      role="presentation"
      onClick={() => {
        if (!loading) onCancel();
      }}
      style={{
        animation: 'ptk-fade-in 0.22s ease',
        background: 'rgba(0,0,0,0.4)',
        backdropFilter: 'blur(3px)',
        WebkitBackdropFilter: 'blur(3px)',
      }}
      className="fixed inset-0 z-[1100] flex items-center justify-center p-4"
    >
      <div
        ref={trapRef as React.Ref<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'ptk-dialog-in 0.3s cubic-bezier(0.16,1,0.3,1)' }}
        className="w-full max-w-[520px] rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* 3px accent bar — outside padding so it spans full width */}
        <div style={{
          height: 3, flexShrink: 0,
          background: isDelete ? 'var(--sev-high-text)' : resolvedVariant === 'warning' ? 'var(--sev-medium-text)' : 'var(--accent-primary)',
        }} />
        {/* Content wrapper with padding */}
        <div className="p-5 sm:p-6 space-y-4 flex flex-col">
        {/* ── 1. Top Header ───────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-10 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center shrink-0">
              {isDelete ? (
                <Trash2 size={18} strokeWidth={2} className="text-[var(--sev-high-text)]" />
              ) : isPause || resolvedVariant === 'warning' ? (
                <AlertTriangle size={18} strokeWidth={2} className="text-amber-500" />
              ) : isResume ? (
                <PlayCircle size={18} strokeWidth={2} className="text-emerald-500" />
              ) : (
                <Info size={18} strokeWidth={2} className="text-[var(--accent-primary)]" />
              )}
            </div>

            <h2
              id={titleId}
              className="text-lg font-bold text-[var(--text-primary)] tracking-tight m-0 leading-tight"
              title={title}
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="size-7 flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition cursor-pointer disabled:opacity-40 shrink-0 mt-0.5"
            aria-label="Close dialog"
          >
            <X size={16} />
          </button>
        </div>

        {/* ── 2. Message Body ────────────────────────────────────────── */}
        <div className="space-y-1.5 leading-relaxed">
          <p className="m-0 text-sm font-semibold text-[var(--text-primary)]">
            {displayMessage}
          </p>

          {displayDetail && (
            <p className="m-0 text-sm text-[var(--text-secondary)] leading-relaxed">
              {displayDetail}
            </p>
          )}
        </div>

        {/* ── Optional Error Banner ──────────────────────────────────── */}
        {error && <ErrorRetryBanner error={error} compact showRequestId={false} />}

        {/* ── 3. Structured Details (if provided) ───────────────────── */}
        {structuredDetails?.target && (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/40 p-3 space-y-1.5 text-xs">
            {structuredDetails.scheduleName && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--text-muted)] font-medium">Scope</span>
                <span className="font-semibold text-[var(--text-primary)] truncate">
                  {structuredDetails.scheduleName}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[var(--text-muted)] font-medium">Target</span>
              <span className="font-mono font-semibold text-[var(--text-primary)] truncate">
                {structuredDetails.target}
              </span>
            </div>
            {structuredDetails.nextRun && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--text-muted)] font-medium">Next run</span>
                <span className="text-[var(--text-secondary)] font-medium">
                  {structuredDetails.nextRun}
                </span>
              </div>
            )}
          </div>
        )}

        {/* ── 4. Instructions: What Happens Next ─────────────────────── */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 p-3 sm:p-3.5 space-y-2 text-xs">
          <div className="flex items-center gap-2 text-[var(--text-primary)] font-bold text-xs">
            <Info size={14} className="text-[var(--text-secondary)] shrink-0" />
            <span>What happens next?</span>
          </div>
          <ul className="m-0 p-0 list-none space-y-1.5 text-[var(--text-secondary)] text-xs">
            {resolvedInstructions.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2 leading-relaxed">
                <span className="text-[var(--text-muted)] font-bold select-none">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* ── 5. Action Buttons ──────────────────────────────────────── */}
        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="h-10 px-5 text-sm font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] transition cursor-pointer disabled:opacity-40"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex items-center justify-center gap-2 h-10 px-6 text-sm font-bold rounded-xl text-white shadow-sm transition-colors cursor-pointer disabled:opacity-50 ${
              isDelete
                ? 'bg-red-600 hover:bg-red-700 active:bg-red-800'
                : isPause || resolvedVariant === 'warning'
                ? 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800'
                : isResume
                ? 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800'
                : 'bg-[var(--accent-primary)] hover:opacity-90'
            }`}
          >
            {loading ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                <span>Processing…</span>
              </>
            ) : (
              <>
                {isDelete ? (
                  <Trash2 size={13} strokeWidth={2.2} />
                ) : isPause ? (
                  <PauseCircle size={13} strokeWidth={2.2} />
                ) : isResume ? (
                  <PlayCircle size={13} strokeWidth={2.2} />
                ) : null}
                <span>{confirmLabel}</span>
              </>
            )}
          </button>
        </div>

        {/* ── 6. Audit & Security Notice ─────────────────────────────── */}
        <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono text-[var(--text-muted)] text-center pt-0.5">
          <Lock size={10} className="text-[var(--text-muted)]" />
          <span>This action is logged for audit and security purposes.</span>
        </div>
        </div>{/* end content wrapper */}
      </div>
    </div>,
    document.body
  );
}
