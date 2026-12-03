'use client';
// src/app/dashboard/billing/page.tsx
// Authoritative Pentoolkit V2 Plans & Billing Coordinator

import React, { useState, useEffect, useCallback } from 'react';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/contexts/auth-context';
import { ptkClient } from '@/lib/api/client';
import { initiateRazorpayCheckout } from '@/lib/razorpay';
import { BillingHeader } from '@/components/billing/billing-header';
import { BillingCurrentPlan } from '@/components/billing/billing-current-plan';
import { BillingPricingCards, type PlanItem } from '@/components/billing/billing-pricing-cards';
import { BillingFeatureMatrix } from '@/components/billing/billing-feature-matrix';
import { BillingInvoicesTable } from '@/components/billing/billing-invoices-table';
import { BillingFaq } from '@/components/billing/billing-faq';
import { OrderReviewModal, SuccessModal } from '@/components/billing/billing-modals';
import { BILLING_FAQS } from '@/components/billing/billing-data';
import { useBillingPlans } from '@/features/billing/hooks/use-billing-plans';
import { useCurrency } from '@/contexts/currency-context';
import { extractApiError } from '@/lib/utils/api-error';

export default function PlansAndBillingPage() {
  const { isPlatformAdmin } = useAuth();
  const { currency } = useCurrency();
  const { data: policy, isLoading: policyLoading, refetch: refetchPolicy } = useOrganizationPolicy();
  const { success: toastSuccess, error: toastError } = useToast();
  const { individualPlans, businessPlans, isLoading: plansLoading, refetch: refetchPlans } = useBillingPlans();

  const isOrgWorkspace =
    policy?.scope === 'organization' ||
    (!policy?.scope && Boolean(policy?.organization_id && !policy?.organization_id.startsWith('personal')));

  const [annualBilling, setAnnualBilling] = useState(false);
  const [upgradingId, setUpgradingId] = useState<string | null>(null);
  const [reviewOrderPlan, setReviewOrderPlan] = useState<PlanItem | null>(null);
  const [successModalData, setSuccessModalData] = useState<{
    planName: string;
    planTier: string;
    scansDaily: string;
    targets: string;
  } | null>(null);

  const [invoices, setInvoices] = useState<any[]>([]);
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [invoicesError, setInvoicesError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const planTier = (policy?.plan?.tier ?? 'FREE').toUpperCase();
  const planName = isPlatformAdmin
    ? 'Platform Admin'
    : policy?.plan?.name ?? (planTier === 'FREE' ? (isOrgWorkspace ? 'Free Basic Plan' : 'Free Plan') : `${planTier} Plan`);

  const dailyQuota = policy?.quotas?.scans_per_day;
  const monthlyQuota = policy?.quotas?.scans_per_month;
  const targetQuota = policy?.quotas?.targets;

  const dailyUsed = dailyQuota?.used ?? 0;
  const dailyLimit = isPlatformAdmin
    ? null
    : dailyQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 5 : 3) : planTier === 'PRO' ? (isOrgWorkspace ? 50 : 20) : null);
  const dailyPct = dailyLimit ? Math.min(100, Math.round((dailyUsed / dailyLimit) * 100)) : 0;

  const monthlyUsed = monthlyQuota?.used ?? 0;
  const monthlyLimit = isPlatformAdmin
    ? null
    : monthlyQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 50 : 20) : planTier === 'PRO' ? (isOrgWorkspace ? 1000 : 500) : null);
  const monthlyPct = monthlyLimit ? Math.min(100, Math.round((monthlyUsed / monthlyLimit) * 100)) : 0;

  const targetUsed = targetQuota?.used ?? 0;
  const targetLimit = isPlatformAdmin
    ? null
    : targetQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 5 : 2) : planTier === 'PRO' ? (isOrgWorkspace ? 50 : 25) : null);
  const targetPct = targetLimit ? Math.min(100, Math.round((targetUsed / targetLimit) * 100)) : 0;

  // Dynamically populated from backend admin plans
  const availablePlans = isOrgWorkspace ? businessPlans : individualPlans;

  const fetchInvoices = useCallback(async () => {
    setLoadingInvoices(true);
    setInvoicesError(null);
    try {
      const orgId = isOrgWorkspace ? policy?.organization_id : undefined;
      const res = await ptkClient.get('/api/v2/billing/invoices', {
        params: orgId ? { organization_id: orgId } : undefined,
      });
      setInvoices(res.data?.data?.items || []);
    } catch (err: unknown) {
      setInvoices([]);
      setInvoicesError(extractApiError(err, 'Failed to load invoices. Please try again.'));
    } finally {
      setLoadingInvoices(false);
    }
  }, [isOrgWorkspace, policy?.organization_id]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const handleExecuteCheckout = async () => {
    if (!reviewOrderPlan) return;
    const plan = reviewOrderPlan;
    setUpgradingId(plan.id);
    setReviewOrderPlan(null);

    await initiateRazorpayCheckout({
      planId: plan.id,
      planName: plan.name,
      organizationId: isOrgWorkspace ? policy?.organization_id : undefined,
      currency: currency,
      annualBilling: annualBilling,
      onSuccess: async () => {
        toastSuccess(`Successfully upgraded to ${plan.name}!`);
        await refetchPolicy();
        await refetchPlans();
        await fetchInvoices();
        setUpgradingId(null);
        setSuccessModalData({
          planName: plan.name,
          planTier: plan.tier,
          scansDaily: plan.scansDaily,
          targets: plan.targets,
        });
      },
      onError: (msg) => {
        toastError(msg);
        setUpgradingId(null);
      },
      onDismiss: () => {
        setUpgradingId(null);
      },
    });
  };

  const handleDownloadInvoice = async (paymentId: string) => {
    setDownloadingId(paymentId);
    try {
      const res = await ptkClient.get(`/api/v2/billing/invoices/${paymentId}/download`, {
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${paymentId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      toastError('Download Failed', extractApiError(err, 'Failed to download invoice. Please try again.'));
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-24 animate-fadeUp">
      {/* 1. Header with Currency & Annual Toggles */}
      <BillingHeader
        loading={policyLoading}
        isOrgWorkspace={isOrgWorkspace}
        planName={planName}
        planTier={planTier}
        isPlatformAdmin={Boolean(isPlatformAdmin)}
        annualBilling={annualBilling}
        onAnnualBillingChange={setAnnualBilling}
      />

      {/* 2. Current Plan & Consumption Gauges */}
      <BillingCurrentPlan
        loading={policyLoading}
        planName={planName}
        planTier={planTier}
        isPlatformAdmin={Boolean(isPlatformAdmin)}
        dailyUsed={dailyUsed}
        dailyLimit={dailyLimit}
        dailyPct={dailyPct}
        monthlyUsed={monthlyUsed}
        monthlyLimit={monthlyLimit}
        monthlyPct={monthlyPct}
        targetUsed={targetUsed}
        targetLimit={targetLimit}
        targetPct={targetPct}
      />

      {/* 3. Pricing Plan Cards (Live dynamic admin-configured plans) */}
      {!isPlatformAdmin && (
        <BillingPricingCards
          loading={plansLoading || policyLoading}
          plans={availablePlans}
          currentTier={policy?.plan?.tier}
          annualBilling={annualBilling}
          upgradingId={upgradingId}
          onSelectPlan={setReviewOrderPlan}
        />
      )}

      {/* 4. Complete Feature Comparison Matrix */}
      <BillingFeatureMatrix isOrgWorkspace={isOrgWorkspace} />

      {/* 5. Invoices & Receipts */}
      <BillingInvoicesTable
        invoices={invoices}
        loadingInvoices={loadingInvoices}
        invoicesError={invoicesError}
        downloadingId={downloadingId}
        onRefreshInvoices={fetchInvoices}
        onDownloadInvoice={handleDownloadInvoice}
      />

      {/* 6. FAQ Accordion */}
      <BillingFaq faqs={BILLING_FAQS} />

      {/* Modals */}
      <OrderReviewModal
        plan={reviewOrderPlan}
        annualBilling={annualBilling}
        loading={Boolean(upgradingId)}
        onConfirm={handleExecuteCheckout}
        onCancel={() => setReviewOrderPlan(null)}
      />

      <SuccessModal data={successModalData} onClose={() => setSuccessModalData(null)} />
    </div>
  );
}
