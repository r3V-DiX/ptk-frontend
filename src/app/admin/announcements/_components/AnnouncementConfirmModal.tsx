'use client';

import React from 'react';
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
  activeUsersCount,
  sendEmail,
  sendInApp,
}: AnnouncementConfirmModalProps) {
  if (!open) return null;

  const totalRecipients = targetType === 'ALL_USERS' ? activeUsersCount : selectedCount;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-strong)] p-6 shadow-2xl space-y-5 animate-scaleUp">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <AlertTriangle size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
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
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors p-1"
          >
            <X size={18} />
          </button>
        </div>

        {/* Summary Card */}
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-muted)]">Subject:</span>
            <span className="font-semibold text-[var(--text-primary)] max-w-[240px] truncate">
              {title}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[var(--text-muted)]">Target Audience:</span>
            <span className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
              {targetType === 'ALL_USERS' ? (
                <>
                  <Globe size={13} className="text-[var(--accent-primary)]" />
                  All Active Users ({totalRecipients})
                </>
              ) : (
                <>
                  <Users size={13} className="text-[var(--accent-primary)]" />
                  {selectedCount} Selected Users
                </>
              )}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[var(--text-muted)]">Delivery Channels:</span>
            <div className="flex items-center gap-2">
              {sendEmail && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Mail size={10} /> Email
                </span>
              )}
              {sendInApp && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  <Bell size={10} /> In-App
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[var(--text-muted)]">Priority Level:</span>
            <span className="font-mono uppercase font-bold text-[11px] text-[var(--text-primary)]">
              {severity}
            </span>
          </div>
        </div>

        {/* Warning Note */}
        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          Broadcasting will immediately enqueue email delivery via Resend and insert in-app notifications into each recipient's activity feed. This action cannot be recalled.
        </p>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={onConfirm}
            className="flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md hover:shadow-lg cursor-pointer disabled:opacity-50"
          >
            {isPending ? (
              <>
                <Loader2 size={14} className="animate-spin" /> Broadcasting...
              </>
            ) : (
              'Confirm & Broadcast'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
