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
    id: 'plan_individual_free',
    name: 'Community Free',
    tagline: 'Ideal for solo security researchers, bug bounty beginners, and student auditors',
    priceLabel: '₹0 / mo',
    priceMonthly: 0,
    audience: 'individual',
    tier: 'FREE',
    maxScansPerDay: 4,
    maxScansPerMonth: 20,
    maxTargets: 2,
    seatLimit: 1,
    description: 'Essential on-demand scanning with standard daily reset quotas and HTML reports.',
    features: [
      '4 scans per day',
      '20 scans per month',
      '2 active targets',
      '1 workspace member',
      'CSV Data Export',
    ],
  },
  {
    id: 'plan_pro_researcher',
    name: 'Pro Researcher',
    tagline: 'Built for active bug bounty hunters, independent pentesters, and AppSec engineers',
    priceLabel: '₹2,499 / mo',
    priceMonthly: 2499,
    audience: 'individual',
    tier: 'PRO',
    maxScansPerDay: 20,
    maxScansPerMonth: 500,
    maxTargets: 25,
    seatLimit: 1,
    description: 'Full scanner toolchain, AI-powered triage & remediation, scheduled recurring scans, and executive PDF reports.',
    features: [
      '20 scans per day',
      '500 scans per month',
      '25 active targets',
      '1 workspace member',
      'Multi-target bulk scanning',
      'Automated recurring scan schedules',
      'AI findings analysis & remediation',
      'Executive PDF & CSV report exports',
    ],
    highlighted: true,
  },
  {
    id: 'plan_individual_enterprise',
    name: 'Researcher VIP',
    tagline: 'For elite researchers, independent consultants, and continuous assessment operations',
    priceLabel: '₹9,999 / mo',
    priceMonthly: 9999,
    audience: 'individual',
    tier: 'ENTERPRISE',
    maxScansPerDay: null,
    maxScansPerMonth: null,
    maxTargets: null,
    seatLimit: 1,
    description: 'High-priority execution, unlimited targets and scans, custom tool flags, AI analysis, and executive deliverables.',
    features: [
      'Unlimited scans per day & month',
      'Unlimited active targets',
      '1 workspace member',
      'Priority execution worker queue',
      'Automated recurring scan schedules',
      'Executive PDF & CSV report exports',
      'REST API & Integration Access',
    ],
  },
];


export const BUSINESS_DUMMY_PLANS: OnboardingPlan[] = [
  {
    id: 'plan_business_starter',
    name: 'Team Starter',
    tagline: 'For startups and small engineering teams getting started with continuous perimeter security',
    priceLabel: '₹0 / mo',
    priceMonthly: 0,
    audience: 'business',
    tier: 'FREE',
    maxScansPerDay: 5,
    maxScansPerMonth: 50,
    maxTargets: 5,
    seatLimit: 3,
    description: 'Multi-seat collaborative workspace, shared target assets, and core vulnerability scanning.',
    features: [
      '5 scans per day',
      '50 scans per month',
      '5 active targets',
      'Up to 3 team members',
      'CSV Data Export',
    ],
  },
  {
    id: 'plan_business_pro',
    name: 'Business Pro',
    tagline: 'For fast-moving security teams requiring automated compliance, bulk discovery & scheduling',
    priceLabel: '₹7,999 / mo',
    priceMonthly: 7999,
    audience: 'business',
    tier: 'PRO',
    maxScansPerDay: 50,
    maxScansPerMonth: 1000,
    maxTargets: 50,
    seatLimit: 10,
    description: 'High-capacity multi-host scanning, recurring scheduled scan fleets, AI remediation, and executive PDF deliverables.',
    features: [
      '50 scans per day',
      '1,000 scans per month',
      '50 active targets',
      'Up to 10 team members',
      'Multi-target bulk scanning',
      'Automated recurring scan schedules',
      'AI findings analysis & remediation',
      'Executive PDF & CSV report exports',
    ],
    highlighted: true,
  },
  {
    id: 'plan_enterprise',
    name: 'Enterprise Dedicated',
    tagline: 'For enterprises demanding dedicated scanner fleets, custom runner integrations & high-volume quotas',
    priceLabel: '₹24,999 / mo',
    priceMonthly: 24999,
    audience: 'business',
    tier: 'ENTERPRISE',
    maxScansPerDay: null,
    maxScansPerMonth: null,
    maxTargets: null,
    seatLimit: null,
    description: 'Dedicated execution nodes, unlimited seats, custom API integrations, white-label reporting, and SLA.',
    features: [
      'Unlimited scans per day & month',
      'Unlimited active targets',
      'Unlimited team members',
      'Multi-target bulk scanning',
      'Automated recurring scan schedules',
      'AI findings analysis & remediation',
      'Executive PDF & CSV report exports',
      'REST API & Integration Access',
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
  const { data, isLoading } = useQuery<any>({
    queryKey: [...ONBOARDING_PLANS_QUERY_KEY, audience],
    queryFn: async () => {
      const res = await ptkClient.get('/api/v2/plans');
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const rawList: BackendPlanItem[] = Array.isArray(data)
    ? data
    : Array.isArray(data?.items)
      ? data.items
      : Array.isArray(data?.data?.items)
        ? data.data.items
        : Array.isArray(data?.data)
          ? data.data
          : [];

  const fallbackPlans = audience === 'individual' ? INDIVIDUAL_DUMMY_PLANS : BUSINESS_DUMMY_PLANS;

  if (!rawList || rawList.length === 0) {
    return { plans: fallbackPlans, loading: isLoading };
  }

  // Filter plans matching audience or generic ('all' or undefined matches both)
  const filtered = rawList.filter((p) => {
    if (!p.audience || p.audience === 'all') return true;
    return p.audience === audience;
  });

  const sourcePlans = filtered.length > 0 ? filtered : rawList;

  const plans: OnboardingPlan[] = sourcePlans.map((p) => ({
    id: p.id,
    name: p.name,
    tagline: p.tagline || (p.tier === 'PRO' ? (audience === 'individual' ? 'Built for bug bounty hunters & researchers' : 'For growing security teams') : (audience === 'individual' ? 'For solo developers getting started' : 'For teams getting started')),
    priceLabel: p.price_label || (p.price_monthly ? `$${p.price_monthly} / month` : (p.tier === 'ENTERPRISE' ? 'Custom' : '$0 / month')),
    priceMonthly: p.price_monthly ?? 0,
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
