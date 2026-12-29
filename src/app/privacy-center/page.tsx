'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Shield,
  ShieldCheck,
  Warning as AlertTriangle,
  FileText,
  Lock,
  Trash as Trash2,
  DownloadSimple,
  PencilSimple,
  XCircle,
  CheckCircle,
  ArrowRight,
  Clock,
  ArrowClockwise,
  SpinnerGap as Loader2,
  Sparkle,
  Buildings,
  EnvelopeSimple,
  Scales,
} from '@phosphor-icons/react';
import { ptkClient, resetConsentAccepted, CONSENT_REQUIRED_EVENT } from '@/lib/api/client';
import { API } from '@/config/api.config';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { cn } from '@/lib/cn';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ConsentRecord {
  id: number;
  consent_status: 'granted' | 'withdrawn';
  consent_version: string;
  source_page: string;
  form_name: string;
  created_at: string;
}

const PLATFORM_NAME = 'Pentoolkit';

interface ConsentStatus {
  has_consent: boolean;
  consent_version: string | null;
  last_updated: string | null;
  current_version: string;
  needs_update: boolean;
  grace_period_until?: string | null;
}

interface PrivacyRequest {
  id: string;
  request_type: 'export' | 'delete' | 'correct' | 'withdraw';
  status: 'pending' | 'processing' | 'completed' | 'rejected';
  notes: string | null;
  created_at: string;
  completed_at: string | null;
  deletion_scheduled_at: string | null;
  warning_sent_at: string | null;
}

