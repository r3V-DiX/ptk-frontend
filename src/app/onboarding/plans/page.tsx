'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { OnboardingHeader } from '@/components/onboarding/OnboardingHeader';
import { PlanStep } from '@/features/onboarding/PlanStep';
import { useOnboardingPlans } from '@/features/onboarding/plans';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { ptkClient } from '@/lib/api/client';
import { sessionStore } from '@/lib/store/sessionStore';
import type { OnboardingPlan } from '@/features/onboarding/onboardingTypes';

export default function OnboardingPlansPage() {
  const router = useRouter();
  const { accountType, selectPlan, completeOnboarding } = useOnboardingStore();
  const { plans, loading: plansLoading } = useOnboardingPlans();

  const currentIdentityId = sessionStore.getIdentityId();
  const backHref = accountType === 'business' ? '/onboarding/setup' : '/onboarding/consent';

  const handlePlanSelect = async (plan: OnboardingPlan) => {
    selectPlan(plan, currentIdentityId);
    try {
      const sessionRes = await ptkClient.get('/api/v2/auth/session');
      const activeOrgId = sessionRes.data?.data?.organization?.id;
      if (activeOrgId) {
        await ptkClient.post(`/api/v2/organizations/${activeOrgId}/plan`, { plan_id: plan.id });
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
          onSelect={handlePlanSelect}
          onBack={handleBack}
        />
      </main>
    </div>
  );
}
