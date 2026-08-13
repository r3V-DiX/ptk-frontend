/**
 * src/features/onboarding/onboardingStore.ts
 *
 * FE-ONB-V2-1 (Part 2) — frontend-only onboarding state.
 *
 * Stores ONLY the temporary plan selection + a completion flag, persisted to
 * localStorage (`ptk_onboarding`). Per spec this is UI-only: nothing here is
 * sent to a billing backend, creates Entitlement records, or touches
 * subscriptions. `onboardingComplete` lets the OnboardingGate short-circuit
 * for users who already finished onboarding, so they never re-see the steps.
 *
 * The plan itself is a DUMB value — later a real billing integration will be
 * driven from this stored choice, but nothing in this sprint charges or
 * persists it server-side.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { OnboardingPlan } from './onboardingTypes';

export interface OnboardingState {
  /** The user's temporary plan choice (dummy — not a live subscription). */
  plan: OnboardingPlan | null;
  planSelected: boolean;
  /** Set once the user has passed onboarding (plan chosen / personal path). */
  onboardingComplete: boolean;
  selectPlan: (plan: OnboardingPlan) => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      plan: null,
      planSelected: false,
      onboardingComplete: false,
      selectPlan: (plan) => set({ plan, planSelected: true }),
      completeOnboarding: () => set({ onboardingComplete: true }),
      resetOnboarding: () =>
        set({ plan: null, planSelected: false, onboardingComplete: false }),
    }),
    {
      name: 'ptk_onboarding',
    },
  ),
);

export default useOnboardingStore;
