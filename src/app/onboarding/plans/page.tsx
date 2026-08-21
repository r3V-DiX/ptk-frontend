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
import { initiateRazorpayCheckout } from '@/lib/razorpay';
import type { OnboardingPlan } from '@/features/onboarding/onboardingTypes';

export default function OnboardingPlansPage() {
  const router = useRouter();
  const { accountType, selectPlan, completeOnboarding } = useOnboardingStore();
  const initialAudience = accountType === 'individual' ? 'individual' : 'business';
  const [currentAudience, setCurrentAudience] = React.useState<'individual' | 'business'>(initialAudience);
  const { plans, loading: plansLoading } = useOnboardingPlans(currentAudience);

  const currentIdentityId = sessionStore.getIdentityId();
  const backHref = accountType === 'business' ? '/onboarding/setup' : '/onboarding/consent';

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handlePlanSelect = async (plan: OnboardingPlan) => {
    setIsSubmitting(true);
    setErrorMsg(null);
    selectPlan(plan, currentIdentityId);

    try {
      // 1. Check active organization in store
      let targetOrgId = sessionStore.getActiveOrgId() || orgStore.getOrgId();

      // 2. If missing, look up accessible organizations
      if (!targetOrgId) {
        try {
          const orgsRes = await ptkClient.get('/api/v2/organizations');
          const rawData = orgsRes.data as any;
          const items = Array.isArray(rawData) ? rawData : (rawData?.items || rawData?.data?.items || []);
          if (items.length > 0) {
            targetOrgId = items[0]?.organization?.id || items[0]?.id || items[0]?.org_id;
          }
        } catch (orgErr) {
          console.warn('[OnboardingPlansPage] Failed to list orgs:', orgErr);
        }
      }

      // 3. If still missing, check session endpoint
      if (!targetOrgId) {
        try {
          const sessionRes = await ptkClient.get('/api/v2/auth/session');
          const sessData = sessionRes.data as any;
          targetOrgId =
            sessData?.organization?.id ||
            sessData?.data?.organization?.id ||
            sessData?.data?.context?.organization_id;
        } catch (sessErr) {
          console.warn('[OnboardingPlansPage] Failed to fetch session:', sessErr);
        }
      }

      // 4. Default to 'personal' if individual or no org found
      if (!targetOrgId) {
        targetOrgId = 'personal';
      }

      // 5. If paid plan, launch Razorpay Checkout modal
      const isPaid = (plan.priceMonthly && plan.priceMonthly > 0) || (plan.tier && plan.tier !== 'FREE');
      if (isPaid) {
        await initiateRazorpayCheckout({
          planId: plan.id,
          planName: plan.name,
          organizationId: targetOrgId !== 'personal' ? targetOrgId : undefined,
          onSuccess: async () => {
            if (targetOrgId !== 'personal') {
              sessionStore.applyContext({ active_org_id: targetOrgId });
              orgStore.setOrgId(targetOrgId);
            }
            completeOnboarding(currentIdentityId);
            router.push('/dashboard');
          },
          onError: (errMsg) => {
            setErrorMsg(errMsg);
            setIsSubmitting(false);
          },
          onDismiss: () => {
            setIsSubmitting(false);
          },
        });
        return;
      }

      // 6. Free tier immediate assignment
      await ptkClient.post(`/api/v2/organizations/${targetOrgId}/plan`, { plan_id: plan.id });
      
      if (targetOrgId !== 'personal') {
        sessionStore.applyContext({ active_org_id: targetOrgId });
        orgStore.setOrgId(targetOrgId);
      }
      completeOnboarding(currentIdentityId);
      router.push('/dashboard');
    } catch (err: any) {
      console.warn('[OnboardingPlansPage] Warning during plan assignment:', err);
      completeOnboarding(currentIdentityId);
      router.push('/dashboard');
    } finally {
      setIsSubmitting(false);
    }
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
