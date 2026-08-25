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
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { SESSION_CLEARED_EVENT } from '@/lib/api/client';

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
      className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-all duration-200"
      style={{ zIndex }}
    />,
    document.body
  );
}

// ─── Modal Shell ──────────────────────────────────────────────────────────────

function ModalShell({
  children,
  zIndex = 1001,
  maxWidth = 'max-w-md',
}: {
  children: React.ReactNode;
  zIndex?: number;
  maxWidth?: string;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  if (!mounted) return null;
  return createPortal(
    <div
      className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none"
      style={{ zIndex }}
    >
      <div
        className={`w-full ${maxWidth} rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl overflow-hidden pointer-events-auto transform duration-200 transition-all flex flex-col`}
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

  return (
    <>
      <Backdrop zIndex={2000} />
      <ModalShell zIndex={2001} maxWidth="max-w-md">
        <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500" />
        <div className="p-6 pb-4 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex items-start gap-4">
          <div className="size-11 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0 shadow-md shadow-amber-500/15">
            <Clock3 size={22} strokeWidth={2.2} />
          </div>
          <div>
            <h3 className="text-lg font-black tracking-tight text-[var(--text-primary)] m-0">
              Session Expired
            </h3>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md mt-1 bg-amber-500/15 text-amber-400 border border-amber-500/30">
              Security Timeout
            </span>
          </div>
        </div>

        <div className="p-6 py-5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed space-y-4">
          <p className="m-0">
            You've been automatically signed out due to inactivity. Your data has been securely preserved.
          </p>

          <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] flex items-center justify-between">
            <span className="text-xs text-[var(--text-muted)]">Automatic redirect to login</span>
            <span className="font-mono text-xs font-bold text-amber-400">
              {countdown}s remaining
            </span>
          </div>
        </div>

        <div className="p-5 sm:px-6 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30">
          <button
            type="button"
            onClick={handleLogin}
            className="w-full py-2.5 px-4 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white shadow-md shadow-indigo-500/25 transition-all cursor-pointer"
          >
            Log Back In Now
          </button>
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
      <ModalShell zIndex={1101} maxWidth="max-w-md">
        <div
          className={`h-1 w-full ${
            variant === 'danger'
              ? 'bg-gradient-to-r from-rose-500 via-red-500 to-amber-500'
              : variant === 'warning'
              ? 'bg-gradient-to-r from-amber-400 via-orange-500 to-yellow-500'
              : 'bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500'
          }`}
        />

        <div className="p-5 sm:p-6 pb-4 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`size-10 rounded-xl flex items-center justify-center shrink-0 shadow-md ${
                variant === 'danger'
                  ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-rose-500/15'
                  : variant === 'warning'
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-amber-500/15'
                  : 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 shadow-indigo-500/15'
              }`}
            >
              {variant === 'danger' ? (
                <AlertOctagon size={20} strokeWidth={2.2} />
              ) : variant === 'warning' ? (
                <AlertTriangle size={20} strokeWidth={2.2} />
              ) : (
                <Info size={20} strokeWidth={2.2} />
              )}
            </div>

            <div>
              <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight m-0">
                {title}
              </h3>
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md mt-1 border ${
                  variant === 'danger'
                    ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                    : variant === 'warning'
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                    : 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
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
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 sm:p-6 py-5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed space-y-3.5">
          <p className="m-0 text-[var(--text-secondary)] font-normal">{message}</p>
          {detail && (
            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] flex items-start gap-2.5 text-xs text-[var(--text-muted)] font-mono">
              <span className="text-[var(--text-secondary)] shrink-0 font-bold">Note:</span>
              <span className="leading-normal text-[var(--text-secondary)]">{detail}</span>
            </div>
          )}
        </div>

        <div className="p-4 sm:p-5 sm:px-6 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer disabled:opacity-40"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold rounded-xl text-white shadow-md transition-all cursor-pointer disabled:opacity-50 ${
              variant === 'danger'
                ? 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 shadow-rose-600/25 border border-rose-500/30'
                : variant === 'warning'
                ? 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 shadow-amber-500/25 border border-amber-500/30'
                : 'bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 shadow-indigo-500/25 border border-indigo-500/30'
            }`}
          >
            {loading ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                <span>Processing…</span>
              </>
            ) : (
              confirmLabel
            )}
          </button>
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
      <ModalShell zIndex={1201} maxWidth="max-w-md">
        <div className="h-1 w-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500" />
        <div className="p-5 sm:p-6 pb-4 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex items-start gap-3.5">
          <div className="size-10 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0 shadow-md shadow-amber-500/15">
            <AlertTriangle size={20} strokeWidth={2.2} />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight m-0">
              Leave without saving?
            </h3>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md mt-1 bg-amber-500/15 text-amber-400 border border-amber-500/30">
              Unsaved Scan Configuration
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6 py-5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed space-y-2">
          <p className="m-0">
            Your scan configuration will be discarded if you navigate away. Target domains and tool options will not be preserved.
          </p>
        </div>

        <div className="p-4 sm:p-5 sm:px-6 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onStay}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white shadow-md shadow-indigo-500/25 transition-all cursor-pointer"
          >
            Stay on Page
          </button>
          <button
            type="button"
            onClick={onLeave}
            className="px-4 py-2 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-rose-400 hover:text-rose-300 transition-all shadow-2xs cursor-pointer"
          >
            Discard &amp; Leave
          </button>
        </div>
      </ModalShell>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. LOGOUT CONFIRM MODAL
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
      <ModalShell zIndex={1401} maxWidth="max-w-sm">
        <div className="h-1 w-full bg-gradient-to-r from-rose-500 to-amber-500" />
        <div className="p-6 sm:p-7 flex flex-col items-center text-center space-y-3.5">
          <div className="size-12 rounded-2xl bg-rose-500/15 text-rose-400 border border-rose-500/30 flex items-center justify-center shadow-lg shadow-rose-500/20">
            <LogOut size={22} strokeWidth={2.2} />
          </div>

          <div className="space-y-1">
            <h3 className="text-lg font-black tracking-tight text-[var(--text-primary)] m-0">
              Sign out of Pentoolkit?
            </h3>
            <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed max-w-[240px]">
              You will need to authenticate again to access your secure scans and workspace.
            </p>
          </div>
        </div>

        <div className="p-4 sm:p-5 sm:px-6 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="flex-1 py-2 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loading}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-md shadow-rose-600/25 transition-all cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                <span>Signing out…</span>
              </>
            ) : (
              'Sign out'
            )}
          </button>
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
      <ModalShell zIndex={3001} maxWidth="max-w-md">
        <div className="h-1 w-full bg-gradient-to-r from-orange-500 to-amber-500" />
        <div className="p-5 sm:p-6 pb-4 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex items-start gap-3.5">
          <div className="size-11 rounded-xl bg-orange-500/15 text-orange-400 border border-orange-500/30 flex items-center justify-center shrink-0 shadow-md shadow-orange-500/15">
            <UserX size={20} strokeWidth={2.2} />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black text-[var(--text-primary)] tracking-tight m-0">
              Removed from organization
            </h3>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md mt-1 bg-orange-500/15 text-orange-400 border border-orange-500/30">
              Access Revoked
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6 py-5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed space-y-3.5">
          <p className="m-0">
            You have been removed from <strong className="text-[var(--text-primary)]">{info.org_name}</strong>. You are being switched to your personal workspace.
          </p>

          <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-2">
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

        <div className="p-4 sm:p-5 sm:px-6 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30">
          <button
            type="button"
            onClick={handleDashboard}
            className="w-full py-2.5 px-4 text-xs font-bold rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 text-white shadow-md shadow-orange-500/25 transition-all cursor-pointer"
          >
            Go to Personal Dashboard
          </button>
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
