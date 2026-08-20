'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SpinnerGap as Loader2 } from '@phosphor-icons/react';
import { OnboardingHeader } from '@/components/onboarding/OnboardingHeader';
import { OrganizationSetupStep } from '@/components/onboarding/OrganizationSetupStep';
import { OrgWorkspaceSetup } from '@/components/onboarding/OrgWorkspaceSetup';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { useAuth } from '@/contexts/auth-context';
import { isPublicEmailDomain } from '@/lib/auth/emailDomain';
import { ONBOARDING_ORGS_KEY, ONBOARDING_SESSION_KEY } from '@/features/onboarding/onboardingTypes';
import type { V2OrganizationListResponse, V2SessionResponse } from '@/features/auth/types/v2';

export default function OnboardingSetupPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { accountType, setAccountType } = useOnboardingStore();

  const isPublic = isPublicEmailDomain(user?.email);
  const isPersonal = isPublic || accountType === 'individual' || user?.accountType === 'PERSONAL';

  useEffect(() => {
    if (isPersonal) {
      setAccountType('individual');
      router.replace('/onboarding/plans');
    }
  }, [isPersonal, setAccountType, router]);

  const orgsQuery = useQuery<V2OrganizationListResponse, Error>({
    queryKey: ONBOARDING_ORGS_KEY,
    queryFn: () => authServiceV2.listV2Organizations(),
    enabled: !isPersonal,
    retry: 1,
  });

  const handleOrgSetupComplete = (session: V2SessionResponse) => {
    queryClient.setQueryData<V2SessionResponse>(ONBOARDING_SESSION_KEY, session);
    void queryClient.invalidateQueries({ queryKey: ONBOARDING_ORGS_KEY });
    router.push('/onboarding/plans');
  };

  const handleOrgWorkspaceComplete = (session: V2SessionResponse) => {
    queryClient.setQueryData<V2SessionResponse>(ONBOARDING_SESSION_KEY, session);
    router.push('/onboarding/plans');
  };

  const hasOrgs = (orgsQuery.data?.items.length ?? 0) > 0;

  return (
    <div className="h-full w-full flex flex-col overflow-hidden">
      <OnboardingHeader
        currentStep="setup"
        backHref="/onboarding/account-type"
      />

      <main className="flex-1 flex items-center justify-center p-4 overflow-hidden">
        {orgsQuery.isLoading ? (
          <div className="flex flex-col items-center gap-3 py-12">
            <Loader2 size={24} className="animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Checking workspace status…</p>
          </div>
        ) : (
          <div className="w-full max-w-[540px]">
            {!hasOrgs ? (
              <OrganizationSetupStep
                onComplete={handleOrgSetupComplete}
                onBack={() => router.push('/onboarding/consent')}
              />
            ) : (
              <OrgWorkspaceSetup
                onComplete={handleOrgWorkspaceComplete}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
