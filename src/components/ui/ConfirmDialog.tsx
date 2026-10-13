'use client';
// Path: src/components/ui/ConfirmDialog.tsx
// Authoritative Pentoolkit V2 Professional High-Fidelity Confirmation Modal

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import {
  AlertTriangle,
  AlertOctagon,
  Info,
  X,
  Loader2,
  Trash2,
  PauseCircle,
  PlayCircle,
  Lock,
} from 'lucide-react';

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
      className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-md transition-all duration-150 animate-in fade-in"
    >
      <div
        ref={trapRef as React.Ref<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl overflow-hidden flex flex-col transition-all transform duration-150 animate-in fade-in zoom-in-95 p-5 sm:p-6 space-y-4"
      >
        {/* ── 1. Top Header ───────────────────────────────────────────── */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center shrink-0">
              {isDelete ? (
                <Trash2 size={15} strokeWidth={2} className="text-[var(--text-secondary)]" />
              ) : isPause || resolvedVariant === 'warning' ? (
                <AlertTriangle size={15} strokeWidth={2} className="text-amber-500" />
              ) : isResume ? (
                <PlayCircle size={15} strokeWidth={2} className="text-emerald-500" />
              ) : (
                <Info size={15} strokeWidth={2} className="text-[var(--text-secondary)]" />
              )}
            </div>

            <h2
              id={titleId}
              className="text-base font-bold text-[var(--text-primary)] tracking-tight truncate m-0"
              title={title}
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="size-7 flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition cursor-pointer disabled:opacity-40 shrink-0"
            aria-label="Close dialog"
          >
            <X size={15} />
          </button>
        </div>

        {/* ── 2. Message Body (Bold, clean, zero red backgrounds) ────── */}
        <div className="space-y-1.5 text-xs sm:text-[13px] leading-relaxed">
          <p className="m-0 font-medium text-[var(--text-primary)]">
            {displayMessage}
          </p>

          {displayDetail && (
            <p className="m-0 text-[var(--text-muted)] leading-relaxed">
              {displayDetail}
            </p>
          )}
        </div>

        {/* ── Optional Error Banner ──────────────────────────────────── */}
        {error && (
          <div className="p-2.5 rounded-lg border border-red-500/30 bg-red-500/10 text-red-500 dark:text-red-400 text-xs flex items-center gap-2 animate-in fade-in duration-150">
            <AlertOctagon size={14} className="shrink-0" />
            <span className="font-medium leading-relaxed">{error}</span>
          </div>
        )}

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
        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="h-9 px-4 text-xs font-semibold rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] transition cursor-pointer disabled:opacity-40"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold rounded-lg text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50 ${
              isDelete
                ? 'bg-red-600 hover:bg-red-700 active:bg-red-800'
                : isPause || resolvedVariant === 'warning'
                ? 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800'
                : isResume
                ? 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800'
                : 'bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200'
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
      </div>
    </div>,
    document.body
  );
}
