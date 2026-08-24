/**
 * src/features/onboarding/onboardingTypes.ts
 *
 * FE-ONB-V2-1 (Part 2) — the plan model + the CENTRALIZED onboarding state
 * decision. No React here: pure, testable types and a single decision function
 * so the routing logic lives in one place instead of scattered redirects.
 *
 * State machine (per spec):
 *   AUTHENTICATED → NO ORGANIZATION   → personal experience (complete)
 *   HAS ORGANIZATION → context missing → org selector   (select-org)
 *   ORGANIZATION SELECTED → ws missing → workspace selector (select-workspace)
 *   WORKSPACE SELECTED (context confirmed) → plan step  (select-plan)
 *   PLAN SELECTED → application                          (complete)
 *
 * Personal users with zero organizations are NEVER routed into organization
 * creation — they resolve to 'complete' and go straight to the personal
 * application.
 */

// ─── Plan model (UI-only) ────────────────────────────────────────────────────
//
// This shape is the ONLY thing the plan UI depends on. Today it is fed by
// static DUMMY_PLANS (plans.ts); when a real GET /api/v2/plans (or equivalent)
// endpoint exists, swap the data source — the UI needs no redesign because it
// only reads these fields.

export interface OnboardingPlan {
  /** Stable plan id */
  id: string;
  name: string;
  tagline: string;
  priceLabel: string;
  description: string;
  features: string[];
  audience?: 'individual' | 'business';
  tier?: string;
  priceMonthly?: number;
  maxScansPerDay?: number | null;
  maxScansPerMonth?: number | null;
  maxTargets?: number | null;
  seatLimit?: number | null;
  /** Middle/featured tier — rendered with a highlight treatment. */
  highlighted?: boolean;
}

// ─── The centralized stage decision ──────────────────────────────────────────

export type OnboardingStage = 'complete' | 'select-org' | 'select-workspace' | 'organization-setup' | 'select-plan';

export interface OnboardingDecision {
  /** Does GET /api/v2/organizations return any accessible orgs? */
  hasOrgs: boolean;
  /** Resolved active org (from GET /auth/session — the source of truth). */
  activeOrgId: string | null;
  /** Resolved active workspace (from GET /auth/session — the source of truth). */
  activeWorkspaceId: string | null;
  /** Has the user already completed onboarding (plan chosen)? */
  onboardingComplete: boolean;
  /** Account type from the session (individual | business). Used to route business users post-consent. */
  accountType?: 'individual' | 'business' | null;
  /** Whether a business user needs organization setup (post-consent, pre-org). */
  needsOrgSetup?: boolean;
  /** Whether the user already has a plan assigned to their organization (source of truth from backend). */
  hasPlan?: boolean;
}

/**
 * Resolve which onboarding stage an authenticated user is at. Pure function —
 * the OnboardingGate feeds it data and renders the resulting stage.
 */
export function resolveOnboardingStage(d: OnboardingDecision): OnboardingStage {
  if (d.onboardingComplete) return 'complete';
  // Personal: no organization → the personal application. Never block, never
  // force organization creation, never show a plan requirement.
  if (!d.hasOrgs) {
    // Business user with no orgs: check if they need organization-setup (post-consent)
    // or if they're a personal user. We distinguish by account_type from the session.
    if (d.accountType === 'business' && d.needsOrgSetup) return 'organization-setup';
    return 'complete';
  }
  if (!d.activeOrgId) return 'select-org';
  if (!d.activeWorkspaceId) return 'select-workspace';
  // If the organization already has an active workspace and an assigned plan on the backend,
  // onboarding is already complete (no need to show plan selection again).
  if (d.hasPlan) return 'complete';
  // Organization + workspace context confirmed without plan → the (dummy) plan step.
  return 'select-plan';
}

// ─── Shared query keys ───────────────────────────────────────────────────────
// Shared with the Part 1 flow so the gate and OrgWorkspaceSetup hit ONE cache
// entry for GET /api/v2/organizations (and the gate's source-of-truth session
// read is named once).

export const ONBOARDING_ORGS_KEY = ['auth', 'v2', 'organizations'] as const;
export const ONBOARDING_SESSION_KEY = ['auth', 'v2', 'session'] as const;
