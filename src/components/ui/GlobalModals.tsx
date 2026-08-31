'use client';
// Path: src/components/ui/GlobalModals.tsx
// Authoritative Pentoolkit V2 Professional Global Modals Suite

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  LogOut,
  UserX,
  AlertTriangle,
  AlertOctagon,
  Info,
  Clock3,
  Loader2,
  X,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { SESSION_CLEARED_EVENT } from '@/lib/api/client';
import { useFocusTrap } from '@/hooks/use-focus-trap';

// ─── Backdrop ─────────────────────────────────────────────────────────────────

function Backdrop({ onClick, zIndex = 1000 }: { onClick?: () => void; zIndex?: number }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  if (!mounted) return null;
  return createPortal(
    <div
      role="presentation"
      onClick={onClick}
      className="fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-md transition-all duration-200 animate-in fade-in"
      style={{ zIndex }}
    />,
    document.body
  );
}

// ─── Modal Shell ──────────────────────────────────────────────────────────────

function ModalShell({
  children,
  zIndex = 1001,
  maxWidth = 'max-w-[480px]',
  titleId,
}: {
  children: React.ReactNode;
  zIndex?: number;
  maxWidth?: string;
  titleId?: string;
}) {
  const [mounted, setMounted] = useState(false);
  const trapRef = useFocusTrap(true);

  useEffect(() => {
    setMounted(true);
  }, []);
  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 flex items-center justify-center p-4 sm:p-6 pointer-events-none"
      style={{ zIndex }}
    >
      <div
        ref={trapRef as React.Ref<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full ${maxWidth} rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl overflow-hidden pointer-events-auto flex flex-col transition-all duration-200 animate-in fade-in zoom-in-95`}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. SESSION EXPIRED MODAL
// ─────────────────────────────────────────────────────────────────────────────

export function SessionExpiredModal() {
  const [show, setShow] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const handler = () => setShow(true);
    window.addEventListener(SESSION_CLEARED_EVENT, handler);
    window.addEventListener('session-expired', handler);
    return () => {
      window.removeEventListener(SESSION_CLEARED_EVENT, handler);
      window.removeEventListener('session-expired', handler);
    };
  }, []);

  useEffect(() => {
    if (!show) return;
    setCountdown(30);
    timerRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(timerRef.current!);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [show]);

  useEffect(() => {
    if (show && countdown === 0) window.location.href = '/login';
  }, [show, countdown]);

  const handleLogin = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    window.location.href = '/login';
  };

  if (!show) return null;

  const progress = ((30 - countdown) / 30) * 100;

  return (
    <>
      <Backdrop zIndex={2000} />
      <ModalShell zIndex={2001} maxWidth="max-w-[480px]" titleId="session-expired-title">
        {/* Top subtle highlight */}
        <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500" />

        <div className="p-6 sm:p-7 space-y-5">
          {/* Header */}
          <div className="flex items-start gap-4">
            <div className="size-12 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 shadow-xs flex items-center justify-center shrink-0">
              <Clock3 size={24} strokeWidth={2.2} />
            </div>
            <div className="space-y-1 min-w-0 flex-1">
              <h2
                id="session-expired-title"
                className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)] m-0"
              >
                Session Expired
              </h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-amber-500/10 text-amber-500 border border-amber-500/20">
                Security Timeout
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-3.5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            <p className="m-0">
              You have been automatically signed out due to inactivity to protect your workspace security. Your active scans and assets remain safely preserved.
            </p>

            {/* Countdown bar */}
            <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-muted)]">Automatic redirect to login</span>
                <span className="font-mono font-bold text-amber-500">{countdown}s remaining</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--border-default)] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-1000"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Action */}
          <div className="pt-1">
            <button
              type="button"
              onClick={handleLogin}
              className="w-full py-3 px-4 text-xs sm:text-sm font-bold rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] shadow-md shadow-[var(--accent-primary)]/20 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Lock size={15} />
              <span>Log Back In Now</span>
            </button>
          </div>
        </div>
      </ModalShell>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. EMBEDDED CONFIRM DIALOG
// ─────────────────────────────────────────────────────────────────────────────

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  detail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'info';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  detail,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onCancel, loading]);

  if (!open) return null;

  return (
    <>
      <Backdrop onClick={() => { if (!loading) onCancel(); }} zIndex={1100} />
      <ModalShell zIndex={1101} maxWidth="max-w-[480px]" titleId="confirm-dialog-title">
        <div
          className={`h-1 w-full ${
            variant === 'danger'
              ? 'bg-gradient-to-r from-rose-500 to-red-600'
              : variant === 'warning'
              ? 'bg-gradient-to-r from-amber-400 to-orange-500'
              : 'bg-gradient-to-r from-indigo-500 to-violet-500'
          }`}
        />

        <div className="p-6 sm:p-7 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div
                className={`size-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                  variant === 'danger'
                    ? 'bg-rose-500/10 text-rose-500 border-rose-500/20 shadow-xs'
                    : variant === 'warning'
                    ? 'bg-amber-500/10 text-amber-500 border-amber-500/20 shadow-xs'
                    : 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20 shadow-xs'
                }`}
              >
                {variant === 'danger' ? (
                  <AlertOctagon size={22} strokeWidth={2.2} />
                ) : variant === 'warning' ? (
                  <AlertTriangle size={22} strokeWidth={2.2} />
                ) : (
                  <Info size={22} strokeWidth={2.2} />
                )}
              </div>

              <div className="space-y-1">
                <h3
                  id="confirm-dialog-title"
                  className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight m-0"
                >
                  {title}
                </h3>
                <span
                  className={`inline-flex items-center text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                    variant === 'danger'
                      ? 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                      : variant === 'warning'
                      ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                      : 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20'
                  }`}
                >
                  {variant === 'danger'
                    ? 'Emergency Action'
                    : variant === 'warning'
                    ? 'Confirmation Required'
                    : 'Action Notice'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="size-8 flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer disabled:opacity-40"
              aria-label="Close dialog"
            >
              <X size={16} />
            </button>
          </div>

          {/* Body */}
          <div className="space-y-3.5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            <p className="m-0 font-normal">{message}</p>
            {detail && (
              <div className="p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-start gap-2.5 text-xs text-[var(--text-muted)] font-mono">
                <span className="text-[var(--text-secondary)] shrink-0 font-bold">Note:</span>
                <span className="leading-normal text-[var(--text-secondary)]">{detail}</span>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all shadow-xs cursor-pointer disabled:opacity-40"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold rounded-xl text-white shadow-md transition-all cursor-pointer disabled:opacity-50 ${
                variant === 'danger'
                  ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/25 border border-rose-500/30'
                  : variant === 'warning'
                  ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/25 border border-amber-500/30'
                  : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/25 border border-indigo-500/30'
              }`}
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Processing…</span>
                </>
              ) : (
                confirmLabel
              )}
            </button>
          </div>
        </div>
      </ModalShell>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. UNSAVED CHANGES MODAL
