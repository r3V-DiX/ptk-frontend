'use client';

/**
 * src/app/onboarding/plans/page.tsx
 *
 * Tier selection step of the onboarding flow.
 * Synchronizes account type from session, guards business organization
 * prerequisites, supports zero-scroll layout, and handles multi-currency checkout.
 * Strictly under 220 lines.
 */

import React, { useEffect, useState } from 'react';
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
import { useCurrency } from '@/contexts/currency-context';
import { logger } from '@/lib/utils/logger';
import type { OnboardingPlan } from '@/features/onboarding/onboardingTypes';

export default function OnboardingPlansPage() {
  const router = useRouter();
  const { error: toastError, info: toastInfo } = useToast();
  const { currency } = useCurrency();
  const { accountType, setAccountType, selectPlan, completeOnboarding } = useOnboardingStore();
  const [audience, setAudience] = useState<'individual' | 'business'>(
    accountType === 'business' ? 'business' : 'individual'
  );

  // 1. Edge Case: Sync accountType from session if cleared or directly accessed
  useEffect(() => {
    if (accountType) {
      setAudience(accountType === 'business' ? 'business' : 'individual');
      return;
    }

    async function syncSessionAccountType() {
      try {
        const sessRes = await ptkClient.get('/api/v2/auth/session');
        const sessData = sessRes.data as any;
        const rawType = sessData?.identity?.account_type || sessData?.data?.identity?.account_type;
        const email = sessData?.identity?.primary_email || sessData?.data?.identity?.primary_email || '';
        const isPublic = /@(gmail|yahoo|outlook|hotmail|icloud|proton|live|mail)\./i.test(email);

        if (rawType === 'business' || (!isPublic && email.includes('@'))) {
          setAccountType('business');
          setAudience('business');
        } else {
          setAccountType('individual');
          setAudience('individual');
        }
      } catch (err) {
        logger.warn('[OnboardingPlansPage] Failed to sync session account type', { err });
        setAccountType('individual');
        setAudience('individual');
      }
    }

    syncSessionAccountType();
  }, [accountType, setAccountType]);

  const { plans, loading: plansLoading } = useOnboardingPlans(audience);
  const currentIdentityId = sessionStore.getIdentityId();
  const backHref = accountType === 'business' ? '/onboarding/setup' : '/onboarding/consent';

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handlePlanSelect = async (plan: OnboardingPlan, options?: { annual?: boolean }) => {
    setIsSubmitting(true);
    setErrorMsg(null);
    selectPlan(plan, currentIdentityId);

    try {
      // 1. Resolve active organization in store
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
          logger.warn('[OnboardingPlansPage] Failed to list orgs', { orgErr });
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
          logger.warn('[OnboardingPlansPage] Failed to fetch session', { sessErr });
        }
      }

      // 4. Edge Case: Business Plan prerequisite guard (Requires organization)
      const isBusinessTier = audience === 'business' || plan.audience === 'business' || plan.id.includes('business');
      if (isBusinessTier && (!targetOrgId || targetOrgId === 'personal')) {
        toastInfo('Please configure your team organization before selecting a business plan.');
        router.push('/onboarding/setup');
        setIsSubmitting(false);
        return;
      }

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
          currency: currency,
          annualBilling: Boolean(options?.annual),
          onSuccess: async () => {
            if (targetOrgId !== 'personal') {
              sessionStore.applyContext({ active_org_id: targetOrgId });
              orgStore.setOrgId(targetOrgId);
            }
            completeOnboarding(currentIdentityId);
            router.push('/dashboard');
          },
          onError: (errMsg) => {
            // Edge Case: Currency unsupported by merchant gateway keys
            if (errMsg.toLowerCase().includes('currency') && currency !== 'INR') {
              const friendly = `Currency ${currency} is not active on the merchant account. Please select INR (₹) to complete checkout.`;
              setErrorMsg(friendly);
              toastError(friendly);
            } else {
              setErrorMsg(errMsg);
              toastError(errMsg);
            }
            setIsSubmitting(false);
          },
          onDismiss: () => {
            setIsSubmitting(false);
          },
        });
        return;
      }

      // 6. Free tier immediate assignment via canonical /api/v2/plans/select
      try {
        await ptkClient.post('/api/v2/plans/select', {
          plan_id: plan.id,
          organization_id: targetOrgId && targetOrgId !== 'personal' ? targetOrgId : undefined,
        });
      } catch (assignErr) {
        logger.warn('[OnboardingPlansPage] Plan select warning, proceeding to complete', { assignErr });
      }

      if (targetOrgId && targetOrgId !== 'personal') {
        sessionStore.applyContext({ active_org_id: targetOrgId });
        orgStore.setOrgId(targetOrgId);
      }
      completeOnboarding(currentIdentityId);
      router.push('/dashboard');
    } catch (err: any) {
      logger.warn('[OnboardingPlansPage] Warning during plan assignment', { err });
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
    <div className="relative h-screen max-h-screen w-full flex flex-col overflow-hidden bg-[#F8FAFC] dark:bg-slate-950 transition-colors">
      {/* Ambient background glows matching mockup */}
      <div className="pointer-events-none absolute -top-40 -left-40 h-[500px] w-[500px] rounded-full bg-indigo-200/20 dark:bg-indigo-900/10 blur-3xl" />
      <div className="pointer-events-none absolute top-20 -right-40 h-[600px] w-[600px] rounded-full bg-purple-200/20 dark:bg-purple-900/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 left-1/3 h-[500px] w-[500px] rounded-full bg-blue-100/15 dark:bg-blue-950/10 blur-3xl" />

      <OnboardingHeader
        currentStep="plans"
        backHref={backHref}
        onBack={handleBack}
      />

      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto px-3 sm:px-4 py-1.5 sm:py-2 flex flex-col items-center justify-center">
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
