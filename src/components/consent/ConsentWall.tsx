'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Shield,
  ShieldCheck,
  Warning as AlertTriangle,
  FileText,
  Lock,
  Trash as Trash2,
  CheckCircle as CheckCircle2,
  ArrowSquareOut as ExternalLink,
  SpinnerGap as Loader2,
  SignOut,
  Sparkle,
} from '@phosphor-icons/react';
import { ptkClient, markConsentAccepted } from '@/lib/api/client';
import { useConsent } from '@/contexts/consent-context';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/contexts/auth-context';
import { cn } from '@/lib/cn';

const POLICY_SECTIONS = [
  {
    icon: ShieldCheck,
    title: 'Security Scanning & Target Assessment',
    body: 'Scan targets, network assets, and vulnerabilities are processed exclusively to perform security assessments. Your scan telemetry is never monetized or shared.',
  },
  {
    icon: FileText,
    title: 'Privacy Policy & Terms of Service',
    body: 'We collect minimal telemetry necessary to secure and operate your workspace.',
    links: [
      { label: 'Privacy Policy', href: 'https://www.rivedix.com/privacy-policy' },
      { label: 'Terms & Conditions', href: 'https://www.rivedix.com/terms-and-conditions' },
    ],
  },
  {
    icon: Lock,
    title: 'Data Rights & Statutory Controls',
    body: 'Under DPDP Act 2023 & GDPR, you have statutory rights to export (JSON), correct, or permanently erase your data at any time.',
  },
];