// ─────────────────────────────────────────────────────────────────────────────

export interface UnsavedChangesModalProps {
  open: boolean;
  onLeave: () => void;
  onStay: () => void;
}

export function UnsavedChangesModal({ open, onLeave, onStay }: UnsavedChangesModalProps) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onStay();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onStay]);

  if (!open) return null;

  return (
    <>
      <Backdrop onClick={onStay} zIndex={1200} />
      <ModalShell zIndex={1201} maxWidth="max-w-[480px]" titleId="unsaved-changes-title">
        <div className="h-1 w-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500" />

        <div className="p-6 sm:p-7 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="size-11 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 shadow-xs flex items-center justify-center shrink-0">
                <AlertTriangle size={22} strokeWidth={2.2} />
              </div>
              <div className="space-y-1">
                <h3
                  id="unsaved-changes-title"
                  className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight m-0"
                >
                  Leave without saving?
                </h3>
                <span className="inline-flex items-center text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  Unsaved Configuration
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onStay}
              className="size-8 flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
              aria-label="Close dialog"
            >
              <X size={16} />
            </button>
          </div>

          <div className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            <p className="m-0">
              Your modifications and configured parameters will be discarded if you leave this page now.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onLeave}
              className="px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-rose-500 hover:text-rose-400 transition-all shadow-xs cursor-pointer"
            >
              Discard &amp; Leave
            </button>
            <button
              type="button"
              onClick={onStay}
              className="px-5 py-2.5 text-xs sm:text-sm font-bold rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] shadow-md shadow-[var(--accent-primary)]/20 transition-all cursor-pointer"
            >
              Keep Editing
            </button>
          </div>
        </div>
      </ModalShell>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. LOGOUT CONFIRM MODAL (Professional 480px Enterprise Width)
// ─────────────────────────────────────────────────────────────────────────────

export interface LogoutConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  onLogout: () => Promise<void> | void;
}

