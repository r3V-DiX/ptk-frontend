'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Mail, Bell, Users, Globe, X, Loader2 } from 'lucide-react';
import type { AnnouncementSeverity, AnnouncementTargetType } from '@/features/platform-admin/types';

interface AnnouncementConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isPending: boolean;
  title: string;
  severity: AnnouncementSeverity;
  targetType: AnnouncementTargetType;
  selectedCount: number;
  externalEmailsCount?: number;
  suppressedExternalCount?: number;
  activeUsersCount: number;
  sendEmail: boolean;
  sendInApp: boolean;
}

export function AnnouncementConfirmModal({
  open,
  onClose,
  onConfirm,
  isPending,
  title,
  severity,
  targetType,
  selectedCount,
  externalEmailsCount = 0,
  suppressedExternalCount = 0,
  activeUsersCount,
  sendEmail,
  sendInApp,
}: AnnouncementConfirmModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPending) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, isPending, onClose]);

  if (!mounted || !open) return null;

  const isExternalOnly = targetType === 'EXTERNAL_EMAILS';
  const totalRecipients =
    targetType === 'ALL_USERS'
      ? activeUsersCount
      : isExternalOnly
      ? externalEmailsCount
      : selectedCount;

  return createPortal(
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center p-4 backdrop-blur-md animate-fadeIn"
      style={{ backgroundColor: 'var(--bg-overlay)' }}
      onClick={() => !isPending && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-broadcast-title"
        className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-strong)] p-6 space-y-5 animate-scaleUp"
        style={{ boxShadow: 'var(--shadow-modal)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--sev-medium-bg)',
                borderColor: 'var(--sev-medium-border)',
                color: 'var(--sev-medium-text)',
              }}
              aria-hidden="true"
            >
              <AlertTriangle size={18} />
            </div>
            <div>
              <h3 id="confirm-broadcast-title" className="text-sm font-bold text-[var(--text-primary)]">
                Confirm Broadcast
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Please review recipient count before triggering dispatch.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isPending}
            aria-label="Close confirm broadcast dialog"
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors p-1 rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] cursor-pointer disabled:opacity-50"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Summary Card */}
        <div
          className="p-4 rounded-xl border border-[var(--border-default)] space-y-2.5 text-xs"
          style={{ backgroundColor: 'var(--ann-surface-soft)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--text-muted)]">Subject:</span>
            <span className="font-semibold text-[var(--text-primary)] max-w-[240px] truncate">
              {title}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--text-muted)]">Target Audience:</span>
            <span className="font-bold text-[var(--text-primary)] flex items-center gap-1.5 tabular-nums">
              {targetType === 'ALL_USERS' ? (
                <>
                  <Globe size={13} style={{ color: 'var(--accent-text)' }} aria-hidden="true" />
                  All Active Users ({totalRecipients.toLocaleString()})
                </>
              ) : isExternalOnly ? (
                <>
                  <Mail size={13} style={{ color: 'var(--ann-icon-email-text)' }} aria-hidden="true" />
                  {externalEmailsCount.toLocaleString()} External Email(s)
                </>
              ) : (
                <>
                  <Users size={13} style={{ color: 'var(--accent-text)' }} aria-hidden="true" />
                  {selectedCount.toLocaleString()} Selected Users
                </>
              )}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--text-muted)]">Delivery Channels:</span>
            <div className="flex items-center gap-2">
              {sendEmail && (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border"
                  style={{
                    backgroundColor: 'var(--ann-icon-email-bg)',
                    borderColor: 'var(--ann-icon-email-border)',
                    color: 'var(--ann-icon-email-text)',
                  }}
                >
                  <Mail size={10} aria-hidden="true" /> Email
                </span>
              )}
              {sendInApp && (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border"
                  style={{
                    backgroundColor: 'var(--ann-icon-users-bg)',
                    borderColor: 'var(--ann-icon-users-border)',
                    color: 'var(--ann-icon-users-text)',
                  }}
                >
                  <Bell size={10} aria-hidden="true" /> In-App
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--text-muted)]">Priority Level:</span>
            <span
              className="uppercase font-bold text-[11px] text-[var(--text-primary)]"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {severity}
            </span>
          </div>
        </div>

        {/* Warning Note */}
        {totalRecipients === 0 ? (
          <div
            className="p-3 rounded-xl border text-xs flex items-center gap-2"
            style={{
              backgroundColor: 'var(--sev-medium-bg)',
              borderColor: 'var(--sev-medium-border)',
              color: 'var(--sev-medium-text)',
            }}
          >
            <AlertTriangle size={15} className="shrink-0" aria-hidden="true" />
            <span>No active recipients found for this target scope. Select a different audience.</span>
          </div>
        ) : isExternalOnly ? (
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            You are sending promotional email to <strong className="text-[var(--text-primary)]">{externalEmailsCount.toLocaleString()} deliverable external address(es)</strong>
            {suppressedExternalCount > 0 ? (
              <> ({suppressedExternalCount} suppressed address(es) will be skipped automatically)</>
            ) : null}{' '}
            with one-click unsubscribe headers.
          </p>
        ) : (
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Broadcasting will immediately enqueue email delivery via Resend and insert in-app notifications into each recipient&apos;s activity feed. This action cannot be recalled.
          </p>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] transition-all cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isPending || totalRecipients === 0}
            onClick={onConfirm}
            className="flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-xl transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--text-inverse)',
            }}
          >
            {isPending ? (
              <>
                <Loader2 size={14} className="animate-spin" aria-hidden="true" /> Broadcasting…
              </>
            ) : (
              'Confirm & Broadcast'
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
