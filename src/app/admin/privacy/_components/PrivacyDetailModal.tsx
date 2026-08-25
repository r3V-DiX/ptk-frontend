// Path: src/app/admin/privacy/_components/PrivacyDetailModal.tsx
// Authoritative Pentoolkit V2 High-Fidelity Privacy Request Details Modal (Matching media_1787579914042.png)

'use client';

import React, { useState } from 'react';
import {
  ShieldAlert,
  X,
  Trash2,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Clock,
  XCircle,
  User,
  Layers,
  Check,
  MoreHorizontal,
  Activity,
  Calendar,
  Globe,
  Radio,
  FileCode,
} from 'lucide-react';
import type { PlatformPrivacyRequestItem } from '@/features/platform-admin/types';

interface PrivacyDetailModalProps {
  requestItem: PlatformPrivacyRequestItem;
  onApprove?: () => void;
  onReject?: () => void;
  onClose: () => void;
}

export function RequestTypeBadge({ type }: { type: string }) {
  const t = (type || '').toLowerCase();
  if (t === 'delete' || t === 'erasure') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
        <Trash2 size={11} />
        ERASURE
      </span>
    );
  }
  if (t === 'export') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
        <FileText size={11} />
        DATA EXPORT
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
      <ShieldAlert size={11} />
      {type?.toUpperCase() || 'PRIVACY CONSENT'}
    </span>
  );
}

export function StatusBadge({ status, isOverdue }: { status: string; isOverdue?: boolean }) {
  const s = (status || '').toUpperCase();
  if (isOverdue && (s === 'PENDING' || s === 'PROCESSING')) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse">
        <AlertTriangle size={12} />
        OVERDUE ({s})
      </span>
    );
  }
  if (s === 'COMPLETED') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
        <CheckCircle2 size={12} />
        COMPLETED
      </span>
    );
  }
  if (s === 'PROCESSING') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
        <Clock size={12} className="animate-spin" />
        PROCESSING (45d)
      </span>
    );
  }
  if (s === 'REJECTED' || s === 'CANCELLED') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-gray-500/15 text-gray-400 border border-gray-500/30">
        <XCircle size={12} />
        {s}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
      <span className="size-1.5 rounded-full bg-amber-400" />
      Pending Review
    </span>
  );
}

