'use client';
// Path: src/components/ui/ConfirmDialog.tsx
// Authoritative Pentoolkit V2 Professional High-Fidelity Confirmation Modal

import React, { useEffect } from 'react';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import {
  AlertTriangle,
  AlertOctagon,
  Info,
  X,
  Loader2,
  ShieldAlert,
  Calendar,
  Crosshair,
  Clock,
  Lock,
  PauseCircle,
  PlayCircle,
  Trash2,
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
  badgeLabel,
  structuredDetails,
  onConfirm,
  onCancel,
}: Props) {
  const resolvedVariant = variant ?? (danger ? 'danger' : 'info');
  const trapRef = useFocusTrap(open);
  const titleId = 'confirm-dialog-title';

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onCancel, loading]);

  if (!open) return null;

  const defaultBadge =
    badgeLabel ||
    (resolvedVariant === 'danger'
      ? 'EMERGENCY ACTION'
      : resolvedVariant === 'warning'
      ? 'CONFIRMATION REQUIRED'
      : 'ACTION NOTICE');

  return (
    <div
      role="presentation"
      onClick={() => {
        if (!loading) onCancel();
      }}
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-md transition-all duration-200"
    >
      <div
        ref={trapRef as React.Ref<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl overflow-hidden flex flex-col transition-all transform duration-200 animate-in fade-in zoom-in-95 p-6 sm:p-8 space-y-6"
      >
        {/* ── 1. Top Header ───────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Soft Rounded Icon */}
            <div
              className={`size-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                resolvedVariant === 'danger'
                  ? 'bg-rose-500/10 text-rose-500 border-rose-500/20 shadow-xs'
                  : resolvedVariant === 'warning'
                  ? 'bg-amber-500/10 text-amber-500 border-amber-500/20 shadow-xs'
                  : 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20 shadow-xs'
              }`}
            >
              {resolvedVariant === 'danger' ? (
                <AlertTriangle size={24} strokeWidth={2} />
              ) : resolvedVariant === 'warning' ? (
                <AlertTriangle size={24} strokeWidth={2} />
              ) : (
                <Info size={24} strokeWidth={2} />
              )}
            </div>

            <div className="space-y-1">
              <h2
                id={titleId}
                className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] m-0"
              >
                {title}
              </h2>
              <span
                className={`inline-flex items-center text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md border ${
                  resolvedVariant === 'danger'
                    ? 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                    : resolvedVariant === 'warning'
                    ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                    : 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20'
                }`}
              >
                {defaultBadge}
              </span>
            </div>
          </div>

          {/* Close X Button */}
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="size-8 flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer disabled:opacity-40"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* ── 2. Warning Banner Card ──────────────────────────────────── */}
        <div
          className={`p-4 sm:p-5 rounded-2xl border flex items-start gap-4 ${
            resolvedVariant === 'danger'
              ? 'bg-rose-500/10 border-rose-500/20'
              : resolvedVariant === 'warning'
              ? 'bg-amber-500/10 border-amber-500/20'
              : 'bg-indigo-500/10 border-indigo-500/20'
          }`}
        >
          <div
            className={`size-10 rounded-xl flex items-center justify-center shrink-0 border ${
              resolvedVariant === 'danger'
                ? 'bg-rose-500/15 border-rose-500/25 text-rose-500'
                : resolvedVariant === 'warning'
                ? 'bg-amber-500/15 border-amber-500/25 text-amber-500'
                : 'bg-indigo-500/15 border-indigo-500/25 text-indigo-500'
            }`}
          >
            <ShieldAlert size={20} strokeWidth={2} />
          </div>

          <div className="space-y-1.5 text-xs sm:text-[13px] leading-relaxed">
            <div
              className={`font-bold text-sm tracking-tight ${
                resolvedVariant === 'danger'
                  ? 'text-rose-500'
                  : resolvedVariant === 'warning'
                  ? 'text-amber-500'
                  : 'text-indigo-400'
              }`}
            >
              {structuredDetails?.warningTitle ||
                (resolvedVariant === 'danger'
                  ? 'This will immediately pause the schedule'
                  : 'Confirm action to proceed')}
            </div>

            <p className="m-0 text-[var(--text-secondary)] font-normal leading-relaxed">
              {structuredDetails?.warningText || message}
            </p>

            {(structuredDetails?.warningSubtext || detail) && (
              <p className="m-0 text-[var(--text-muted)] text-xs pt-0.5 leading-relaxed">
                {structuredDetails?.warningSubtext || detail}
              </p>
            )}
          </div>
        </div>

        {/* ── Optional Error Banner ──────────────────────────────────── */}
        {error && (
          <div className="p-3.5 rounded-2xl border border-rose-500/30 bg-rose-500/15 text-rose-300 text-xs flex items-center gap-2.5 animate-in fade-in duration-200">
            <AlertOctagon size={16} className="text-rose-400 shrink-0" />
            <span className="font-semibold leading-relaxed">{error}</span>
          </div>
        )}

        {/* ── 3. Structured Details Grid (e.g. Schedule Details) ──────── */}
        {structuredDetails?.target && (
          <div className="space-y-2.5">
            <h3 className="text-xs sm:text-sm font-bold tracking-tight text-[var(--text-primary)] m-0">
              {structuredDetails.sectionTitle || 'Schedule Details'}
            </h3>

            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/40 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] gap-4 sm:gap-0">
              {/* Col 1: Schedule Name */}
              <div className="flex items-start gap-3 sm:pr-4">
                <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/20">
                  <Calendar size={15} />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                    Schedule Name
                  </span>
                  <span className="text-xs font-bold text-[var(--text-primary)] block truncate" title={structuredDetails.scheduleName}>
                    {structuredDetails.scheduleName || 'Daily Scan Schedule'}
                  </span>
                  {structuredDetails.scheduleSubname && (
                    <span className="text-[10px] text-[var(--text-muted)] font-mono block truncate">
                      ({structuredDetails.scheduleSubname})
                    </span>
                  )}
                </div>
              </div>

              {/* Col 2: Target */}
              <div className="flex items-start gap-3 sm:px-4 pt-3 sm:pt-0">
                <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/20">
                  <Crosshair size={15} />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                    Target
                  </span>
                  <span className="text-xs font-bold text-[var(--text-primary)] block truncate font-mono" title={structuredDetails.target}>
                    {structuredDetails.target}
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] block">
                    {structuredDetails.targetCount || '1 target'}
                  </span>
                </div>
              </div>

              {/* Col 3: Next Scheduled Run */}
              <div className="flex items-start gap-3 sm:pl-4 pt-3 sm:pt-0">
                <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/20">
                  <Clock size={15} />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                    Next Scheduled Run
                  </span>
                  <span className="text-xs font-bold text-[var(--text-primary)] block truncate">
                    {structuredDetails.nextRun || 'Scheduled'}
                  </span>
                  {structuredDetails.nextRunRelative && (
                    <span className="text-[10px] text-[var(--text-muted)] block">
                      ({structuredDetails.nextRunRelative})
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── 4. What Happens Next Info Box ───────────────────────────── */}
        <div className="p-4 sm:p-4.5 rounded-2xl border border-amber-500/20 bg-amber-500/10 flex items-start gap-3.5 text-xs text-amber-300">
          <div className="size-6 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
            <Info size={14} strokeWidth={2.4} />
          </div>

          <div className="space-y-1">
            <div className="font-bold text-xs text-amber-400">What happens next?</div>
            <div className="flex flex-wrap items-center gap-x-3 text-xs text-[var(--text-secondary)] font-normal leading-relaxed">
              {(structuredDetails?.whatHappensNext || [
                'All future executions will be paused',
                'Running scans will be allowed to complete',
                'You can resume anytime',
              ]).map((item, idx) => (
                <span key={idx} className="flex items-center gap-1.5">
                  <span className="text-amber-400">•</span>
                  <span>{item}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* ── 5. Action Buttons & Security Footer ──────────────────────── */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="px-6 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all shadow-xs cursor-pointer disabled:opacity-40"
            >
              {cancelLabel}
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className={`inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-bold rounded-xl text-white shadow-md transition-all cursor-pointer disabled:opacity-50 ${
                resolvedVariant === 'danger'
                  ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/25'
                  : resolvedVariant === 'warning'
                  ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/25'
                  : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/25'
              }`}
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Processing…</span>
                </>
              ) : (
                <>
                  {resolvedVariant === 'danger' ? (
                    <PauseCircle size={15} strokeWidth={2.4} />
                  ) : confirmLabel.toLowerCase().includes('resume') ? (
                    <PlayCircle size={15} strokeWidth={2.4} />
                  ) : confirmLabel.toLowerCase().includes('delete') ? (
                    <Trash2 size={15} strokeWidth={2.4} />
                  ) : null}
                  <span>{confirmLabel}</span>
                </>
              )}
            </button>
          </div>

          {/* Audit & Security notice */}
          <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)] text-center">
            <Lock size={12} className="text-[var(--text-muted)]" />
            <span>This action is logged for audit and security purposes.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
