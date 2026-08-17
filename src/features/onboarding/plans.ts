/**
 * src/features/onboarding/plans.ts
 *
 * Dynamic plan data source for onboarding (BE/FE-V2-PLANS-1):
 * Synchronized with the platform /pricing catalog for both Individual & Business tracks.
 * Fetches real platform plans from GET /api/v2/plans via TanStack Query.
 * Falls back gracefully to canonical tier defaults matching /pricing if offline.
 */

import { useQuery } from '@tanstack/react-query';
import { ptkClient } from '@/lib/api/client';
import type { OnboardingPlan } from './onboardingTypes';

export const ONBOARDING_PLANS_QUERY_KEY = ['onboarding', 'plans'] as const;

export const INDIVIDUAL_DUMMY_PLANS: OnboardingPlan[] = [
  {
    id: 'plan_free_personal',
    name: 'Community Free',
    tagline: 'Ideal for solo developers, students, and essential security auditing',
    priceLabel: '$0 / month',
    priceMonthly: 0,
    audience: 'individual',
    tier: 'FREE',
    maxScansPerDay: 4,
    maxScansPerMonth: 20,
    maxTargets: 2,
    seatLimit: 1,
    description: 'Core security scanning with fair daily reset quotas',
    features: [
      '4 scans per day (resets daily at 00:00 UTC)',
      '20 scans per month',
      '2 active targets',
      '1 individual seat',
      'Core scanner tools (Nmap, Nuclei, SSLScan, Nikto, Trivy)',
      'Live HTML report viewer & download',
    ],
  },
  {
    id: 'plan_pro_researcher',
    name: 'Pro Researcher',
    tagline: 'Built for bug bounty hunters, pentesters, and active security engineers',
    priceLabel: '$29 / month',
    priceMonthly: 29,
    audience: 'individual',
    tier: 'PRO',
    maxScansPerDay: 20,
    maxScansPerMonth: 500,
    maxTargets: 25,
    seatLimit: 1,
    description: 'Full scanner toolsuite with AI remediation & export formats',
    features: [
      '20 scans per day (resets daily at 00:00 UTC)',
      '500 scans per month',
      '25 active targets',
      '1 individual seat',
      'Full toolsuite (12+ scanners & custom configs)',
      'AI vulnerability analysis & remediation insights',
      'Automated recurring scan schedules',
      'Executive PDF & CSV report exports',
    ],
    highlighted: true,
  },
  {
    id: 'plan_enterprise',
    name: 'Enterprise',
    tagline: 'For researchers and consultants requiring dedicated runner appliances',
    priceLabel: 'Custom',
    priceMonthly: 0,
    audience: 'individual',
    tier: 'ENTERPRISE',
    maxScansPerDay: null,
    maxScansPerMonth: null,
    maxTargets: null,
    seatLimit: null,
    description: 'Dedicated infrastructure with tailored SLAs and integrations',
    features: [
      'Unlimited daily & monthly scans',
      'Unlimited active targets',
      'Dedicated private scanner runner instances',
      'White-label PDF executive reports',
      'Custom tool integrations & webhooks',
      '24/7 dedicated security architect SLA',
    ],
  },
];

