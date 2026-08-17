'use client';

/**
 * src/features/onboarding/OnboardingGate.tsx
 *
 * FE-ONB-V2-1 (Part 2) — the CENTRALIZED onboarding decision point.
 *
 * Mounted once, inside ProtectedRoute, around the whole dashboard provider
 * chain (dashboard/layout.tsx). It resolves every authenticated user to one
 * OnboardingStage via the pure `resolveOnboardingStage` decision and renders
 * exactly that — org/workspace setup (Part 1, reused unchanged), business
 * organization creation (Part 2), the dummy plan step, or the application
 * itself. No scattered redirects.
 *
 *   AUTHENTICATED → NO ORGANIZATION, personal   → personal application (never
 *                                                  blocked, never forced to
 *                                                  create an org)
 *   AUTHENTICATED → NO ORGANIZATION, business,
 *     consent already given                     → OrganizationSetupStep
 *                                                  (create org, Part 2)
 *   HAS ORGANIZATION → context missing           → OrgWorkspaceSetup (org selector)
 *   ORGANIZATION SELECTED → ws missing            → OrgWorkspaceSetup (workspace step)
 *   WORKSPACE SELECTED (context confirmed)        → PlanStep (dummy, UI-only)
 *   PLAN SELECTED                                 → application
 *
 * Personal users (GET /api/v2/organizations → []) resolve to 'complete' and
 * go straight to the personal application. Business users who already have
 * org/workspace state (from a pre-Part-2 registration, or once they finish
 * OrganizationSetupStep) consume it (GET /auth/session is the source of
 * truth) rather than recreating it — they land directly on the plan step.
 * V1-cookie-only users (no V2 session) pass straight through untouched.
 *
 * Consent gate (business flow: OTP → consent → organization → workspace →
 * plan; personal flow: OTP → consent → application): `ConsentProvider`/
 * `ConsentWall` now wrap THIS component (see dashboard/layout.tsx) rather
 * than living inside `children` — a full-screen, non-dismissable overlay
 * (Escape blocked, no close button) that VISUALLY blocks every stage below,
 * not just the completed application. So consent can't be skipped by
 * landing on any onboarding route directly. `needsOrgSetup` also requires
 * `!consentRequired` — organization creation only becomes reachable once
 * consent is already recorded.
 *
 * FE-ONB-V2-3 — the visual overlay alone was NOT enough: `stage` used to
 * resolve straight to `'complete'` (→ render `children`, i.e. mount
 * NotificationProvider/AppShell/the dashboard page) the moment the onboarding
 * reads landed, regardless of `consentRequired` — so a fresh registration
 * (personal OR business-with-no-org-yet) mounted the real application AND
 * fired its V1 reads (`/api/v1/dashboard`, `/targets`, `/notifications`, …)
 * in the background, underneath the wall, before consent was ever recorded.
 * `stage` now downgrades a resolved `'complete'` to the local `'consent-
 * pending'` while `consentRequired` is true — every EARLIER onboarding stage
 * (org setup / workspace / plan) is unaffected (those are onboarding UI with
 * no V1 application calls, safe to show under the wall); only the terminal
 * mount-the-real-app transition is gated. This is still ONE state machine:
 * `resolveOnboardingStage`/`OnboardingStage` (onboardingTypes.ts) are
 * unchanged — `'consent-pending'` is a render-only label local to this gate,
 * not a new stage in the shared decision function.
 *
 * The stage is DERIVED each render from the source-of-truth session + org list
 * (no resolve effect); user actions only advance it forward. When the Part 1
 * flow (or the Part 2 organization-setup flow) finishes, its verified session
 * is published into the query cache so the derived stage advances without
 * flashing back to an earlier step. Fail-open: if the onboarding reads error
 * out, the gate renders the application rather than blocking it. Completed
 * users (`isCompleteFor(currentIdentityId)` true — see onboardingStore.ts's
 * AU-2 identity-scoping docstring) short-circuit with no queries and no
 * flash — unaffected by the consent-pending check below, so a user who has
 * genuinely finished onboarding in the past keeps reaching the app
 * immediately, even if this exact page load hasn't re-checked consent (the
 * ConsentWall sibling still re-checks and re-blocks independently). A stale
 * completion flag left behind by a DIFFERENT identity on the same browser is
 * never trusted — isCompleteFor() only returns true when the flag was
 * stamped for the identity asking.
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';

import { OrgWorkspaceSetup } from '@/components/onboarding/OrgWorkspaceSetup';
import { OrganizationSetupStep } from '@/components/onboarding/OrganizationSetupStep';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { ptkClient } from '@/lib/api/client';
import { sessionStore } from '@/lib/store/sessionStore';
import { orgStore } from '@/lib/store/orgStore';
import { PlanStep } from './PlanStep';
import { useOnboardingPlans } from './plans';
import { useOnboardingStore } from './onboardingStore';
import { useConsent } from '@/contexts/consent-context';
import {
  ONBOARDING_ORGS_KEY,
  ONBOARDING_SESSION_KEY,
  resolveOnboardingStage,
} from './onboardingTypes';

import type { OnboardingPlan, OnboardingStage } from './onboardingTypes';
import type { V2OrganizationListResponse, V2SessionResponse } from '@/features/auth/types/v2';

export interface OnboardingGateProps {
  /** The authenticated application (providers + AppShell + page). */
  children: React.ReactNode;
}

