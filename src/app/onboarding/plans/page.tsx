'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { OnboardingHeader } from '@/components/onboarding/OnboardingHeader';
import { PlanStep } from '@/features/onboarding/PlanStep';
import { useOnboardingPlans } from '@/features/onboarding/plans';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { ptkClient } from '@/lib/api/client';
import { sessionStore } from '@/lib/store/sessionStore';
import { orgStore } from '@/lib/store/orgStore';
import type { OnboardingPlan } from '@/features/onboarding/onboardingTypes';

export default function OnboardingPlansPage() {
  const router = useRouter();
  const { accountType, selectPlan, completeOnboarding } = useOnboardingStore();
  const initialAudience = accountType === 'individual' ? 'individual' : 'business';
  const [currentAudience, setCurrentAudience] = React.useState<'individual' | 'business'>(initialAudience);
  const { plans, loading: plansLoading } = useOnboardingPlans(currentAudience);

  const currentIdentityId = sessionStore.getIdentityId();
  const backHref = accountType === 'business' ? '/onboarding/setup' : '/onboarding/consent';

  const handlePlanSelect = async (plan: OnboardingPlan) => {
    selectPlan(plan, currentIdentityId);
    try {
      // 1. Check active organization in store
      let targetOrgId = sessionStore.getActiveOrgId() || orgStore.getOrgId();

      // 2. If missing, look up accessible organizations
      if (!targetOrgId) {
        const orgsRes = await ptkClient.get('/api/v2/organizations');
        const items = orgsRes.data?.data?.items || orgsRes.data?.items || [];
        if (items.length > 0) {
          targetOrgId = items[0]?.organization?.id || items[0]?.id;
        }
      }

      // 3. If still missing, check session endpoint
      if (!targetOrgId) {
        const sessionRes = await ptkClient.get('/api/v2/auth/session');
        targetOrgId =
          sessionRes.data?.data?.organization?.id ||
          sessionRes.data?.organization?.id ||
          sessionRes.data?.data?.context?.organization_id;
      }

      // 4. Assign plan to the active organization
      if (targetOrgId) {
        await ptkClient.post(`/api/v2/organizations/${targetOrgId}/plan`, { plan_id: plan.id });
        sessionStore.applyContext({ active_org_id: targetOrgId });
        orgStore.setOrgId(targetOrgId);
      }
    } catch (err) {
      console.warn('[OnboardingPlansPage] Failed to assign plan to organization:', err);
    }
    completeOnboarding(currentIdentityId);
    router.push('/dashboard');
  };

  const handleBack = () => {
    router.push(backHref);
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[var(--bg-app)]">
      <OnboardingHeader
        currentStep="plans"
        backHref={backHref}
        onBack={handleBack}
      />

      <main className="flex-1 flex items-center justify-center px-4 overflow-y-auto sm:overflow-hidden">
        <PlanStep
          plans={plans}
          loading={plansLoading}
          audience={currentAudience}
          onAudienceChange={setCurrentAudience}
          onSelect={handlePlanSelect}
          onBack={handleBack}
        />
      </main>
    </div>
  );
}
