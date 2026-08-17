'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { User, Buildings as Building2, ArrowRight, Check, CheckCircle as CheckCircle2, Shield, Lock, Info } from '@phosphor-icons/react';
import { OnboardingHeader } from '@/components/onboarding/OnboardingHeader';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { useAuth } from '@/contexts/auth-context';
import { sessionStore } from '@/lib/store/sessionStore';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { isPublicEmailDomain, getEmailDomain } from '@/lib/auth/emailDomain';
import { Button } from '@/features/auth/components/buttons';
import { AuthPanel, AuthSection, AuthActions } from '@/features/auth/layouts';
import { cn } from '@/lib/cn';

export default function AccountTypePage() {
  const router = useRouter();
  const { user } = useAuth();
  const { accountType, setAccountType } = useOnboardingStore();

  const [resolvedEmail, setResolvedEmail] = useState<string>(user?.email || '');

  useEffect(() => {
    if (user?.email) {
      setResolvedEmail(user.email);
    } else {
      authServiceV2.getV2Session().then((s) => {
        const email = s?.identity?.primary_email || '';
        if (email) setResolvedEmail(email);
      }).catch(() => {});
    }
  }, [user]);

  const isPublicEmail = isPublicEmailDomain(resolvedEmail);
  const emailDomain = getEmailDomain(resolvedEmail) || 'gmail.com';

  const [selectedType, setSelectedType] = useState<'individual' | 'business'>(
    isPublicEmail ? 'individual' : (accountType || 'individual')
  );

  useEffect(() => {
    if (isPublicEmail) {
      setSelectedType('individual');
    }
  }, [isPublicEmail]);

  const handleContinue = () => {
    const finalType = isPublicEmail ? 'individual' : selectedType;
    setAccountType(finalType);
    router.push('/onboarding/consent');
  };

  return (
    <div className="h-full w-full flex flex-col overflow-hidden">
      <OnboardingHeader currentStep="account-type" showBack={false} />

      <main className="flex-1 flex items-center justify-center px-4 py-2 overflow-hidden">
        <div className="mx-auto w-full max-w-[640px]">
          <AuthPanel className="p-5 sm:p-7 shadow-2xl border-[var(--border-default)] backdrop-blur-md bg-[var(--bg-card)]/95">
            <AuthSection className="gap-3 sm:gap-4">
              <div className="flex flex-col gap-1 text-center sm:text-left">
                <div className="flex items-center gap-1.5 justify-center sm:justify-start text-[var(--accent-primary)]">
                  <Shield size={16} />
                  <span className="text-[10px] font-bold uppercase tracking-wider">
                    Profile Type
                  </span>
                </div>
                <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  Choose your account type
                </h1>
                <p className="text-xs text-muted-foreground">
                  Select how you plan to use Pentoolkit to tailor your workspace and team setup.
                </p>
              </div>

              {isPublicEmail && (
                <div className="flex items-start gap-2 rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-xs text-blue-300">
                  <Info size={16} className="mt-0.5 shrink-0 text-blue-400" />
                  <span>
                    You are signed in with a personal email domain (<strong className="font-semibold text-blue-200">@{emailDomain}</strong>). Individual profile is selected. Business accounts require a company work email.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 mt-1">
                {/* Individual Card */}
                <button
                  type="button"
                  onClick={() => setSelectedType('individual')}
                  className={cn(
                    'relative flex flex-col justify-between gap-3 rounded-xl border p-4 text-left transition-all',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
                    selectedType === 'individual'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] ring-1 ring-[var(--accent-primary)] shadow-sm'
                      : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]'
                  )}
                >
                  <div className="flex items-center justify-between w-full">
                    <div
                      className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-lg border',
                        selectedType === 'individual'
                          ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                          : 'bg-[var(--bg-hover)] text-muted-foreground border-[var(--border-default)]'
                      )}
                    >
                      <User size={18} />
                    </div>
                    {selectedType === 'individual' ? (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white">
                        <Check size={10} strokeWidth={3} />
                      </span>
                    ) : (
                      <span className="h-4 w-4 rounded-full border border-[var(--border-strong)]" />
                    )}
                  </div>

                  <div>
                    <h2 className="text-sm font-semibold text-foreground">Individual</h2>
                    <p className="mt-0.5 text-[11px] text-muted-foreground leading-relaxed">
                      For solo security researchers, bug bounty hunters, and personal auditors.
                    </p>
                  </div>

                  <ul className="mt-1 space-y-1 border-t border-[var(--border-default)] pt-2.5 text-[11px] text-muted-foreground">
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 size={12} className="text-[var(--accent-primary)] shrink-0" />
                      <span>Personal workspace</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 size={12} className="text-[var(--accent-primary)] shrink-0" />
                      <span>Instant automated scans</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 size={12} className="text-[var(--accent-primary)] shrink-0" />
                      <span>Report exports & findings</span>
                    </li>
                  </ul>
                </button>

                {/* Business Card */}
                <button
                  type="button"
                  disabled={isPublicEmail}
                  onClick={() => !isPublicEmail && setSelectedType('business')}
                  className={cn(
                    'relative flex flex-col justify-between gap-3 rounded-xl border p-4 text-left transition-all',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
                    isPublicEmail
                      ? 'cursor-not-allowed opacity-60 border-[var(--border-default)] bg-[var(--bg-card)]'
                      : selectedType === 'business'
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] ring-1 ring-[var(--accent-primary)] shadow-sm'
                        : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]'
                  )}
                >
                  {isPublicEmail ? (
                    <span className="absolute -top-2.5 right-3 flex items-center gap-1 rounded-full bg-[var(--bg-surface-3)] px-2 py-0.5 text-[9px] font-semibold text-amber-400 border border-amber-500/20">
                      <Lock size={10} /> Work email only
                    </span>
                  ) : null}

                  <div className="flex items-center justify-between w-full">
                    <div
                      className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-lg border',
                        !isPublicEmail && selectedType === 'business'
                          ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                          : 'bg-[var(--bg-hover)] text-muted-foreground border-[var(--border-default)]'
                      )}
                    >
                      <Building2 size={18} />
                    </div>
                    {!isPublicEmail && selectedType === 'business' ? (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white">
                        <Check size={10} strokeWidth={3} />
                      </span>
                    ) : (
                      <span className="h-4 w-4 rounded-full border border-[var(--border-strong)]" />
                    )}
                  </div>

                  <div>
                    <h2 className="text-sm font-semibold text-foreground">Business / Team</h2>
                    <p className="mt-0.5 text-[11px] text-muted-foreground leading-relaxed">
                      {isPublicEmail
                        ? 'Requires a corporate email domain (e.g. @company.com) to create an organization.'
                        : 'For security teams, agencies, and companies with multi-member assets.'}
                    </p>
                  </div>

                  <ul className="mt-1 space-y-1 border-t border-[var(--border-default)] pt-2.5 text-[11px] text-muted-foreground">
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 size={12} className="text-[var(--accent-primary)] shrink-0" />
                      <span>Shared organization & team</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 size={12} className="text-[var(--accent-primary)] shrink-0" />
                      <span>Collaborative target scoping</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 size={12} className="text-[var(--accent-primary)] shrink-0" />
                      <span>Audit logs & custom RBAC</span>
                    </li>
                  </ul>
                </button>
              </div>

              <AuthActions
                className="mt-1"
                primary={
                  <Button
                    variant="primary"
                    size="md"
                    fullWidth
                    icon={ArrowRight}
                    onClick={handleContinue}
                  >
                    Continue as {selectedType === 'business' && !isPublicEmail ? 'Business' : 'Individual'}
                  </Button>
                }
              />
            </AuthSection>
          </AuthPanel>
        </div>
      </main>
    </div>
  );
}
