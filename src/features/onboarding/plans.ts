/**
 * src/features/onboarding/plans.ts
 *
 * Dynamic plan data source for onboarding (BE/FE-V2-PLANS-1):
 * Fetches real platform plans from GET /api/v2/plans via TanStack Query.
 * Falls back gracefully to baseline defaults if network is offline.
 */

import { useQuery } from '@tanstack/react-query';
import { ptkClient } from '@/lib/api/client';
import type { OnboardingPlan } from './onboardingTypes';

export const ONBOARDING_PLANS_QUERY_KEY = ['onboarding', 'plans'] as const;

export const DUMMY_PLANS: OnboardingPlan[] = [
  {
    id: 'plan_testing_starter',
    name: 'Starter (Testing)',
    tagline: 'For testing limitations & admin flow',
    priceLabel: '$0 / month',
    description: 'Test plan configured with 2 members, 2 targets, and 10 scans per month.',
    features: [
      'Up to 2 team members',
      '2 active targets',
      '10 scans per month',
      'Standard vulnerability reports',
    ],
    highlighted: true,
  },
  {
    id: 'plan_free',
    name: 'Free',
    tagline: 'For individuals getting started',
    priceLabel: '$0 / month',
    description: 'Scan personal projects and explore Pentoolkit on your own.',
    features: [
      '1 workspace member',
      '1 active target',
      '5 scans per month',
      'Core findings + reports',
    ],
  },
  {
    id: 'plan_pro',
    name: 'Professional',
    tagline: 'For growing security teams',
    priceLabel: '$49 / month',
    description: 'Full attack-surface scanning with AI-assisted analysis.',
    features: [
      'Up to 10 team members',
      '50 active targets',
      '500 scans per month',
      'AI findings analysis + remediation',
      'PDF & CSV executive reports',
    ],
  },
];

export interface BackendPlanItem {
  id: string;
  name: string;
  tier: string;
  tagline?: string;
  description?: string;
  price_label: string;
  price_monthly: number;
  is_default: boolean;
  seat_limit?: number;
  max_targets?: number;
  max_scans_per_month?: number;
  features: string[];
  highlighted?: boolean;
}

export interface OnboardingPlansResult {
  plans: OnboardingPlan[];
  loading: boolean;
}

export function useOnboardingPlans(): OnboardingPlansResult {
  const { data, isLoading } = useQuery<{ success: boolean; data: { total: number; items: BackendPlanItem[] } }>({
    queryKey: ONBOARDING_PLANS_QUERY_KEY,
    queryFn: async () => {
      const res = await ptkClient.get('/api/v2/plans');
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const backendPlans = data?.data?.items;
  if (!backendPlans || backendPlans.length === 0) {
    return { plans: DUMMY_PLANS, loading: isLoading };
  }

  const plans: OnboardingPlan[] = backendPlans.map((p) => ({
    id: p.id,
    name: p.name,
    tagline: p.tagline || (p.tier === 'PRO' ? 'For growing security teams' : 'For testing limitations & admin flow'),
    priceLabel: p.price_label,
    description: p.description || '',
    features: p.features && p.features.length > 0 ? p.features : [
      p.seat_limit ? `Up to ${p.seat_limit} members` : 'Unlimited members',
      p.max_targets ? `${p.max_targets} active targets` : 'Unlimited targets',
      p.max_scans_per_month ? `${p.max_scans_per_month} scans per month` : 'Unlimited scans',
    ],
    highlighted: p.highlighted || p.tier === 'PRO' || p.id === 'plan_testing_starter',
  }));

  return { plans, loading: isLoading };
}