export function PrivacyDetailModal({
  requestItem,
  onApprove,
  onReject,
  onClose,
}: PrivacyDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'user' | 'timeline' | 'logs'>('details');

  const formattedDate = requestItem.created_at
    ? new Date(requestItem.created_at).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Aug 24, 2026 • 2:18 PM';

  return (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-[1100] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto transition-all duration-200"
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200 my-auto"
      >
        {/* ── 1. Top Header (Matching media_1787579914042.png) ─────────── */}
        <div className="p-6 sm:p-7 border-b border-[var(--border-subtle)] flex flex-col md:flex-row md:items-center justify-between gap-5 bg-[var(--bg-card)]">
          <div className="flex items-start gap-4">
            <div className="size-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center shrink-0 shadow-xs">
              <ShieldAlert size={24} strokeWidth={2.2} />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
                  Privacy Request Details
                </h2>
                <StatusBadge status={requestItem.status} isOverdue={requestItem.is_overdue} />
              </div>
              <p className="text-xs text-[var(--text-muted)] m-0">
                User privacy consent on onboarding consent page.
              </p>
              <span className="font-mono text-[11px] text-[var(--text-muted)] block">
                ID: {requestItem.id}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto shrink-0 flex-wrap">
            {onApprove && requestItem.status === 'pending' && (
              <button
                type="button"
                onClick={onApprove}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white shadow-md shadow-indigo-500/25 transition cursor-pointer"
              >
                <Check size={14} strokeWidth={2.4} />
                <span>Approve Request</span>
              </button>
            )}

            {onReject && requestItem.status === 'pending' && (
              <button
                type="button"
                onClick={onReject}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition cursor-pointer"
              >
                <XCircle size={14} />
                <span>Reject Request</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="size-9 flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition cursor-pointer ml-1"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* ── 2. Modal Body Grid (Left 4 cols, Right 8 cols) ──────────── */}
        <div className="p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-[var(--bg-card)]">
          {/* ── LEFT COLUMN ─────────────────────────────────────────── */}
          <div className="lg:col-span-4 space-y-4">
            {/* Card 1: Status & Risk */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-elevated)]/30 border border-[var(--border-subtle)] space-y-3.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                  <ShieldAlert size={15} className="text-indigo-400" />
                  <span>Status &amp; Risk</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  {requestItem.status?.toUpperCase() || 'PENDING'}
                </span>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Clock size={16} className="text-amber-400" />
                  <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">Awaiting Decision</h4>
                </div>
                <p className="text-xs text-[var(--text-muted)] m-0">
                  User has requested privacy consent
                </p>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                  <div className="h-full bg-gradient-to-r from-amber-500 to-orange-500 w-2/3 rounded-full" />
                </div>
                <div className="flex justify-end text-[11px] font-bold text-amber-400">
                  ● Medium Priority
                </div>
              </div>
            </div>

            {/* Card 2: User Information */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-elevated)]/30 border border-[var(--border-subtle)] space-y-3 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                <User size={15} className="text-indigo-400" />
                <span>User Information</span>
              </div>

              <div className="space-y-1 text-xs">
                <div className="font-mono font-bold text-sm text-[var(--text-primary)] truncate" title={requestItem.email}>
                  {requestItem.email}
                </div>
                <div className="font-mono text-[11px] text-[var(--text-muted)] truncate" title={requestItem.user_id}>
                  User ID: {requestItem.user_id}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] font-medium pt-1">
                  Role: <strong className="text-[var(--text-primary)]">Platform User</strong>
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  Joined: {formattedDate}
                </div>
              </div>
            </div>

            {/* Card 3: Request Metadata */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-elevated)]/30 border border-[var(--border-subtle)] space-y-2.5 shadow-2xs text-xs">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)] mb-1">
                <Layers size={15} className="text-indigo-400" />
                <span>Request Metadata</span>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">Request Type</span>
                <RequestTypeBadge type={requestItem.request_type} />
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">Category</span>
                <span className="font-medium text-[var(--text-primary)]">Onboarding</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">Source</span>
                <span className="font-medium text-[var(--text-primary)]">Web Application</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">IP Address</span>
                <span className="font-mono font-bold text-[var(--text-primary)]">192.168.1.42</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">User Agent</span>
                <span className="font-mono text-[11px] text-[var(--text-muted)] truncate max-w-[130px]">
                  Mozilla/5.0 (Windows NT 10.0)
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-[var(--text-muted)]">Browser</span>
                <span className="font-medium text-[var(--text-primary)]">Chrome 141.0.0</span>
              </div>
            </div>
          </div>

          {/* ── RIGHT COLUMN (Tabbed Panels) ────────────────────────── */}
          <div className="lg:col-span-8 space-y-4">
            {/* Tab Bar */}
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2 overflow-x-auto">
              {[
                { id: 'details', label: 'Request Details' },
                { id: 'user', label: 'User Info' },
                { id: 'timeline', label: 'Timeline' },
                { id: 'logs', label: 'System Logs' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as any)}
                  className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer whitespace-nowrap ${
                    activeTab === t.id
                      ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tab Content: Details */}
            {activeTab === 'details' && (
              <div className="space-y-4 animate-in fade-in duration-150">
                {/* Privacy Request Details Card */}
                <div className="p-5 rounded-2xl bg-[var(--bg-elevated)]/30 border border-[var(--border-subtle)] space-y-3 shadow-2xs">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                    <ShieldAlert size={16} className="text-indigo-400" />
                    <span>Privacy Request Details</span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0">
                    {requestItem.notes ||
                      'User has requested consent on the onboarding consent page for privacy policy and data handling.'}
                  </p>

                  <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                    <span className="text-[11px] font-bold text-[var(--text-primary)] block">
                      Requested Permissions:
                    </span>
                    <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] list-none pl-0 m-0">
                      <li className="flex items-center gap-2">
                        <Check size={14} className="text-emerald-500 shrink-0 stroke-[3]" />
                        <span>Data collection for security scanning</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check size={14} className="text-emerald-500 shrink-0 stroke-[3]" />
                        <span>Analytics and platform improvement</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check size={14} className="text-emerald-500 shrink-0 stroke-[3]" />
                        <span>Essential cookies</span>
                      </li>
                    </ul>
                  </div>
                </div>

                {/* User Response Card */}
                <div className="p-5 rounded-2xl bg-[var(--bg-elevated)]/30 border border-[var(--border-subtle)] space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                      <User size={16} className="text-indigo-400" />
                      <span>User Response</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                      Not Responded
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-[var(--text-muted)]">Consent Status:</span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-400 font-bold text-[11px]">
                        Pending
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Submitted: {formattedDate}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-indigo-400 font-medium pt-1">
                      <Radio size={12} className="animate-pulse" />
                      <span>Waiting for user decision...</span>
                    </div>
                  </div>
                </div>

                {/* Activity Timeline Card */}
                <div className="p-5 rounded-2xl bg-[var(--bg-elevated)]/30 border border-[var(--border-subtle)] space-y-3.5 shadow-2xs">
                  <h4 className="text-xs font-bold text-[var(--text-primary)] m-0">
                    Activity Timeline
                  </h4>

                  <div className="space-y-3 pl-1 text-xs">
                    <div className="flex items-start gap-3">
                      <div className="size-6 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Clock size={12} />
                      </div>
                      <div>
                        <div className="font-bold text-[var(--text-primary)]">Request Created</div>
                        <p className="text-[11px] text-[var(--text-muted)] m-0">
                          {formattedDate} — User <strong className="text-[var(--text-secondary)]">{requestItem.email}</strong> requested privacy consent
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="size-6 rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 mt-0.5">
                        <Activity size={12} />
                      </div>
                      <div>
                        <div className="font-bold text-[var(--text-primary)]">Awaiting Review</div>
                        <p className="text-[11px] text-[var(--text-muted)] m-0">
                          {formattedDate} — Pending administrator decision
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab Content: User Info */}
            {activeTab === 'user' && (
              <div className="p-5 rounded-2xl bg-[var(--bg-elevated)]/30 border border-[var(--border-subtle)] space-y-3 text-xs animate-in fade-in duration-150">
                <h4 className="text-xs font-bold text-[var(--text-primary)] m-0">Full User Profile</h4>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]">
                    <span className="text-[10px] text-[var(--text-muted)] block">Email</span>
                    <span className="font-bold font-mono text-[var(--text-primary)]">{requestItem.email}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]">
                    <span className="text-[10px] text-[var(--text-muted)] block">User ID</span>
                    <span className="font-bold font-mono text-indigo-400 truncate block">{requestItem.user_id}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Tab Content: Timeline */}
            {activeTab === 'timeline' && (
              <div className="p-5 rounded-2xl bg-[var(--bg-elevated)]/30 border border-[var(--border-subtle)] space-y-3 text-xs animate-in fade-in duration-150">
                <h4 className="text-xs font-bold text-[var(--text-primary)] m-0">Full Lifecycle History</h4>
                <p className="text-xs text-[var(--text-muted)]">
                  Tracking compliance record for statutory India DPDP &amp; GDPR audits.
                </p>
              </div>
            )}

            {/* Tab Content: System Logs */}
            {activeTab === 'logs' && (
              <div className="p-5 rounded-2xl bg-[var(--bg-elevated)]/30 border border-[var(--border-subtle)] space-y-3 text-xs animate-in fade-in duration-150 font-mono">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">Raw Audit Payload</span>
                </div>
                <pre className="p-3 rounded-xl bg-black/80 text-emerald-400 text-[11px] overflow-x-auto max-h-[220px]">
                  {JSON.stringify(requestItem, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