export const BUSINESS_DUMMY_PLANS: OnboardingPlan[] = [
  {
    id: 'plan_business_free',
    name: 'Team Starter (Free)',
    tagline: 'For engineering teams getting started with continuous perimeter security',
    priceLabel: '$0 / month',
    priceMonthly: 0,
    audience: 'business',
    tier: 'FREE',
    maxScansPerDay: 20,
    maxScansPerMonth: 50,
    maxTargets: 5,
    seatLimit: 3,
    description: 'Multi-seat team workspace with essential scanning capabilities',
    features: [
      '20 scans per day (resets daily at 00:00 UTC)',
      '50 scans per month',
      '5 active targets',
      'Up to 3 team members',
      'Shared organization workspace',
      'Core scanner tools & HTML reports',
      'Standard email support',
    ],
  },
  {
    id: 'plan_business_pro',
    name: 'Business Pro',
    tagline: 'For fast-moving security teams requiring automated compliance & bulk scanning',
    priceLabel: '$99 / month',
    priceMonthly: 99,
    audience: 'business',
    tier: 'PRO',
    maxScansPerDay: 50,
    maxScansPerMonth: 1000,
    maxTargets: 50,
    seatLimit: 10,
    description: 'High-capacity scanning, bulk discovery & scheduling',
    features: [
      '50 scans per day',
      '1,000 scans per month',
      '50 active targets',
      'Up to 10 team seats',
      'Bulk multi-target asset discovery',
      'Automated recurring schedule pipelines',
      'Executive PDF & CSV compliance reports',
      'Role-based access control (RBAC)',
    ],
    highlighted: true,
  },
  {
    id: 'plan_enterprise',
    name: 'Enterprise',
    tagline: 'For enterprises demanding custom runners, compliance, and dedicated support',
    priceLabel: 'Custom',
    priceMonthly: 0,
    audience: 'business',
    tier: 'ENTERPRISE',
    maxScansPerDay: null,
    maxScansPerMonth: null,
    maxTargets: null,
    seatLimit: null,
    description: 'Dedicated infrastructure with tailored SLAs and integrations',
    features: [
      'Unlimited daily & monthly scans',
      'Unlimited targets & team members',
      'Dedicated private scanner runner instances',
      'White-label PDF executive reports',
      'SAML 2.0 / Okta SSO & SCIM directory sync',
      'Custom tool integrations & webhooks',
      '24/7 dedicated security architect SLA',
    ],
  },
];

export const DUMMY_PLANS = BUSINESS_DUMMY_PLANS;

export interface BackendPlanItem {
  id: string;
  name: string;
  tier: string;
  audience?: 'individual' | 'business' | 'all' | string;
  tagline?: string;
  description?: string;
  price_label: string;
  price_monthly: number;
  is_default: boolean;
  seat_limit?: number | null;
  max_targets?: number | null;
  max_scans_per_month?: number | null;
  max_scans_per_day?: number | null;
  features: string[];
  highlighted?: boolean;
}

export interface OnboardingPlansResult {
  plans: OnboardingPlan[];
  loading: boolean;
}

export function useOnboardingPlans(audience: 'individual' | 'business' = 'business'): OnboardingPlansResult {
  const { data, isLoading } = useQuery<{ success: boolean; data: { total: number; items: BackendPlanItem[] } }>({
    queryKey: [...ONBOARDING_PLANS_QUERY_KEY, audience],
    queryFn: async () => {
      const res = await ptkClient.get('/api/v2/plans');
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const backendPlans = data?.data?.items;
  const fallbackPlans = audience === 'individual' ? INDIVIDUAL_DUMMY_PLANS : BUSINESS_DUMMY_PLANS;

  if (!backendPlans || backendPlans.length === 0) {
    return { plans: fallbackPlans, loading: isLoading };
  }

  // Filter plans matching audience or generic
  const filtered = backendPlans.filter((p) => {
    if (!p.audience || p.audience === 'all') return true;
    return p.audience === audience;
  });

  const sourcePlans = filtered.length > 0 ? filtered : backendPlans;

  const plans: OnboardingPlan[] = sourcePlans.map((p) => ({
    id: p.id,
    name: p.name,
    tagline: p.tagline || (p.tier === 'PRO' ? (audience === 'individual' ? 'Built for bug bounty hunters & researchers' : 'For growing security teams') : (audience === 'individual' ? 'For solo developers getting started' : 'For teams getting started')),
    priceLabel: p.price_label,
    priceMonthly: p.price_monthly,
    audience: (p.audience === 'individual' || p.audience === 'business') ? p.audience : audience,
    tier: p.tier,
    maxScansPerDay: p.max_scans_per_day,
    maxScansPerMonth: p.max_scans_per_month,
    maxTargets: p.max_targets,
    seatLimit: p.seat_limit,
    description: p.description || '',
    features: p.features && p.features.length > 0 ? p.features : [
      p.max_scans_per_day ? `${p.max_scans_per_day} scans per day` : 'Unlimited daily scans',
      p.seat_limit ? `Up to ${p.seat_limit} members` : 'Unlimited members',
      p.max_targets ? `${p.max_targets} active targets` : 'Unlimited targets',
      p.max_scans_per_month ? `${p.max_scans_per_month} scans per month` : 'Unlimited scans',
    ],
    highlighted: p.highlighted ?? (p.tier === 'PRO'),
  }));

  return { plans, loading: isLoading };
}