export function LogoutConfirmModal({ open, onCancel, onLogout }: LogoutConfirmModalProps) {
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onCancel, loading]);

  useEffect(() => {
    if (!open) setLoading(false);
  }, [open]);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await onLogout();
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <>
      <Backdrop onClick={() => { if (!loading) onCancel(); }} zIndex={1400} />
      <ModalShell zIndex={1401} maxWidth="max-w-[480px]" titleId="logout-dialog-title">
        {/* Top subtle highlight */}
        <div className="h-1 w-full bg-gradient-to-r from-rose-500 via-red-500 to-amber-500" />

        <div className="p-6 sm:p-7 space-y-5">
          {/* Top Bar with Badge and Close button */}
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-500 border border-rose-500/20 shadow-2xs">
              <span className="size-1.5 rounded-full bg-rose-500 animate-pulse" />
              Session Termination
            </span>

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

          {/* Hero Content */}
          <div className="flex flex-col items-center text-center space-y-3 pt-0.5">
            {/* Ambient frosted icon container */}
            <div className="size-14 rounded-2xl bg-rose-500/10 dark:bg-rose-500/15 text-rose-500 border border-rose-500/20 flex items-center justify-center shadow-md shadow-rose-500/10">
              <LogOut size={26} strokeWidth={2.2} />
            </div>

            <div className="space-y-1.5 max-w-sm">
              <h2
                id="logout-dialog-title"
                className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] m-0"
              >
                Sign out of Pentoolkit?
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] m-0 leading-relaxed">
                You will need to authenticate again to access your secure scans, reports, and tenant workspace.
              </p>
            </div>
          </div>

          {/* Security & Active Tasks Reassurance Note */}
          <div className="p-3.5 rounded-2xl bg-[var(--bg-elevated)]/70 border border-[var(--border-subtle)] flex items-center gap-3 text-left">
            <div className="size-8 rounded-xl bg-[var(--status-success)]/10 text-[var(--status-success)] border border-[var(--status-success)]/20 flex items-center justify-center shrink-0">
              <ShieldCheck size={16} strokeWidth={2.2} />
            </div>
            <div className="text-xs text-[var(--text-secondary)] leading-snug">
              <strong className="text-[var(--text-primary)] font-semibold">Telemetry protected:</strong> Active scan pipelines and scheduled fleets continue running safely on the server.
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="flex-1 py-2.5 px-4 text-xs sm:text-sm font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all shadow-xs cursor-pointer disabled:opacity-40 text-center"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loading}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-bold rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-md shadow-rose-600/25 border border-rose-500/30 transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Signing out…</span>
                </>
              ) : (
                <>
                  <LogOut size={15} strokeWidth={2.2} />
                  <span>Sign out</span>
                </>
              )}
            </button>
          </div>
        </div>
      </ModalShell>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. ORG ACCESS REVOKED MODAL
// ─────────────────────────────────────────────────────────────────────────────

const REVOKED_COUNTDOWN = 15;

export function OrgAccessRevokedBanner() {
  const router = useRouter();
  const [info, setInfo] = useState<{ org_name: string } | null>(null);
  const [countdown, setCountdown] = useState(REVOKED_COUNTDOWN);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as { org_id: string; org_name: string };
      setInfo({ org_name: detail?.org_name ?? 'the organization' });
      setCountdown(REVOKED_COUNTDOWN);
    };
    window.addEventListener('org-access-revoked', handler);
    return () => window.removeEventListener('org-access-revoked', handler);
  }, []);

  useEffect(() => {
    if (!info) return;
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(intervalRef.current!);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [info]);

  useEffect(() => {
    if (info && countdown === 0) handleDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown, info]);

  const handleDashboard = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setInfo(null);
    router.replace('/dashboard');
    setTimeout(() => window.location.reload(), 100);
  };

  if (!info) return null;

  const progress = ((REVOKED_COUNTDOWN - countdown) / REVOKED_COUNTDOWN) * 100;

  return (
    <>
      <Backdrop zIndex={3000} />
      <ModalShell zIndex={3001} maxWidth="max-w-[480px]" titleId="revoked-dialog-title">
        <div className="h-1 w-full bg-gradient-to-r from-orange-500 to-amber-500" />

        <div className="p-6 sm:p-7 space-y-5">
          <div className="flex items-start gap-4">
            <div className="size-12 rounded-2xl bg-orange-500/10 text-orange-400 border border-orange-500/20 shadow-xs flex items-center justify-center shrink-0">
              <UserX size={24} strokeWidth={2.2} />
            </div>
            <div className="space-y-1 min-w-0 flex-1">
              <h2
                id="revoked-dialog-title"
                className="text-lg sm:text-xl font-bold text-[var(--text-primary)] tracking-tight m-0"
              >
                Removed from organization
              </h2>
              <span className="inline-flex items-center text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-orange-500/10 text-orange-400 border border-orange-500/20">
                Access Revoked
              </span>
            </div>
          </div>

          <div className="space-y-4 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            <p className="m-0">
              You have been removed from <strong className="text-[var(--text-primary)]">{info.org_name}</strong>. You are being switched to your personal workspace.
            </p>

            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-muted)]">Switching workspace in</span>
                <span className="font-mono font-bold text-orange-400">{countdown}s</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--border-default)] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-1000"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={handleDashboard}
              className="w-full py-2.5 px-4 text-xs sm:text-sm font-bold rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 text-white shadow-md shadow-orange-500/25 transition-all cursor-pointer"
            >
              Go to Personal Dashboard
            </button>
          </div>
        </div>
      </ModalShell>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. GLOBAL MODALS WRAPPER
// ─────────────────────────────────────────────────────────────────────────────

export function GlobalModals() {
  return (
    <>
      <SessionExpiredModal />
      <OrgAccessRevokedBanner />
    </>
  );
}


