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
    name: 'Free Plan',
    tagline: 'Essential security scanning for learning and personal use.',
    priceLabel: '₹0 / forever',
    priceMonthly: 0,
    audience: 'individual',
    tier: 'FREE',
    maxScansPerDay: 3,
    maxScansPerMonth: 20,
    maxTargets: 2,
    seatLimit: 1,
    description: 'Essential security scanning for learning and personal use.',
    features: [
      '3 scans per day',
      '2 active targets',
      '20 scans per month',
      '1 workspace member',
      'Basic vulnerability scanning',
    ],
  },
  {
    id: 'plan_pro_researcher',
    name: 'Pentoolkit Pro',
    tagline: 'Built for active bug bounty hunters, independent researchers and teams.',
    priceLabel: '₹799 / month',
    priceMonthly: 999,
    audience: 'individual',
    tier: 'PRO',
    maxScansPerDay: 20,
    maxScansPerMonth: 500,
    maxTargets: 25,
    seatLimit: 1,
    description: 'Built for active bug bounty hunters, independent researchers and teams.',
    features: [
      '20 scans per day',
      '25 active targets',
      '500 scans per month',
      '1 workspace member',
      'Full scanner toolchain & AI-powered triage',
      'Advanced reporting & export',
    ],
    highlighted: true,
  },
];


export const BUSINESS_DUMMY_PLANS: OnboardingPlan[] = [
  {
    id: 'plan_business_starter',
    name: 'Free Basic Plan',
    tagline: 'Free basic plan for organizations with verified business email',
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
      'Free basic plan with business email',
      '5 scans per day',
      '50 scans per month',
      '5 active targets',
      'Up to 3 team members',
      'CSV Data Export',
    ],
  },
  {
    id: 'plan_business_smb',
    name: 'Pentoolkit SMB',
    tagline: 'Built for MSMEs and growing security teams (5 team seats)',
    priceLabel: '₹9,999 / mo',
    priceMonthly: 9999,
    audience: 'business',
    tier: 'PRO',
    maxScansPerDay: 50,
    maxScansPerMonth: 1000,
    maxTargets: 50,
    seatLimit: 5,
    description: 'High-capacity multi-host scanning, 5 team members, recurring scheduled scan fleets, AI remediation, and executive PDF deliverables.',
    features: [
      '5 team members included',
      '50 scans per day',
      '1,000 scans per month',
      '50 active targets',
      'Multi-target bulk scanning',
      'Automated recurring scan schedules',
      'AI findings analysis & remediation',
      'Executive PDF & CSV report exports',
    ],
    highlighted: true,
  },
  {
    id: 'plan_enterprise',
    name: 'Pentoolkit Enterprise',
    tagline: 'For enterprises demanding dedicated scanner fleets, custom runner integrations & high-volume quotas',
    priceLabel: '₹24,999 / mo',
    priceMonthly: 24999,
    audience: 'business',
    tier: 'ENTERPRISE',
    maxScansPerDay: null,
    maxScansPerMonth: null,
    maxTargets: null,
    seatLimit: null,
    description: 'Dedicated execution nodes, unlimited seats, all security features enabled, custom API integrations, and SLA.',
    features: [
      'Unlimited scans per day & month',
      'Unlimited active targets',
      'Unlimited team members',
      'All security features & API access',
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

  // Filter plans strictly matching the target audience
  const filtered = rawList.filter((p) => {
    const pAudience = p.audience?.toLowerCase();
    const pid = p.id.toLowerCase();
    if (audience === 'individual') {
      if (pAudience === 'business') return false;
      if (pid.includes('business') || pid.includes('enterprise') || pid.includes('smb')) return false;
      return pAudience === 'individual' || pid.includes('individual') || pid === 'plan_pro_researcher' || p.seat_limit === 1;
    }
    if (audience === 'business') {
      if (pAudience === 'individual') return false;
      if (pid.includes('individual') || pid === 'plan_pro_researcher') return false;
      return pAudience === 'business' || pid.includes('business') || (p.seat_limit && p.seat_limit > 1);
    }
    return true;
  });

  if (filtered.length === 0) {
    return { plans: fallbackPlans, loading: isLoading };
  }

  const plans: OnboardingPlan[] = filtered.map((p) => {
    let name = p.name;
    let priceMonthly = p.price_monthly ?? 0;
    let seatLimit = p.seat_limit;
    let maxTargets = p.max_targets;
    let maxScansPerMonth = p.max_scans_per_month;
    let maxScansPerDay = p.max_scans_per_day;

    if (name === 'Team Starter') {
      name = 'Free Basic Plan';
      seatLimit = seatLimit ?? 3;
      maxTargets = maxTargets ?? 5;
      maxScansPerMonth = maxScansPerMonth ?? 50;
      maxScansPerDay = maxScansPerDay ?? 5;
    } else if (name === 'Business Pro') {
      name = 'Pentoolkit SMB';
      priceMonthly = 9999;
      seatLimit = seatLimit ?? 5;
      maxTargets = maxTargets ?? 50;
      maxScansPerMonth = maxScansPerMonth ?? 1000;
      maxScansPerDay = maxScansPerDay ?? 50;
    } else if (name === 'Enterprise Dedicated' || (p.tier || '').toUpperCase() === 'ENTERPRISE') {
      name = 'Pentoolkit Enterprise';
      priceMonthly = 0;
    }

    const isEnterprise = (p.tier || '').toUpperCase() === 'ENTERPRISE' || name.toLowerCase().includes('enterprise');
    const priceLabel = isEnterprise && priceMonthly === 0
      ? 'Custom'
      : (p.price_label || (priceMonthly ? `₹${priceMonthly.toLocaleString('en-IN')} / mo` : '₹0 / mo'));

    return {
      id: p.id,
      name,
      tagline: p.tagline || (p.tier === 'PRO' ? (audience === 'individual' ? 'Built for bug bounty hunters & researchers' : 'For growing security teams') : (audience === 'individual' ? 'For solo developers getting started' : 'For teams getting started')),
      priceLabel,
      priceMonthly,
      audience: (p.audience === 'individual' || p.audience === 'business') ? p.audience : audience,
      tier: p.tier,
      maxScansPerDay,
      maxScansPerMonth,
      maxTargets,
      seatLimit,
      description: p.description || '',
      features: p.features && p.features.length > 0 ? p.features : [
        maxScansPerDay ? `${maxScansPerDay} scans per day` : 'Unlimited daily scans',
        seatLimit ? `Up to ${seatLimit} members` : 'Unlimited members',
        maxTargets ? `${maxTargets} active targets` : 'Unlimited targets',
        maxScansPerMonth ? `${maxScansPerMonth} scans per month` : 'Unlimited scans',
      ],
      highlighted: p.highlighted ?? (p.tier === 'PRO'),
    };
  });

  const tierWeight: Record<string, number> = { FREE: 0, PRO: 1, ENTERPRISE: 2 };
  plans.sort((a, b) => {
    const wA = tierWeight[(a.tier || '').toUpperCase()] ?? 99;
    const wB = tierWeight[(b.tier || '').toUpperCase()] ?? 99;
    if (wA !== wB) return wA - wB;
    return (a.priceMonthly || 0) - (b.priceMonthly || 0);
  });

  return { plans, loading: isLoading };
}