function fmt(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function PrivacyCenterContent() {
  const { success, error: toastError } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [consentStatus, setConsentStatus] = useState<ConsentStatus | null>(null);
  const [consentHistory, setConsentHistory] = useState<ConsentRecord[]>([]);
  const [requests, setRequests] = useState<PrivacyRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [submitting, setSubmitting] = useState('');
  const [exportLoading, setExportLoading] = useState(false);

  // Modals
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTyped, setDeleteTyped] = useState('');
  const [showCorrectModal, setShowCorrectModal] = useState(false);
  const [correctNotes, setCorrectNotes] = useState('');
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'history' | 'requests'>('history');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, historyRes, reqRes] = await Promise.all([
        ptkClient.get(API.PRIVACY_V2.CONSENT.STATUS),
        ptkClient.get(API.PRIVACY_V2.CONSENT.HISTORY),
        ptkClient.get(API.PRIVACY_V2.REQUESTS.LIST),
      ]);
      setConsentStatus(statusRes.data);
      setConsentHistory(historyRes.data ?? []);
      setRequests(reqRes.data ?? []);
    } catch (e: any) {
      if (e?.error?.status_code === 401) {
        setUnauthenticated(true);
        const cancelToken = searchParams.get('cancel_token');
        const redirectTarget = cancelToken
          ? `/privacy-center?cancel_token=${encodeURIComponent(cancelToken)}`
          : '/privacy-center';
        router.replace(`/login?redirect=${encodeURIComponent(redirectTarget)}`);
        return;
      }
    } finally {
      setLoading(false);
    }
  }, [router, searchParams]);

  useEffect(() => {
    load();
  }, [load]);

  // Process cancel_token from email link
  useEffect(() => {
    const token = searchParams.get('cancel_token');
    if (!token || loading) return;
    (async () => {
      try {
        await ptkClient.post(API.PRIVACY_V2.REQUESTS.CANCEL_DELETE_TOKEN(token), {});
        success('Account deletion cancelled successfully. Your workspace is active.');
        router.replace('/privacy-center');
        await load();
      } catch (e: any) {
        toastError(extractApiError(e, 'Cancellation link is invalid or has expired.'));
        router.replace('/privacy-center');
      }
    })();
  }, [loading, searchParams, success, toastError, router, load]);

  const handleReGrantConsent = async () => {
    setSubmitting('re_grant');
    try {
      await ptkClient.post(API.PRIVACY_V2.CONSENT.ACCEPT, {
        source_page: '/privacy-center',
        form_name: 'privacy_center_regrant',
      });
      success('Privacy consent granted successfully.');
      await load();
    } catch (e: any) {
      toastError(extractApiError(e, 'Failed to record consent.'));
    } finally {
      setSubmitting('');
    }
  };

  const handleWithdrawConsent = async () => {
    setSubmitting('withdraw_consent');
    try {
      await ptkClient.post(API.PRIVACY_V2.CONSENT.WITHDRAW, {});
      resetConsentAccepted();
      setShowWithdrawModal(false);
      success('Consent withdrawn. Data processing has been halted.');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(CONSENT_REQUIRED_EVENT, { detail: { code: 'CONSENT_REQUIRED' } }));
      }
      await load();
    } catch (e: any) {
      toastError(extractApiError(e, 'Failed to withdraw consent.'));
    } finally {
      setSubmitting('');
    }
  };

  const cancelDelete = async () => {
    setSubmitting('cancel_delete');
    try {
      await ptkClient.post(API.PRIVACY_V2.REQUESTS.CANCEL_DELETE, {});
      success('Account deletion request cancelled.');
      await load();
    } catch (e: any) {
      toastError(extractApiError(e, 'Failed to cancel deletion.'));
    } finally {
      setSubmitting('');
    }
  };

  const submitDeleteRequest = async () => {
    setSubmitting('delete');
    try {
      await ptkClient.post(API.PRIVACY_V2.REQUESTS.CREATE, {
        request_type: 'delete',
        notes: 'Requested via Privacy Center by user.',
      });
      setShowDeleteModal(false);
      setDeleteTyped('');
      success('Account deletion request submitted. Erased within 45 days after admin review.');
      await load();
    } catch (e: any) {
      toastError(extractApiError(e, 'Failed to submit deletion request.'));
    } finally {
      setSubmitting('');
    }
  };

  const submitCorrectionRequest = async () => {
    setSubmitting('correct');
    try {
      await ptkClient.post(API.PRIVACY_V2.REQUESTS.CREATE, {
        request_type: 'correct',
        notes: correctNotes,
      });
      setShowCorrectModal(false);
      setCorrectNotes('');
      success('Correction request submitted. Our compliance team will review it within 30 days.');
      await load();
    } catch (e: any) {
      toastError(extractApiError(e, 'Failed to submit correction request.'));
    } finally {
      setSubmitting('');
    }
  };

  const downloadExport = async () => {
    setExportLoading(true);
    try {
      const res = await ptkClient.get(API.PRIVACY_V2.REQUESTS.EXPORT);
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pentoolkit-privacy-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      success('Personal data export downloaded.');
    } catch (e: any) {
      toastError(extractApiError(e, 'Failed to export data.'));
    } finally {
      setExportLoading(false);
    }
  };

  if (loading) {
    return <PrivacyCenterSkeleton />;
  }

  if (unauthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] p-4">
        <div className="max-w-md w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 text-center space-y-4 shadow-xl">
          <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
            <Lock size={24} weight="bold" />
          </div>
          <h2 className="text-lg font-bold text-foreground">Sign In Required</h2>
          <p className="text-xs text-muted-foreground">
            You must be authenticated to manage your personal data and exercise statutory DPDP rights.
          </p>
          <Link
            href="/login?redirect=/privacy-center"
            className="inline-flex items-center justify-center w-full py-2.5 px-4 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold shadow-md hover:opacity-90 transition"
          >
            Sign In to Continue
          </Link>
        </div>
      </div>
    );
  }

  const deleteReq = requests.find((r) => r.request_type === 'delete' && ['pending', 'processing'].includes(r.status));
  const scheduledDate = deleteReq?.deletion_scheduled_at ? new Date(deleteReq.deletion_scheduled_at) : null;
  const hasActiveConsent = consentStatus?.has_consent;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-foreground flex flex-col selection:bg-[var(--accent-primary)] selection:text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-[var(--border-default)] bg-[var(--bg-card)]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="flex items-center gap-2 text-foreground font-bold tracking-tight text-lg">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white shadow-md">
                <Shield size={18} weight="bold" />
              </div>
              <span>{PLATFORM_NAME}</span>
            </Link>
            <span className="hidden sm:inline-block text-xs font-medium text-muted-foreground border-l border-[var(--border-default)] pl-3">
              Privacy Center & Data Rights
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/privacy-policy"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-[var(--bg-hover)] transition"
            >
              <FileText size={14} />
              <span>Privacy Policy</span>
            </Link>

            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-[var(--bg-hover)] transition"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Top Hero / Intro */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400 font-mono">
              <Sparkle size={12} weight="fill" />
              DPDP Act 2023 Statutory Hub
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Privacy & Data Sovereignty Center
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-3xl">
            Exercise your statutory rights under the Digital Personal Data Protection Act, 2023 & GDPR. Export your scan history, request data rectification, or manage consent preferences in real time.
          </p>
        </div>

        {/* Pending Deletion Alert Banner */}
        {deleteReq && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle size={22} className="text-red-400 shrink-0 mt-0.5" weight="bold" />
              <div className="space-y-1">
                <h3 className="text-xs sm:text-sm font-bold text-red-300">
                  {deleteReq.status === 'pending' ? 'Account Deletion Request Pending Review' : 'Account Deletion Approved & Scheduled'}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {deleteReq.status === 'pending'
                    ? 'Your account deletion request is awaiting compliance officer approval.'
                    : scheduledDate
                    ? `Your account and telemetry will be permanently shredded on ${scheduledDate.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}.`
                    : 'Account erasure is currently being processed.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={cancelDelete}
              disabled={submitting === 'cancel_delete'}
              className="shrink-0 flex items-center gap-1.5 py-2 px-4 rounded-xl border border-red-500/40 bg-red-500/20 text-xs font-semibold text-red-300 hover:bg-red-500/30 transition"
            >
              {submitting === 'cancel_delete' ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} weight="bold" />}
              <span>Cancel Deletion</span>
            </button>
          </div>
        )}

        {/* Live Consent Posture Card */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border shadow-inner',
                hasActiveConsent
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                  : 'border-red-500/30 bg-red-500/10 text-red-400'
              )}
            >
              {hasActiveConsent ? <ShieldCheck size={24} weight="duotone" /> : <AlertTriangle size={24} />}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-foreground">
                  {hasActiveConsent ? 'Active Privacy Consent' : 'No Active Consent (Withdrawn)'}
                </h2>
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border font-mono',
                    hasActiveConsent
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                      : 'border-red-500/30 bg-red-500/10 text-red-400'
                  )}
                >
                  {hasActiveConsent ? 'Granted' : 'Inactive'}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Policy v{consentStatus?.consent_version ?? consentStatus?.current_version} · Last updated: {fmt(consentStatus?.last_updated ?? null)}
              </p>
            </div>
          </div>

          {!hasActiveConsent ? (
            <button
              type="button"
              onClick={handleReGrantConsent}
              disabled={submitting === 're_grant'}
              className="flex items-center gap-1.5 py-2 px-4 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold shadow-md hover:opacity-90 transition shrink-0"
            >
              {submitting === 're_grant' ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} weight="bold" />}
              <span>Re-Grant Consent</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowWithdrawModal(true)}
              className="flex items-center gap-1.5 py-2 px-3 rounded-xl border border-red-500/20 bg-red-500/10 text-xs font-medium text-red-400 hover:bg-red-500/20 transition shrink-0"
            >
              <XCircle size={14} />
              <span>Withdraw Consent</span>
            </button>
          )}
        </div>

        {/* Statutory Rights Action Matrix */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Scales size={18} className="text-[var(--accent-primary)]" weight="bold" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
              Statutory Data Rights (§11–13 DPDP)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Card 1: Download Data */}
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-4 hover:border-[var(--border-strong)] transition">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
                  <DownloadSimple size={20} weight="bold" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-foreground">Right to Access (§11)</h3>
                    <span className="text-[10px] font-mono text-muted-foreground">JSON Export</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                    Export a structured JSON archive containing your identity records, workspace memberships, and scan metadata.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={downloadExport}
                disabled={exportLoading}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-xs font-semibold text-foreground hover:bg-[var(--bg-hover)] transition"
              >
                {exportLoading ? <Loader2 size={14} className="animate-spin" /> : <DownloadSimple size={14} weight="bold" />}
                <span>Download My Data (JSON)</span>
              </button>
            </div>

            {/* Card 2: Correct Data */}
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-4 hover:border-[var(--border-strong)] transition">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
                  <PencilSimple size={20} weight="bold" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-foreground">Right to Correction (§12)</h3>
                    <span className="text-[10px] font-mono text-muted-foreground">30-Day SLA</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                    Submit formal requests to rectify inaccurate identity metadata, organization names, or billing contacts.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCorrectModal(true)}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-xs font-semibold text-foreground hover:bg-[var(--bg-hover)] transition"
              >
                <PencilSimple size={14} weight="bold" />
                <span>Submit Rectification Request</span>
              </button>
            </div>

            {/* Card 3: Withdraw Consent */}
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-4 hover:border-[var(--border-strong)] transition">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Lock size={20} weight="bold" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-foreground">Right to Withdraw Consent (§6)</h3>
                    <span className="text-[10px] font-mono text-amber-400">Immediate</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                    Halt background data processing. Does not delete your account or scan reports.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowWithdrawModal(true)}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition"
              >
                <Lock size={14} weight="bold" />
                <span>Manage / Withdraw Consent</span>
              </button>
            </div>

            {/* Card 4: Erasure / Delete Account */}
            <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5 space-y-4 hover:border-red-500/30 transition">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-400 border border-red-500/20">
                  <Trash2 size={20} weight="bold" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-red-400">Right to Erasure / Forgotten</h3>
                    <span className="text-[10px] font-mono text-red-400">45-Day Purge</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                    Request permanent erasure of all accounts, scan telemetry, findings, and organization scopes.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-red-500/30 bg-red-500/10 text-xs font-semibold text-red-300 hover:bg-red-500/20 transition"
              >
                <Trash2 size={14} weight="bold" />
                <span>Request Account Deletion</span>
              </button>
            </div>
          </div>
        </div>

        {/* Audit Log & Requests Tabs */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-2">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={cn(
                  'text-xs font-bold uppercase tracking-wider pb-2 -mb-2.5 transition border-b-2',
                  activeTab === 'history'
                    ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                )}
              >
                Consent Audit Trail ({consentHistory.length})
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('requests')}
                className={cn(
                  'text-xs font-bold uppercase tracking-wider pb-2 -mb-2.5 transition border-b-2',
                  activeTab === 'requests'
                    ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                )}
              >
                Statutory Requests ({requests.length})
              </button>
            </div>

            <button
              type="button"
              onClick={load}
              className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition"
            >
              <ArrowClockwise size={12} />
              <span>Refresh</span>
            </button>
          </div>

          {activeTab === 'history' ? (
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden">
              {consentHistory.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground font-mono">
                  No consent history logged yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse font-mono">
                    <thead>
                      <tr className="bg-[var(--bg-elevated)] border-b border-[var(--border-default)] text-muted-foreground font-semibold">
                        <th className="p-3">Event</th>
                        <th className="p-3">Policy Version</th>
                        <th className="p-3">Source Page</th>
                        <th className="p-3">Form Component</th>
                        <th className="p-3">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-default)]">
                      {consentHistory.map((item) => (
                        <tr key={item.id} className="hover:bg-[var(--bg-hover)]/40 transition">
                          <td className="p-3">
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider',
                                item.consent_status === 'granted'
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                  : 'bg-red-500/10 text-red-400 border border-red-500/20'
                              )}
                            >
                              {item.consent_status === 'granted' ? '✓ Granted' : '✗ Withdrawn'}
                            </span>
                          </td>
                          <td className="p-3 text-foreground font-semibold">v{item.consent_version}</td>
                          <td className="p-3 text-muted-foreground">{item.source_page || '—'}</td>
                          <td className="p-3 text-muted-foreground">{item.form_name || '—'}</td>
                          <td className="p-3 text-muted-foreground">{fmt(item.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden">
              {requests.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground font-mono">
                  No privacy requests submitted yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse font-mono">
                    <thead>
                      <tr className="bg-[var(--bg-elevated)] border-b border-[var(--border-default)] text-muted-foreground font-semibold">
                        <th className="p-3">Request ID</th>
                        <th className="p-3">Type</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Notes</th>
                        <th className="p-3">Created</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-default)]">
                      {requests.map((req) => (
                        <tr key={req.id} className="hover:bg-[var(--bg-hover)]/40 transition">
                          <td className="p-3 font-semibold text-foreground">{req.id.slice(0, 12)}…</td>
                          <td className="p-3 uppercase text-[11px] font-bold text-[var(--accent-primary)]">{req.request_type}</td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                              {req.status}
                            </span>
                          </td>
                          <td className="p-3 text-muted-foreground max-w-xs truncate">{req.notes || '—'}</td>
                          <td className="p-3 text-muted-foreground">{fmt(req.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Statutory Grievance Redressal Card */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
              <Buildings size={22} weight="bold" />
            </div>
            <div className="space-y-1 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Section 13 DPDP Redressal Officer
              </span>
              <p className="font-bold text-foreground text-sm">Santosh Kamane</p>
              <p className="text-muted-foreground">Rivedix Technology Solutions Private Limited · 7-Day SLA Response</p>
            </div>
          </div>

          <a
            href="mailto:info@rivedix.com"
            className="inline-flex items-center gap-1.5 py-2 px-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-xs font-semibold text-foreground hover:bg-[var(--bg-hover)] transition shrink-0"
          >
            <EnvelopeSimple size={15} />
            <span>info@rivedix.com</span>
          </a>
        </div>
      </main>

      {/* ── Modals ────────────────────────────────────────────────────────── */}

      {/* Withdraw Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="max-w-md w-full rounded-2xl border border-amber-500/30 bg-[var(--bg-card)] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-amber-400">
              <AlertTriangle size={24} weight="bold" />
              <h3 className="text-base font-bold text-foreground">Withdraw Privacy Consent</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Withdrawing consent will halt data processing and vulnerability scan telemetry across your workspace. You will be required to re-grant consent before continuing.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowWithdrawModal(false)}
                className="py-2 px-4 rounded-xl border border-[var(--border-default)] text-xs font-medium text-muted-foreground hover:bg-[var(--bg-hover)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleWithdrawConsent}
                disabled={submitting === 'withdraw_consent'}
                className="flex items-center gap-1.5 py-2 px-4 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition"
              >
                {submitting === 'withdraw_consent' && <Loader2 size={13} className="animate-spin" />}
                <span>Confirm Withdrawal</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Correction Modal */}
      {showCorrectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="max-w-md w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-[var(--accent-primary)]">
              <PencilSimple size={24} weight="bold" />
              <h3 className="text-base font-bold text-foreground">Request Data Correction (§12)</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Describe the specific personal data or account information that requires correction.
            </p>
            <textarea
              rows={4}
              value={correctNotes}
              onChange={(e) => setCorrectNotes(e.target.value)}
              placeholder="e.g. Please update our corporate domain mapping to..."
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)]"
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCorrectModal(false)}
                className="py-2 px-4 rounded-xl border border-[var(--border-default)] text-xs font-medium text-muted-foreground hover:bg-[var(--bg-hover)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitCorrectionRequest}
                disabled={!correctNotes.trim() || submitting === 'correct'}
                className="flex items-center gap-1.5 py-2 px-4 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold hover:opacity-90 transition disabled:opacity-50"
              >
                {submitting === 'correct' && <Loader2 size={13} className="animate-spin" />}
                <span>Submit Request</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="max-w-md w-full rounded-2xl border border-red-500/30 bg-[var(--bg-card)] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-red-400">
              <Trash2 size={24} weight="bold" />
              <h3 className="text-base font-bold text-foreground">Request Account Erasure</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              All scans, findings, targets, and memberships will be permanently deleted after a 45-day verification period. Type{' '}
              <strong className="font-mono text-foreground">DELETE</strong> below to confirm.
            </p>
            <input
              type="text"
              value={deleteTyped}
              onChange={(e) => setDeleteTyped(e.target.value)}
              placeholder="Type DELETE to confirm"
              autoFocus
              className="w-full rounded-xl border border-red-500/30 bg-[var(--bg-elevated)] px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-red-500"
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteTyped('');
                }}
                className="py-2 px-4 rounded-xl border border-[var(--border-default)] text-xs font-medium text-muted-foreground hover:bg-[var(--bg-hover)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitDeleteRequest}
                disabled={deleteTyped !== 'DELETE' || submitting === 'delete'}
                className="flex items-center gap-1.5 py-2 px-4 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition disabled:opacity-50"
              >
                {submitting === 'delete' && <Loader2 size={13} className="animate-spin" />}
                <span>Submit Erasure</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PrivacyCenterSkeleton() {
  return (
    <SkeletonContainer label="Loading Privacy Center" className="min-h-screen bg-[var(--bg-primary)] px-4 sm:px-6 lg:px-8 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 space-y-3">
          <Skeleton width={200} height={22} />
          <Skeleton width="75%" height={12} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[0, 1].map((i) => (
            <div key={i} className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 space-y-3">
              <Skeleton width={150} height={16} />
              <Skeleton width="100%" height={40} radius={8} />
              <Skeleton width={120} height={34} radius={8} />
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 space-y-3">
          <Skeleton width={170} height={16} />
          <Skeleton width="100%" height={48} radius={8} />
          <Skeleton width="100%" height={48} radius={8} />
        </div>
      </div>
    </SkeletonContainer>
  );
}

export default function PrivacyCenterPage() {
  return (
    <Suspense fallback={<PrivacyCenterSkeleton />}>
      <PrivacyCenterContent />
    </Suspense>
  );
}