export function ConsentWall() {
  const { consentRequired, needsUpdate, gracePeriodUntil, currentVersion } = useConsent();
  const { success, error: toastError } = useToast();
  const { logout } = useAuth();
  const router = useRouter();

  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTyped, setDeleteTyped] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Block Escape key — wall cannot be dismissed
  useEffect(() => {
    if (!consentRequired) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') e.preventDefault();
    };
    window.addEventListener('keydown', handler, true);
    return () => window.removeEventListener('keydown', handler, true);
  }, [consentRequired]);

  if (!consentRequired) return null;

  const isUpdate = needsUpdate && gracePeriodUntil !== null;

  const handleAccept = async () => {
    setAccepting(true);
    try {
      await ptkClient.post('/api/v2/privacy/consent/accept', {
        source_page: '/dashboard',
        form_name: 'consent_wall',
      });
      markConsentAccepted();
      setAccepted(true);
      success('Privacy consent accepted. Loading your workspace…');
      setTimeout(() => window.location.reload(), 600);
    } catch (e: any) {
      toastError(e?.error?.detail ?? 'Failed to record consent. Please try again.');
      setAccepting(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
      router.push('/login');
    } catch {
      router.push('/login');
    }
  };

  const handleDeleteRequest = async () => {
    setDeleting(true);
    try {
      await ptkClient.post('/api/v1/privacy/request', {
        request_type: 'delete',
        notes: 'Requested via consent wall — user declined to accept privacy policy.',
      });
      success('Account deletion request submitted.');
      await logout();
      router.push('/login');
    } catch (e: any) {
      toastError(e?.error?.detail ?? 'Failed to submit deletion request.');
      setDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Privacy Consent & Governance"
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 overflow-y-auto bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-[560px] my-auto overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)]/95 shadow-2xl backdrop-blur-xl ring-1 ring-white/10">
        {/* Top Glowing Gradient Accent Bar */}
        <div
          className={cn(
            'h-1.5 w-full',
            isUpdate
              ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-400'
              : 'bg-gradient-to-r from-[var(--accent-primary)] via-indigo-500 to-purple-500'
          )}
        />

        <div className="p-6 sm:p-7 space-y-5">
          {/* Header */}
          <div className="flex items-start gap-4">
            <div
              className={cn(
                'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border shadow-inner',
                isUpdate
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                  : 'border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]'
              )}
            >
              {isUpdate ? <AlertTriangle size={24} /> : <ShieldCheck size={26} weight="duotone" />}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)] bg-[var(--accent-primary)]/10 px-2 py-0.5 rounded-md border border-[var(--accent-primary)]/20">
                  Data Governance
                </span>
                <span className="text-[10px] font-semibold text-muted-foreground">
                  Policy v{currentVersion}
                </span>
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-bold tracking-tight text-foreground">
                {isUpdate ? 'Privacy Policy Updated' : 'Privacy & Data Consent Required'}
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">
                {isUpdate
                  ? `Please review and accept Policy v${currentVersion} to continue using Pentoolkit.`
                  : 'Pentoolkit requires active consent under DPDP Act 2023 & GDPR to process security scan telemetry.'}
              </p>
            </div>
          </div>

          {/* Policy Cards */}
          <div className="space-y-2.5">
            {POLICY_SECTIONS.map((sec) => {
              const Icon = sec.icon;
              return (
                <div
                  key={sec.title}
                  className="group flex items-start gap-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 p-3.5 text-left transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]/40"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] mt-0.5">
                    <Icon size={16} weight="bold" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xs font-semibold text-foreground">{sec.title}</h3>
                    <p className="mt-0.5 text-[11px] text-muted-foreground leading-relaxed">
                      {sec.body}
                    </p>
                    {sec.links && (
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        {sec.links.map((link) => (
                          <a
                            key={link.href}
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
                          >
                            <span>{link.label}</span>
                            <ExternalLink size={11} />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Grace Period Alert */}
          {isUpdate && gracePeriodUntil && (
            <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-300">
              <AlertTriangle size={18} className="shrink-0 text-amber-400" />
              <span>
                You must accept by{' '}
                <strong className="font-semibold text-amber-200">
                  {new Date(gracePeriodUntil).toLocaleDateString('en-US', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </strong>{' '}
                to prevent platform access restriction.
              </span>
            </div>
          )}

          {/* Compliance Badges Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-default)] pt-3 text-[10px] text-muted-foreground font-mono">
            <span className="flex items-center gap-1.5">
              <Sparkle size={12} className="text-emerald-400" />
              DPDP Act 2023 & GDPR Compliant
            </span>
            <span>AES-256 Encrypted</span>
          </div>

          {/* Actions */}
          {!showDeleteModal ? (
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleAccept}
                disabled={accepting || accepted}
                className={cn(
                  'w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold text-white shadow-lg transition-all',
                  accepted
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-[var(--accent-primary)] hover:opacity-90 active:scale-[0.99] shadow-[0_0_20px_-3px_var(--accent-primary)]',
                  (accepting || accepted) && 'opacity-80 cursor-not-allowed'
                )}
              >
                {accepted ? (
                  <>
                    <CheckCircle2 size={16} weight="bold" />
                    <span>Consent Recorded — Opening Workspace…</span>
                  </>
                ) : accepting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Recording Consent…</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={16} weight="bold" />
                    <span>I Agree & Continue</span>
                  </>
                )}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[11px] font-medium text-muted-foreground hover:bg-[var(--bg-hover)] hover:text-foreground transition"
                >
                  <SignOut size={13} />
                  <span>Decline & Sign Out</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-red-500/20 bg-red-500/10 text-[11px] font-medium text-red-400 hover:bg-red-500/20 transition"
                >
                  <Trash2 size={13} />
                  <span>Request Account Deletion</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 space-y-3">
              <div className="flex items-start gap-2 text-red-400">
                <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                <div className="text-xs">
                  <span className="font-semibold text-red-300">Request Permanent Account Deletion</span>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Your account and scan history will be permanently deleted within 45 days. Type{' '}
                    <strong className="font-mono text-foreground">DELETE</strong> to confirm.
                  </p>
                </div>
              </div>

              <input
                type="text"
                value={deleteTyped}
                onChange={(e) => setDeleteTyped(e.target.value)}
                placeholder="Type DELETE to confirm"
                autoFocus
                className="w-full rounded-lg border border-red-500/30 bg-[var(--bg-card)] px-3 py-2 text-xs font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-red-500"
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteModal(false);
                    setDeleteTyped('');
                  }}
                  className="flex-1 py-1.5 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-xs font-medium text-muted-foreground hover:bg-[var(--bg-hover)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteRequest}
                  disabled={deleteTyped !== 'DELETE' || deleting}
                  className={cn(
                    'flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold text-white transition flex items-center justify-center gap-1.5',
                    deleteTyped === 'DELETE' && !deleting
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-red-600/40 cursor-not-allowed'
                  )}
                >
                  {deleting ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Submitting…</span>
                    </>
                  ) : (
                    <span>Submit Deletion</span>
                  )}
                </button>
              </div>
            </div>
          )}

          <p className="text-[10px] text-center text-muted-foreground leading-relaxed">
            By accepting, you agree to our{' '}
            <a
              href="https://www.rivedix.com/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--accent-primary)] hover:underline font-medium"
            >
              Privacy Policy
            </a>{' '}
            and{' '}
            <a
              href="https://www.rivedix.com/terms-and-conditions"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--accent-primary)] hover:underline font-medium"
            >
              Terms of Service
            </a>
            . You can review or withdraw consent at any time in Profile.
          </p>
        </div>
      </div>
    </div>
  );
}

