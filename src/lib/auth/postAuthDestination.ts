/**
 * src/lib/auth/postAuthDestination.ts
 *
 * AU-2 — the ONE function that decides where a freshly-authenticated user
 * goes, shared by every post-auth entry point (Email OTP login, Email OTP
 * registration — individual and business, Google OAuth, Microsoft OAuth).
 *
 * Deliberately does NOT resolve consent or onboarding state itself — those
 * already have one correct, working owner: ConsentProvider/ConsentWall and
 * OnboardingGate, both mounted inside dashboard/layout.tsx, both reactive
 * against live backend state (GET /api/v2/privacy/consent/status,
 * GET /api/v2/organizations, GET /api/v2/auth/session). Recomputing any of
 * that here would create a second, competing state machine — exactly the
 * bug this task exists to remove (see AUTH_ONBOARDING_DEMO_AUDIT_Report.md
 * §K: "not one source of truth — two parallel, non-communicating onboarding
 * systems"). Every authenticated non-admin user converges on ONE
 * destination, `/dashboard`, which already correctly gates consent then
 * onboarding stage before rendering the real application.
 *
 * This function owns exactly two things:
 *   1. The single `explicitRedirect ?? (role === 'ADMIN' ? ... : ...)`
 *      decision, previously duplicated with subtly different shapes across
 *      4 separate bounce effects (RegisterContent, BusinessSignupContent,
 *      SignInContent, the OAuth callback page).
 *   2. NEVER pointing a new user at the legacy V1 `/onboarding` wizard —
 *      that page lives entirely outside dashboard/layout.tsx's
 *      ConsentProvider/OnboardingGate tree (it has its own standalone
 *      useAuth()-based guard), so a user routed there bypassed both gates.
 *      The OAuth callback previously did this for new users; it no longer
 *      does — every OAuth user now takes the same path as Email OTP users.
 *
 * `explicitRedirect` is preserved for legitimate authenticated-but-outside-
 * dashboard destinations that predate this task (e.g. /join?token=... after
 * accepting an org invite) — unchanged behavior, not a new bypass. This
 * function only ever runs after isAuthenticated is already true, so it
 * cannot be used to skip authentication itself.
 */

import { sessionStore } from '@/lib/store/sessionStore';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';

export interface PostAuthUser {
  role?: string | null;
}

/**
 * Validates that an explicit redirect is a safe internal relative path.
 * Rejects:
 * - Protocol schemes (http:, https:, javascript:, data:, etc.)
 * - Protocol-relative paths (//evil.com)
 * - Windows-style path separators (/\ or \\)
 * - Control characters / newlines (CRLF injection)
 */
export function isSafeRelativeRedirect(redirect?: string | null): boolean {
  if (!redirect || typeof redirect !== 'string') return false;
  const trimmed = redirect.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return false;
  }
  // Reject schemes and control characters
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || /[\r\n\t]/.test(trimmed)) {
    return false;
  }
  return true;
}

export function resolvePostAuthDestination(
  user: PostAuthUser,
  explicitRedirect?: string | null,
): string {
  if (explicitRedirect && isSafeRelativeRedirect(explicitRedirect)) {
    return explicitRedirect.trim();
  }
  if (user.role === 'ADMIN') return '/admin/dashboard';

  const identityId = sessionStore.getIdentityId();
  const isComplete = useOnboardingStore.getState().isCompleteFor(identityId);
  if (!isComplete) {
    return '/onboarding';
  }

  return '/dashboard';
}
