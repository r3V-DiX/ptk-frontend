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
import { useToast } from '@/contexts/toast-context';
import type { OnboardingPlan } from '@/features/onboarding/onboardingTypes';

export default function OnboardingPlansPage() {
  const router = useRouter();
  const { error: toastError } = useToast();
  const { accountType, selectPlan, completeOnboarding } = useOnboardingStore();
  const [audience, setAudience] = React.useState<'individual' | 'business'>(
    accountType === 'business' ? 'business' : 'individual'
  );

  React.useEffect(() => {
    if (accountType) {
      setAudience(accountType === 'business' ? 'business' : 'individual');
    }
  }, [accountType]);

  const { plans, loading: plansLoading } = useOnboardingPlans(audience);

  const currentIdentityId = sessionStore.getIdentityId();
  const backHref = accountType === 'business' ? '/onboarding/setup' : '/onboarding/consent';

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // If user lands directly on /onboarding/plans but their active organization already has a plan,
  // automatically complete onboarding and redirect to dashboard.
  React.useEffect(() => {
    let isMounted = true;
    async function checkExistingPlan() {
      try {
        const sessionRes = await ptkClient.get('/api/v2/auth/session');
        const sessData = sessionRes.data as { organization?: { plan_id?: string | null; plan?: string | null } };
        if ((sessData?.organization?.plan_id || sessData?.organization?.plan) && isMounted) {
          completeOnboarding(currentIdentityId);
          router.replace('/dashboard');
        }
      } catch (err) {
        console.warn('[OnboardingPlansPage] Session check error:', err);
      }
    }
    void checkExistingPlan();
    return () => {
      isMounted = false;
    };
  }, [completeOnboarding, currentIdentityId, router]);

  const handlePlanSelect = async (plan: OnboardingPlan, options?: { annual?: boolean }) => {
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
          planName: `${plan.name}${options?.annual ? ' (Annual)' : ''}`,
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
            toastError(errMsg);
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
    <div className="h-full w-full flex flex-col overflow-hidden bg-[var(--bg-app)]">
      <OnboardingHeader
        currentStep="plans"
        backHref={backHref}
        onBack={handleBack}
      />

      <main className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:py-6 flex flex-col items-center justify-start lg:justify-center">
        <PlanStep
          plans={plans}
          loading={plansLoading}
          submitting={isSubmitting}
          error={errorMsg}
          audience={audience}
          onAudienceChange={setAudience}
          onSelect={handlePlanSelect}
          onBack={handleBack}
        />
      </main>
    </div>
  );
}
