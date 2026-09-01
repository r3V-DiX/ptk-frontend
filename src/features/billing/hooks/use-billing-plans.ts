'use client';
// src/features/billing/hooks/use-billing-plans.ts
// Authoritative Dynamic Subscription Plans Hook for Pentoolkit V2 (INR Standard)

import { useQuery } from '@tanstack/react-query';
import { ptkClient } from '@/lib/api/client';
import type { PlanItem } from '@/components/billing/billing-pricing-cards';
import { INDIVIDUAL_PLANS as FALLBACK_INDIVIDUAL, BUSINESS_PLANS as FALLBACK_BUSINESS } from '@/components/billing/billing-data';

export const BILLING_PLANS_QUERY_KEY = ['billing', 'plans'] as const;

interface BackendPlanItem {
  id: string;
  name: string;
  tier: string;
  audience?: 'individual' | 'business' | 'all' | string;
  tagline?: string;
  description?: string;
  price_label?: string;
  price_monthly?: number;
  is_default?: boolean;
  is_active?: boolean;
  seat_limit?: number | null;
  max_targets?: number | null;
  max_scans_per_month?: number | null;
  max_scans_per_day?: number | null;
  features?: string[];
  entitlements?: Array<{ feature_code: string; is_enabled: boolean }>;
  highlighted?: boolean;
}

function mapBackendPlanToPlanItem(p: BackendPlanItem): PlanItem {
  const priceInr = p.price_monthly ?? 0;
  // Convert INR to USD approximate (~85 INR = $1 USD) for secondary currency display
  const priceUsd = priceInr === 0 ? 0 : Math.round(priceInr / 85);

  const isIndividual =
    p.audience === 'individual' ||
    (!p.audience && (p.seat_limit === 1 || p.id.includes('individual') || p.id.includes('researcher')));

  const scansDaily =
    p.max_scans_per_day !== null && p.max_scans_per_day !== undefined
      ? `${p.max_scans_per_day} scans / day`
      : 'Unlimited';

  const scansMonthly =
    p.max_scans_per_month !== null && p.max_scans_per_month !== undefined
      ? `${p.max_scans_per_month.toLocaleString('en-IN')} scans / mo`
      : 'Unlimited';

  const targets =
    p.max_targets !== null && p.max_targets !== undefined
      ? `${p.max_targets} targets`
      : 'Unlimited';

  const seats =
    p.seat_limit !== null && p.seat_limit !== undefined
      ? p.seat_limit === 1
        ? '1 seat'
        : `Up to ${p.seat_limit} seats`
      : 'Unlimited';

  // Build bullet points
  let features = p.features && p.features.length > 0 ? p.features : [];
  if (features.length === 0) {
    features = [
      scansDaily === 'Unlimited' ? 'Unlimited daily scans' : `${scansDaily} (resets at 00:00 UTC)`,
      scansMonthly === 'Unlimited' ? 'Unlimited monthly scan capacity' : `${scansMonthly} capacity`,
      targets === 'Unlimited' ? 'Unlimited active target slots' : `${targets} capacity`,
      seats,
      'Core scanner fleet (Port Scanner, Vulnerability Scanner, Web Scanner, SSL/TLS)',
      'Live HTML reports & telemetry downloads',
    ];
  }

  return {
    id: p.id,
    name: p.name,
    tier: p.tier?.toUpperCase() || 'FREE',
    audience: isIndividual ? 'individual' : 'business',
    monthlyPriceInr: priceInr,
    monthlyPriceUsd: priceUsd,
    tagline: p.tagline || p.description || 'Enterprise security auditing platform',
    scansDaily,
    scansMonthly,
    targets,
    seats,
    highlighted: Boolean(p.highlighted || p.tier === 'PRO'),
    features,
  };
}

export function useBillingPlans() {
  const query = useQuery({
    queryKey: BILLING_PLANS_QUERY_KEY,
    queryFn: async () => {
      const res = await ptkClient.get('/api/v2/plans');
      return res.data;
    },
    staleTime: 60 * 1000,
  });

  const rawList: BackendPlanItem[] = Array.isArray(query.data)
    ? query.data
    : Array.isArray(query.data?.items)
    ? query.data.items
    : Array.isArray(query.data?.data?.items)
    ? query.data.data.items
    : Array.isArray(query.data?.data)
    ? query.data.data
    : [];

  if (rawList.length === 0) {
    return {
      plans: [...FALLBACK_INDIVIDUAL, ...FALLBACK_BUSINESS],
      individualPlans: FALLBACK_INDIVIDUAL,
      businessPlans: FALLBACK_BUSINESS,
      isLoading: query.isLoading,
      refetch: query.refetch,
    };
  }

  // Active plans only
  const activePlans = rawList.filter((p) => p.is_active !== false);

  const mappedPlans = activePlans.map(mapBackendPlanToPlanItem);

  const individualPlans = mappedPlans.filter(
    (p) => p.audience === 'individual' || p.seats === '1 seat'
  );
  const businessPlans = mappedPlans.filter(
    (p) => p.audience === 'business' || p.seats !== '1 seat'
  );

  return {
    plans: mappedPlans,
    individualPlans: individualPlans.length > 0 ? individualPlans : FALLBACK_INDIVIDUAL,
    businessPlans: businessPlans.length > 0 ? businessPlans : FALLBACK_BUSINESS,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}
