'use client';
// src/features/settings/components/PlanAndQuotasTab.tsx
// Authoritative Pentoolkit V2 Plan & Quotas Tab Coordinator

import React, { useState, useEffect, useCallback } from 'react';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/contexts/auth-context';
import { ptkClient } from '@/lib/api/client';
import { initiateRazorpayCheckout } from '@/lib/razorpay';
import { PlanQuotasCurrent } from './plan-quotas-current';
import { PlanPricingTiers, type PlanTierItem } from './plan-pricing-tiers';
import { PlanEntitlementsCard } from './plan-entitlements-card';
import { PlanInvoicesTable } from './plan-invoices-table';
import { useBillingPlans } from '@/features/billing/hooks/use-billing-plans';
import { useCurrency } from '@/contexts/currency-context';
import { extractApiError } from '@/lib/utils/api-error';

export function PlanAndQuotasTab() {
  const { data: policy, refetch } = useOrganizationPolicy();
  const { isPlatformAdmin } = useAuth();
  const { currency } = useCurrency();
  const { success: toastSuccess, error: toastError } = useToast();
  const { individualPlans, businessPlans, refetch: refetchPlans } = useBillingPlans();
  const [upgradingId, setUpgradingId] = useState<string | null>(null);

  const isOrgWorkspace =
    policy?.scope === 'organization' ||
    (!policy?.scope && Boolean(policy?.organization_id && !policy?.organization_id.startsWith('personal')));
  const planTier = (policy?.plan?.tier ?? 'FREE').toUpperCase();
  const planName = isPlatformAdmin
    ? 'Platform Admin (Universal)'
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

  const entitlements = (policy?.entitlements ?? {}) as Record<string, boolean>;

  // Dynamically populated from backend admin plans
  const rawPlans = isOrgWorkspace ? businessPlans : individualPlans;
  const availablePlans: PlanTierItem[] = rawPlans.map((p) => ({
    id: p.id,
    name: p.name,
    tier: p.tier,
    monthlyPriceInr: p.monthlyPriceInr,
    tagline: p.tagline,
    scansDaily: p.scansDaily,
    scansMonthly: p.scansMonthly,
    targets: p.targets,
    seats: p.seats,
    features: p.features,
    highlighted: p.highlighted,
  }));

  const [invoices, setInvoices] = useState<any[]>([]);
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [invoicesError, setInvoicesError] = useState<string | null>(null);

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
      const errMsg = extractApiError(err, 'Failed to load payment transactions');
      setInvoicesError(errMsg);
      setInvoices([]);
    } finally {
      setLoadingInvoices(false);
    }
  }, [isOrgWorkspace, policy?.organization_id]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const handleSwitchPlan = async (planId: string, planDisplayName: string) => {
    setUpgradingId(planId);
    await initiateRazorpayCheckout({
      planId,
      planName: planDisplayName,
      organizationId: isOrgWorkspace ? policy?.organization_id : undefined,
      currency: currency,
      onSuccess: async () => {
        toastSuccess(`Plan successfully upgraded to ${planDisplayName}! Your updated quotas are now active.`);
        await refetch();
        await refetchPlans();
        await fetchInvoices();
        setUpgradingId(null);
      },
      onError: (errorMsg) => {
        toastError(errorMsg);
        setUpgradingId(null);
      },
      onDismiss: () => {
        setUpgradingId(null);
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Current Plan & Consumption Gauges */}
      <PlanQuotasCurrent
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

      {/* 2. Upgrade & Pricing Cards (Live dynamic admin-configured plans) */}
      {!isPlatformAdmin && (
        <PlanPricingTiers
          availablePlans={availablePlans}
          currentTier={policy?.plan?.tier}
          upgradingId={upgradingId}
          isOrgWorkspace={isOrgWorkspace}
          onSwitchPlan={handleSwitchPlan}
        />
      )}

      {/* 3. Feature Entitlements */}
      <PlanEntitlementsCard
        isPlatformAdmin={Boolean(isPlatformAdmin)}
        entitlements={entitlements}
        planTier={planTier}
      />

      {/* 4. Payment History & Invoices */}
      <PlanInvoicesTable
        invoices={invoices}
        loadingInvoices={loadingInvoices}
        invoicesError={invoicesError}
        onRefreshInvoices={fetchInvoices}
      />
    </div>
  );
}