// 'consent-pending' is a render-only label local to this gate (FE-ONB-V2-3) —
// see the file doc comment. It is NOT part of the shared OnboardingStage
// decision in onboardingTypes.ts.
type GateStage = OnboardingStage | 'resolving' | 'consent-pending';

export function OnboardingGate({ children }: OnboardingGateProps) {
  const { selectPlan, completeOnboarding, isCompleteFor } = useOnboardingStore();
  const { plans, loading: plansLoading } = useOnboardingPlans();
  const { consentRequired } = useConsent();
  const queryClient = useQueryClient();

  // A V2 session exists → the bearer-backed identity the V2 onboarding reads
  // are scoped to. V1-cookie-only users (no identity_id/session_id) pass
  // through; they are not part of the V2 onboarding.
  const hasV2Session = sessionStore.hasSession();
  const currentIdentityId = sessionStore.getIdentityId();
  // AU-2: identity-scoped read — see onboardingStore.ts's docstring. A stale
  // `true` left over by a different identity on this browser is never
  // trusted; only a flag stamped for THIS identity short-circuits.
  const isOnboardingComplete = isCompleteFor(currentIdentityId);
  const needsResolve = !isOnboardingComplete && hasV2Session;

  // The two onboarding reads. Shared keys dedupe with the Part 1 flow
  // (OrgWorkspaceSetup queries the SAME orgs key), so the gate's fetch is
  // reused instead of duplicated. Both stay disabled once onboarding is done.
  const orgsQuery = useQuery<V2OrganizationListResponse, Error>({
    queryKey: ONBOARDING_ORGS_KEY,
    queryFn: () => authServiceV2.listV2Organizations(),
    enabled: needsResolve,
    retry: 1,
  });
  const sessionQuery = useQuery<V2SessionResponse, Error>({
    queryKey: ONBOARDING_SESSION_KEY,
    queryFn: () => authServiceV2.getV2Session(),
    enabled: needsResolve,
    retry: 1,
  });

  // ── Stage is DERIVED each render from the source of truth (no resolve
  //    effect). User actions below only advance it forward.
  const stage = useMemo<GateStage>(() => {
    if (isOnboardingComplete || !hasV2Session) return 'complete';
    if (orgsQuery.isLoading || sessionQuery.isLoading) return 'resolving';
    // Fail-open: a transient onboarding read failure must never block the app.
    if (orgsQuery.isError || sessionQuery.isError) return 'complete';
    if (sessionQuery.data && !sessionQuery.data.authenticated) return 'complete';

    const hasOrgs = (orgsQuery.data?.items.length ?? 0) > 0;
    const activeOrgId = sessionQuery.data?.organization?.id ?? null;
    const activeWorkspaceId = sessionQuery.data?.workspace?.id ?? null;
    // FE-ONB-V2-6: `identity.account_type` on the wire is the STORAGE-level
    // value (app/models/identity.py `AccountType` — "PERSONAL" | "BUSINESS" |
    // "MACHINE", uppercase, and "PERSONAL" not "individual") — a different
    // vocabulary than the REQUEST-side `RegisterBeginRequest.account_type`
    // Literal["individual","business"] this file's old `as 'individual' |
    // 'business'` cast assumed. That cast was never type-checked against the
    // real response shape (`V2Identity.account_type` is untyped `string`), so
    // `accountType === 'business'` silently never matched a real business
    // user — every business account fell through resolveOnboardingStage's
    // `!hasOrgs` branch straight to 'complete', regardless of org state or
    // consent. Confirmed via a live register/complete + GET /auth/session
    // round trip against the real backend: `identity.account_type` for a
    // fresh business identity is literally the string "BUSINESS". Normalize
    // here (case-insensitive) rather than changing the backend response —
    // it isn't missing anything, this file was reading it wrong.
    const rawAccountType = sessionQuery.data?.identity?.account_type ?? null;
    const accountType: 'individual' | 'business' | null =
      rawAccountType == null ? null
      : rawAccountType.toUpperCase() === 'BUSINESS' ? 'business'
      : 'individual';
    // Organization setup only becomes reachable AFTER consent is recorded
    // (OTP → consent → organization). While consent is still required the
    // ConsentWall overlay blocks everything anyway; this keeps the derived
    // stage itself honest too.
    const needsOrgSetup = !hasOrgs && accountType === 'business' && !consentRequired;

    const resolved = resolveOnboardingStage({
      hasOrgs,
      activeOrgId,
      activeWorkspaceId,
      onboardingComplete: false,
      accountType,
      needsOrgSetup,
    });

    // FE-ONB-V2-3: the terminal 'complete' transition (→ mount the real
    // application, AppShell + dashboard + notifications + V1 reads) must
    // wait for consent — for personal AND business alike. Every earlier
    // stage this function can return is onboarding UI with no application
    // calls, so only 'complete' is intercepted here.
    if (resolved === 'complete' && consentRequired) return 'consent-pending';
    return resolved;
  }, [
    isOnboardingComplete,
    hasV2Session,
    consentRequired,
    orgsQuery.data,
    orgsQuery.isLoading,
    orgsQuery.isError,
    sessionQuery.data,
    sessionQuery.isLoading,
    sessionQuery.isError,
  ]);

  // Personal users (orgs query → []) resolve to 'complete'; persist that once
  // so every later navigation short-circuits without re-running the reads.
  // This writes the frontend store, not React state, and only on the resolved
  // personal-complete outcome (never on a fail-open/expired-session pass).
  // `stage` only reaches the literal 'complete' string once consent is no
  // longer required (FE-ONB-V2-3 — see the `consent-pending` downgrade
  // above), so this effect naturally never fires — and never persists a
  // premature "done" — while consent is still outstanding.
  const personalDoneRef = useRef(false);
  useEffect(() => {
    const isPersonalComplete =
      !isOnboardingComplete &&
      stage === 'complete' &&
      !orgsQuery.isLoading &&
      !sessionQuery.isLoading &&
      !orgsQuery.isError &&
      !sessionQuery.isError &&
      sessionQuery.data?.authenticated !== false;
    if (isPersonalComplete && !personalDoneRef.current) {
      personalDoneRef.current = true;
      completeOnboarding(currentIdentityId);
    }
  }, [
    isOnboardingComplete,
    stage,
    orgsQuery.isLoading,
    orgsQuery.isError,
    sessionQuery.isLoading,
    sessionQuery.isError,
    sessionQuery.data,
    completeOnboarding,
    currentIdentityId,
  ]);

  // Org/workspace setup finished → the context is confirmed by GET /auth/session
  // (inside OrgWorkspaceSetup). Publish that verified session into the query
  // cache so the derived stage advances to the dummy plan step immediately,
  // without a flash back to the org step. A personal continue-without-org goes
  // straight to the application.
  const handleOrgWorkspaceComplete = useCallback(
    (session: V2SessionResponse) => {
      if (!session.organization) {
        completeOnboarding(currentIdentityId);
        return;
      }
      queryClient.setQueryData<V2SessionResponse>(ONBOARDING_SESSION_KEY, session);
    },
    [completeOnboarding, queryClient, currentIdentityId],
  );

  // Plan chosen → persist plan to active organization + mark onboarding
  // complete; the derived stage then renders the application.
  const handlePlanSelect = useCallback(
    async (plan: OnboardingPlan) => {
      selectPlan(plan, currentIdentityId);
      try {
        let targetOrgId =
          sessionStore.getActiveOrgId() ||
          orgStore.getOrgId() ||
          sessionQuery.data?.organization?.id ||
          (sessionQuery.data as any)?.data?.organization?.id;

        if (!targetOrgId) {
          const orgList = orgsQuery.data?.items || (orgsQuery.data as any)?.data?.items || [];
          if (orgList.length > 0) {
            targetOrgId = orgList[0]?.organization?.id || (orgList[0] as any)?.id;
          }
        }

        if (!targetOrgId) {
          const orgsRes = await ptkClient.get('/api/v2/organizations');
          const items = orgsRes.data?.data?.items || orgsRes.data?.items || [];
          if (items.length > 0) {
            targetOrgId = items[0]?.organization?.id || items[0]?.id;
          }
        }

        if (targetOrgId) {
          await ptkClient.post(`/api/v2/organizations/${targetOrgId}/plan`, { plan_id: plan.id });
          sessionStore.applyContext({ active_org_id: targetOrgId });
          orgStore.setOrgId(targetOrgId);
          void queryClient.invalidateQueries({ queryKey: ONBOARDING_SESSION_KEY });
          void queryClient.invalidateQueries({ queryKey: ONBOARDING_ORGS_KEY });
        }
      } catch (err) {
        console.warn('[OnboardingGate] Could not persist plan to organization:', err);
      }
      completeOnboarding(currentIdentityId);
    },
    [selectPlan, completeOnboarding, currentIdentityId, sessionQuery.data, orgsQuery.data, queryClient],
  );

  // Organization setup finished → OrganizationSetupStep already verified the
  // new org/workspace via GET /auth/session itself (ConfirmationStep) before
  // calling this, so the session it hands back is already confirmed — publish
  // it the same way the Part 1 flow does. The accessible-orgs list was fetched
  // BEFORE this org existed, so it must be invalidated too, or `hasOrgs` stays
  // stale-false and the derived stage would loop back to 'organization-setup'.
  const handleOrganizationSetupComplete = useCallback(
    (session: V2SessionResponse) => {
      queryClient.setQueryData<V2SessionResponse>(ONBOARDING_SESSION_KEY, session);
      void queryClient.invalidateQueries({ queryKey: ONBOARDING_ORGS_KEY });
    },
    [queryClient],
  );

  // ── Render per stage ───────────────────────────────────────────────────────
  // Completed users (and stage already 'complete') pass straight through —
  // zero queries, zero flash. V1-only users also pass through immediately.
  if (stage === 'complete' || isOnboardingComplete) return <>{children}</>;

  if (stage === 'resolving' || stage === 'consent-pending') {
    return <OnboardingLoading />;
  }

  // If onboarding is incomplete and needs user input, redirect cleanly to /onboarding
  if (typeof window !== 'undefined') {
    window.location.replace('/onboarding');
  }

  return <OnboardingLoading />;
}

// ── Resolving state ──────────────────────────────────────────────────────────
// Shown only to authenticated users who still need onboarding and whose stage
// is being read — a quiet centered spinner in the auth visual language.

function OnboardingLoading() {
  return (
    <main className="auth-layout flex min-h-screen w-full items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <Loader2 size={24} className="animate-spin text-muted-foreground" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">Setting up your workspace…</p>
      </div>
    </main>
  );
}

export default OnboardingGate;
