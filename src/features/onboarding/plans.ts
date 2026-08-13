/**
 * src/features/onboarding/plans.ts
 *
 * FE-ONB-V2-1 (Part 2) — the plan data source. UI-ONLY, per spec:
 *
 *   - These are STATIC/DUMMY plans (FREE / PROFESSIONAL / ENTERPRISE). No
 *     billing API is called, nothing is persisted to a backend, no Entitlement
 *     records, no subscriptions, no charges.
 *   - The selected plan is stored only in frontend onboarding state
 *     (onboardingStore.ts, localStorage `ptk_onboarding`).
 *   - `useOnboardingPlans()` is the SWAP SEAM: when a real GET /api/v2/plans
 *     (or equivalent) exists, replace the implementation with a useQuery that
 *     returns the same `OnboardingPlan[]` shape — PlanStep depends only on the
 *     shape, so the UI does not need to change.
 */

import type { OnboardingPlan } from './onboardingTypes';

export const DUMMY_PLANS: OnboardingPlan[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'For individuals getting started',
    priceLabel: '$0 / month',
    description: 'Scan personal projects and explore Pentoolkit on your own.',
    features: [
      '1 active workspace',
      'Community-sourced scan templates',
      'Core findings + reports',
      'Standard email support',
    ],
  },
  {
    id: 'professional',
    name: 'Professional',
    tagline: 'For growing security teams',
    priceLabel: '$49 / month',
    description: 'Full attack-surface scanning with AI-assisted analysis.',
    features: [
      'Unlimited workspaces',
      'Every scanning tool enabled',
      'AI findings analysis + suggested fixes',
      'PDF / CSV / HTML report exports',
      'Priority email support',
    ],
    highlighted: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'For organizations at scale',
    priceLabel: 'Custom',
    description: 'Advanced controls, SSO, and dedicated support for large programs.',
    features: [
      'Everything in Professional',
      'SSO / SAML + centralized access',
      'Dedicated success manager',
      'Custom integrations + on-prem options',
    ],
  },
];

export interface OnboardingPlansResult {
  plans: OnboardingPlan[];
  loading: boolean;
}

/**
 * Swap point for the real plan catalog. Today it returns the static dummy
 * plans; later it becomes a `useQuery` against GET /api/v2/plans. Callers
 * (PlanStep via OnboardingGate) only consume `{ plans, loading }`.
 */
export function useOnboardingPlans(): OnboardingPlansResult {
  return { plans: DUMMY_PLANS, loading: false };
}
