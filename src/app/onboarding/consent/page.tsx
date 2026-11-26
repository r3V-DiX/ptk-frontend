'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, FileText, Lock, ArrowRight, Trash as Trash2, SpinnerGap as Loader2, ArrowSquareOut as ExternalLink } from '@phosphor-icons/react';
import { OnboardingHeader } from '@/components/onboarding/OnboardingHeader';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { Button } from '@/features/auth/components/buttons';
import { AuthPanel, AuthSection, AuthActions } from '@/features/auth/layouts';
import { FormAlert } from '@/features/auth/components/feedback';
import { ptkClient, markConsentAccepted } from '@/lib/api/client';
import { API } from '@/config/api.config';
import { extractApiError } from '@/lib/utils/api-error';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/contexts/auth-context';
import { isPublicEmailDomain } from '@/lib/auth/emailDomain';

const POLICY_SECTIONS = [
  {
    icon: Shield,
    title: 'Data Processing',
    body: 'Pentoolkit processes scan targets and findings exclusively to deliver security assessments. Your data is never sold or shared.',
  },
  {
    icon: FileText,
    title: 'Privacy Policy & Terms',
    body: 'We collect minimal telemetry necessary to operate. View our legal agreements for full details.',
    links: [
      { label: 'Privacy Policy', href: 'https://www.rivedix.com/privacy-policy' },
      { label: 'Terms & Conditions', href: 'https://www.rivedix.com/terms-and-conditions' },
    ],
  },
  {
    icon: Lock,
    title: 'Your Rights & Controls',
    body: 'Under GDPR/DPDP you have full rights to access, correct, export, and erase personal data with immediate effect.',
  },
];

export default function ConsentPage() {
  const router = useRouter();
  const { accountType } = useOnboardingStore();
  const { success, error: toastError } = useToast();
  const { logout, user } = useAuth();

  const [accepting, setAccepting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTyped, setDeleteTyped] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleAccept = async () => {
    setAccepting(true);
    try {
      await ptkClient.post(API.PRIVACY_V2.CONSENT.ACCEPT, {
        source_page: '/onboarding/consent',
        form_name: 'onboarding_consent_page',
      });
      markConsentAccepted();
      success('Privacy consent accepted.');

      const isPublic = isPublicEmailDomain(user?.email);
      const isPersonal = isPublic || accountType === 'individual' || user?.accountType === 'PERSONAL';

      if (accountType === 'business' && !isPersonal) {
        router.push('/onboarding/setup');
      } else {
        router.push('/onboarding/plans');
      }
    } catch (err) {
      toastError(extractApiError(err, 'Failed to record consent. Please try again.'));
      setAccepting(false);
    }
  };

  const handleDeleteRequest = async () => {
    setDeleting(true);
    try {
      await ptkClient.post(API.PRIVACY_V2.REQUESTS.CREATE, {
        request_type: 'delete',
        notes: 'Declined privacy consent on onboarding consent page.',
      });
      success('Deletion request submitted.');
      await logout();
      router.push('/login');
    } catch (err) {
      toastError(extractApiError(err, 'Failed to submit deletion request.'));
      setDeleting(false);
    }
  };

  return (
    <div className="h-full w-full flex flex-col overflow-hidden">
      <OnboardingHeader
        currentStep="consent"
        backHref="/onboarding/account-type"
      />

      <main className="flex-1 flex items-center justify-center px-4 py-2 overflow-hidden">
        <div className="mx-auto w-full max-w-[540px]">
          <AuthPanel className="p-5 sm:p-6 shadow-2xl border-[var(--border-default)] backdrop-blur-md bg-[var(--bg-card)]/95">
            <AuthSection className="gap-3 sm:gap-4">
              <div className="flex flex-col gap-1 text-center sm:text-left">
                <div className="flex items-center gap-1.5 justify-center sm:justify-start text-[var(--accent-primary)]">
                  <Shield size={18} />
                  <span className="text-[10px] font-bold uppercase tracking-wider">
                    Privacy & Data Governance
                  </span>
                </div>
                <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  Privacy Policy & Terms
                </h1>
                <p className="text-xs text-muted-foreground">
                  Review how Pentoolkit processes and safeguards security scan data before setup.
                </p>
              </div>

                <div className="space-y-2.5 my-1">
                  {POLICY_SECTIONS.map((sec) => {
                    const Icon = sec.icon;
                    return (
                      <div
                        key={sec.title}
                        className="flex items-start gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-3 text-left transition hover:border-[var(--border-strong)]"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-hover)] text-[var(--accent-primary)] border border-[var(--border-default)]">
                          <Icon size={16} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h2 className="text-xs font-semibold text-foreground">{sec.title}</h2>
                          </div>
                          <p className="mt-0.5 text-[11px] text-muted-foreground leading-relaxed">
                            {sec.body}
                          </p>
                          {sec.links && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-3">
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

                <div className="text-[11px] text-muted-foreground text-center sm:text-left leading-relaxed">
                  By clicking accept, you acknowledge our{' '}
                  <a
                    href="/terms-and-conditions"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[var(--accent-primary)] hover:underline"
                  >
                    Terms &amp; Conditions
                  </a>{' '}
                  and{' '}
                  <a
                    href="/privacy-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[var(--accent-primary)] hover:underline"
                  >
                    Privacy Policy
                  </a>
                  .
                </div>

              <AuthActions
                className="mt-1"
                primary={
                  <Button
                    variant="primary"
                    size="md"
                    fullWidth
                    disabled={accepting}
                    icon={accepting ? undefined : ArrowRight}
                    onClick={handleAccept}
                  >
                    {accepting ? (
                      <span className="flex items-center gap-2">
                        <Loader2 size={15} className="animate-spin" />
                        <span>Recording consent…</span>
                      </span>
                    ) : (
                      'Accept and continue'
                    )}
                  </Button>
                }
                secondary={
                  <Button
                    variant="secondary"
                    size="md"
                    fullWidth
                    onClick={() => setShowDeleteModal(true)}
                  >
                    Decline & Delete Account
                  </Button>
                }
              />
            </AuthSection>
          </AuthPanel>
        </div>
      </main>

      {/* Decline / Delete Confirmation Modal */}
      {showDeleteModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-red-500">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500/10">
                <Trash2 size={20} />
              </div>
              <h3 className="text-lg font-bold text-foreground">Decline Consent</h3>
            </div>

            <p className="text-sm text-muted-foreground leading-relaxed">
              If you decline consent, we cannot provide security scanning services. You can submit an immediate account deletion request and exit.
            </p>

            <div className="space-y-2">
              <label htmlFor="confirm-delete-input" className="text-xs text-muted-foreground block">
                Type <span className="font-mono font-bold text-foreground">DELETE</span> to confirm:
              </label>
              <input
                id="confirm-delete-input"
                type="text"
                value={deleteTyped}
                onChange={(e) => setDeleteTyped(e.target.value)}
                placeholder="DELETE"
                className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-app)] px-3 py-2 text-sm text-foreground focus:border-red-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowDeleteModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={deleteTyped !== 'DELETE' || deleting}
                className="border-red-500/40 bg-red-600 text-white hover:bg-red-700 enabled:hover:bg-red-700"
                onClick={handleDeleteRequest}
              >
                {deleting ? 'Deleting…' : 'Delete & Sign out'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
