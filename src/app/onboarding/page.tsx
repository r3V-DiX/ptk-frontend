'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { sessionStore } from '@/lib/store/sessionStore';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { useConsent } from '@/contexts/consent-context';
import { isPublicEmailDomain } from '@/lib/auth/emailDomain';
import { ONBOARDING_ORGS_KEY, ONBOARDING_SESSION_KEY } from '@/features/onboarding/onboardingTypes';
import type { V2OrganizationListResponse, V2SessionResponse } from '@/features/auth/types/v2';

export default function OnboardingRootPage() {
  const router = useRouter();
  const { isCompleteFor, accountType, setAccountType, completeOnboarding } = useOnboardingStore();
  const { consentRequired } = useConsent();

  const currentIdentityId = sessionStore.getIdentityId();
  const hasV2Session = sessionStore.hasSession();
  const isComplete = isCompleteFor(currentIdentityId);

  const orgsQuery = useQuery<V2OrganizationListResponse, Error>({
    queryKey: ONBOARDING_ORGS_KEY,
    queryFn: () => authServiceV2.listV2Organizations(),
    enabled: !isComplete && hasV2Session,
    retry: 1,
  });

  const sessionQuery = useQuery<V2SessionResponse, Error>({
    queryKey: ONBOARDING_SESSION_KEY,
    queryFn: () => authServiceV2.getV2Session(),
    enabled: !isComplete && hasV2Session,
    retry: 1,
  });

  useEffect(() => {
    if (isComplete) {
      router.replace('/dashboard');
      return;
    }

    if (!sessionQuery.data) return;

    const userEmail = sessionQuery.data?.identity?.primary_email;
    const isPublic = isPublicEmailDomain(userEmail);
    const identityAcctType = sessionQuery.data?.identity?.account_type?.toLowerCase();

    // If the user registered with a personal domain, lock account type to individual
    let effectiveAccountType = accountType;
    if (isPublic || identityAcctType === 'personal' || identityAcctType === 'individual') {
      effectiveAccountType = 'individual';
      if (accountType !== 'individual') {
        setAccountType('individual');
      }
    } else if (identityAcctType === 'business') {
      effectiveAccountType = 'business';
      if (accountType !== 'business') {
        setAccountType('business');
      }
    }

    if (!effectiveAccountType) {
      router.replace('/onboarding/account-type');
      return;
    }

    if (consentRequired) {
      router.replace('/onboarding/consent');
      return;
    }

    if (effectiveAccountType === 'business') {
      const hasOrgs = (orgsQuery.data?.items.length ?? 0) > 0;
      const activeWorkspaceId = sessionQuery.data?.workspace?.id;
      const currentOrg = sessionQuery.data?.organization;
      if (!hasOrgs || !activeWorkspaceId) {
        router.replace('/onboarding/setup');
        return;
      }
      // If the user already has an active workspace and an assigned plan, onboarding is finished
      if (currentOrg?.plan_id || currentOrg?.plan) {
        completeOnboarding(currentIdentityId);
        router.replace('/dashboard');
        return;
      }
    }

    router.replace('/onboarding/plans');
  }, [
    isComplete,
    accountType,
    setAccountType,
    consentRequired,
    orgsQuery.data,
    sessionQuery.data,
    completeOnboarding,
    currentIdentityId,
    router,
  ]);

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[var(--bg-app)]">
      <div className="flex flex-col items-center gap-3">
        <Loader2 size={24} className="animate-spin text-muted-foreground" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">Loading onboarding…</p>
      </div>
    </div>
  );
}
