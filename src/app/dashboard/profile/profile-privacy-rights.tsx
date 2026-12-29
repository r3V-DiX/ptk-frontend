'use client';
// src/app/dashboard/profile/profile-privacy-rights.tsx
// Authoritative Pentoolkit V2 DPDP Privacy & Data Subject Rights

import React, { useState } from 'react';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import Link from 'next/link';
import {
  Shield,
  Download,
  FileEdit,
  XCircle,
  AlertTriangle,
  Loader2,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import { API } from '@/config/api.config';
import { ptkClient, resetConsentAccepted } from '@/lib/api/client';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { formatDate } from './_components';

export interface ConsentStatus {
  has_consent: boolean;
  consent_version: string | null;
  current_version: string;
  last_updated: string | null;
  needs_update: boolean;
}

export interface PrivacyRequest {
  id: string;
  request_type: 'export' | 'delete' | 'correct' | 'withdraw';
  status: 'pending' | 'processing' | 'completed' | 'rejected';
  notes: string | null;
  created_at: string;
  completed_at: string | null;
  deletion_scheduled_at: string | null;
}

interface ProfilePrivacyRightsProps {
  consentStatus: ConsentStatus | null;
  privacyReqs: PrivacyRequest[];
  privacyLoading: boolean;
  onRefreshPrivacy: () => Promise<void>;
}

export function ProfilePrivacyRights({
  consentStatus,
  privacyReqs,
  privacyLoading,
  onRefreshPrivacy,
}: ProfilePrivacyRightsProps) {
  const { success, error: toastError } = useToast();

  const [submitting, setSubmitting] = useState('');
  const [exportLoading, setExportLoading] = useState(false);
  const [showCorrectForm, setShowCorrectForm] = useState(false);
  const [correctionNotes, setCorrectionNotes] = useState('');

  const submitPrivacyRequest = async (type: PrivacyRequest['request_type'], notes?: string) => {
    setSubmitting(type);
    try {
      await ptkClient.post(API.PRIVACY_V2.REQUESTS.CREATE, { request_type: type, notes: notes ?? '' });
      success(
        type === 'delete'
          ? 'Account deletion request submitted. Your data will be erased within 45 days after admin approval.'
          : 'Privacy request submitted. We will process it within 30 days.'
      );
      await onRefreshPrivacy();
    } catch (e) {
      toastError(extractApiError(e, 'Failed to submit request.'));
    } finally {
      setSubmitting('');
    }
  };

  const handleGrantConsent = async () => {
    setSubmitting('grant_consent');
    try {
      await ptkClient.post(API.PRIVACY_V2.CONSENT.ACCEPT, {
        source_page: '/dashboard/profile',
        form_name: 'profile_privacy_card',
      });
      success('Privacy consent granted successfully.');
      await onRefreshPrivacy();
    } catch (e) {
      toastError(extractApiError(e, 'Failed to grant consent.'));
    } finally {
      setSubmitting('');
    }
  };

  const handleWithdrawConsent = async () => {
    setSubmitting('withdraw_consent');
    try {
      await ptkClient.post(API.PRIVACY_V2.CONSENT.WITHDRAW, {});
      resetConsentAccepted();
      success('Consent withdrawn successfully.');
      await onRefreshPrivacy();
    } catch (e) {
      toastError(extractApiError(e, 'Failed to withdraw consent.'));
    } finally {
      setSubmitting('');
    }
  };

  const handleDownloadData = async () => {
    setExportLoading(true);
    try {
      const res = await ptkClient.get(API.PRIVACY_V2.REQUESTS.EXPORT);
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'my-pentoolkit-data.json';
      a.click();
      URL.revokeObjectURL(url);
      success('Data export downloaded successfully.');
    } catch (e) {
      toastError(extractApiError(e, 'Failed to export data.'));
    } finally {
      setExportLoading(false);
    }
  };

  const hasConsent = Boolean(consentStatus?.has_consent);

  return (
    <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs space-y-5">
      <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h2 className="text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <Shield size={16} className="text-indigo-400" />
            <span>Privacy &amp; Data Rights (DPDP Act)</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
            Exercise your statutory personal data protection and export rights
          </p>
        </div>
        <Link
          href="/privacy-center"
          className="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1 shrink-0"
        >
          <span>Privacy Center</span>
          <ExternalLink size={12} />
        </Link>
      </div>

      {privacyLoading ? (
        <SkeletonContainer label="Loading privacy status" className="space-y-4">
          <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1">
              <Skeleton width={36} height={36} radius={8} />
              <div className="space-y-1.5 flex-1">
                <Skeleton width={160} height={14} />
                <Skeleton width={210} height={11} />
              </div>
            </div>
            <Skeleton width={76} height={24} radius={999} />
          </div>
          <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] space-y-2">
            <Skeleton width={140} height={14} />
            <Skeleton width="100%" height={36} radius={8} />
          </div>
        </SkeletonContainer>
      ) : (
        <div className="space-y-4">
          {/* Consent Status Card */}
          <div
            className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
              hasConsent
                ? 'bg-emerald-500/5 border-emerald-500/20'
                : 'bg-rose-500/5 border-rose-500/20'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`size-9 rounded-lg flex items-center justify-center shrink-0 ${
                  hasConsent
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                }`}
              >
                <Shield size={16} />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                  {hasConsent ? 'Security Telemetry Processing Authorized' : 'No Active Data Consent'}
                </h4>
                <p className="text-[11px] font-mono text-[var(--text-muted)] mt-0.5 m-0">
                  {consentStatus?.last_updated
                    ? `Policy v${consentStatus.consent_version} · Updated ${formatDate(consentStatus.last_updated, true)}`
                    : 'Standard DPDP 2023 Consent Baseline'}
                </p>
              </div>
            </div>

            {hasConsent ? (
              <button
                type="button"
                onClick={handleWithdrawConsent}
                disabled={submitting === 'withdraw_consent'}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-all cursor-pointer"
              >
                {submitting === 'withdraw_consent' ? 'Withdrawing…' : 'Withdraw'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGrantConsent}
                disabled={submitting === 'grant_consent'}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-all cursor-pointer shadow-sm"
              >
                {submitting === 'grant_consent' ? 'Granting…' : 'Grant Consent'}
              </button>
            )}
          </div>

          {/* Data Actions Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Download Data */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                  <Download size={14} className="text-indigo-400" />
                  <span>Download Telemetry JSON</span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] mt-1 m-0">
                  Export all personal telemetry, scans, and audit records.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadData}
                disabled={exportLoading}
                className="w-full py-2 rounded-lg text-xs font-bold bg-[var(--bg-card)] hover:bg-[var(--bg-card)]/80 text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                {exportLoading ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Preparing JSON…</span>
                  </>
                ) : (
                  <>
                    <Download size={13} />
                    <span>Export My Data</span>
                  </>
                )}
              </button>
            </div>

            {/* Correct Inaccurate Data */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                  <FileEdit size={14} className="text-indigo-400" />
                  <span>Request Data Correction</span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] mt-1 m-0">
                  File a formal DPDP request to correct inaccurate telemetry.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCorrectForm((v) => !v)}
                className="w-full py-2 rounded-lg text-xs font-bold bg-[var(--bg-card)] hover:bg-[var(--bg-card)]/80 text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer"
              >
                {showCorrectForm ? 'Cancel Request' : 'File Correction'}
              </button>
            </div>
          </div>

          {/* Inline Correction Form */}
          {showCorrectForm && (
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-indigo-500/30 space-y-3 animate-fadeUp">
              <label className="text-xs font-bold text-[var(--text-primary)] block">
                Describe the Inaccurate Data
              </label>
              <textarea
                value={correctionNotes}
                onChange={(e) => setCorrectionNotes(e.target.value)}
                placeholder="Explain what data is inaccurate and what it should be updated to..."
                rows={3}
                className="w-full p-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={async () => {
                    await submitPrivacyRequest('correct', correctionNotes);
                    setShowCorrectForm(false);
                    setCorrectionNotes('');
                  }}
                  disabled={!correctionNotes.trim() || submitting === 'correct'}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-all cursor-pointer disabled:opacity-40"
                >
                  {submitting === 'correct' ? 'Submitting…' : 'Submit Request'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
