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
 *
 * AU-2 — identity-scoped completion (fixes AUTH_ONBOARDING_DEMO_AUDIT_Report.md
 * §I/§Q4): this store previously tracked `onboardingComplete` as a single
 * flag per BROWSER, not per identity. If Account A finished onboarding on a
 * browser, logged out, and Account B (never onboarded) logged in on the same
 * browser, `OnboardingGate` would short-circuit on A's stale flag and send B
 * straight to the dashboard — skipping consent/org/workspace/plan entirely.
 *
 * Fix: `onboardingComplete` is now stamped with the identity it belongs to
 * (`identityId`, from sessionStore.getIdentityId() — the existing V2 session
 * identity, no new persistence system). Callers MUST read completion via
 * `isCompleteFor(identityId)` rather than the raw `onboardingComplete` flag
 * — it only returns true when the flag belongs to the SAME identity asking.
 * This is structural (correct for every caller automatically, including
 * login, which never called resetOnboarding()) rather than relying on every
 * entry point remembering to reset the flag (the actual root cause: only
 * registration remembered, login never did).
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { OnboardingPlan } from './onboardingTypes';

export interface OnboardingState {
  /** The user's temporary plan choice (dummy — not a live subscription). */
  plan: OnboardingPlan | null;
  planSelected: boolean;
  /** Chosen account type ('individual' | 'business') during onboarding. */
  accountType: 'individual' | 'business' | null;
  /** Set once the user has passed onboarding (plan chosen / personal path).
   *  Only meaningful together with `identityId` — see isCompleteFor(). */
  onboardingComplete: boolean;
  /** The identity this plan/completion state belongs to. Null means "not yet
   *  stamped" (fresh install, or a V1-only session with no V2 identity). */
  identityId: string | null;
  setAccountType: (accountType: 'individual' | 'business' | null) => void;
  selectPlan: (plan: OnboardingPlan, identityId: string | null) => void;
  completeOnboarding: (identityId: string | null) => void;
  resetOnboarding: () => void;
  /** True only when onboardingComplete is set AND it was stamped for THIS
   *  identity. Always use this instead of reading onboardingComplete
   *  directly — a raw read can't tell a genuinely-completed identity apart
   *  from a stale flag left over by a different identity on the same
   *  browser. */
  isCompleteFor: (identityId: string | null) => boolean;
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set, get) => ({
      plan: null,
      planSelected: false,
      accountType: null,
      onboardingComplete: false,
      identityId: null,
      setAccountType: (accountType) => set({ accountType }),
      selectPlan: (plan, identityId) => set({ plan, planSelected: true, identityId }),
      completeOnboarding: (identityId) => set({ onboardingComplete: true, identityId }),
      resetOnboarding: () =>
        set({ plan: null, planSelected: false, accountType: null, onboardingComplete: false, identityId: null }),
      isCompleteFor: (identityId) => {
        const state = get();
        return state.onboardingComplete && identityId !== null && state.identityId === identityId;
      },
    }),
    {
      name: 'ptk_onboarding',
    },
  ),
);

export default useOnboardingStore;
