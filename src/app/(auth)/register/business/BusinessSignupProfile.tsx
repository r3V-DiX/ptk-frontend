'use client';
// src/app/(auth)/register/business/BusinessSignupProfile.tsx
// FI-A5.1B Part2 — Business profile completion step.
// FE-ONB-V2-2 Part 2 — org_name/workspace_name removed from this screen.
//
// Replaces the Part1 profile seam. Collects ONLY first name + last name —
// identity fields, not organization fields. Organization creation moved to
// the post-consent OrganizationSetupStep (src/components/onboarding/), since
// this screen runs before a session (and thus before consent) exists at all.
// The backend's RegisterVerifyRequest still accepts org_name/workspace_name
// (optional, for API back-compat) but this screen never sends them — a
// business register/complete here always produces an identity-only session
// (organization: null, workspace: null) when the join decision would
// otherwise be CREATE_NEW_ORGANIZATION; an AUTO_JOIN match to an existing
// verified-domain org still happens here regardless (unaffected by this).
//
// Completion (Task 8): calls the existing authServiceV2.registerComplete() with
// the real Auth V2 business contract — { account_type: "business", email, code,
// verification_id, first_name, last_name } — through the existing service
// (never the backend directly).
//
// Idempotency (Task 10): one Idempotency-Key per completion attempt, minted once
// and reused across retries of that attempt — the smallest local mechanism, no
// persistent idempotency system.
//
// Session (Task 11): applySession() maps access_token -> bearer_token,
// organization_id -> active_org_id, workspace_id -> active_workspace_id (both
// null for the now-identity-only business path). No new token storage;
// session_id is an opaque DB id, never used as a credential.
//
// Join decisions (Task 12): the backend determines the path — the frontend never
// asks which org to join or accepts an org id. A success response (identity-only,
// or AUTO_JOIN member for a verified-domain match) just lands a session; a 409
// ACCOUNT_ALREADY_EXISTS offers Sign in; a deferred outcome (REQUEST_ACCESS /
// INVITE_REQUIRED / SSO_REQUIRED / BLOCKED -> 400 JOIN_DECISION_ERROR) shows a
// professional safe state — no fake success, no frontend org/membership.
//
// Terminal screens live in BusinessSignupScreens.tsx (350-line split).

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { getErrorCode, getErrorMessage } from '@/features/auth/utils/auth-errors';
import { createIdempotencyKey } from '@/features/auth/utils/idempotency';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { sessionStore } from '@/lib/store/sessionStore';
import { V2ErrorCodes } from '@/types/api/base-response.types';

import {
  AuthenticationShell,
  AuthContent,
  AuthPanel,
  AuthSection,
  AuthActions,
} from '@/features/auth/layouts';
import { AuthInput } from '@/features/auth/components/forms';
import { Button, LoadingButton } from '@/features/auth/components/buttons';
import { FormAlert } from '@/features/auth/components/feedback';

import { AccountExistsScreen, JoinDeferredScreen } from './BusinessSignupScreens';
import { SignupSteps } from './SignupSteps';
import { TERMS_FOOTER } from '../RegisterShared';

export interface BusinessSignupProfileProps {
  /** The email the OTP challenge was issued for (matches sessionStore.getPending()). */
  email: string;
  /** Masked email from register/begin — shown for confirmation. */
  maskedEmail: string;
  /** The 6-digit code entered on the OTP step — verified by register/complete. */
  code: string;
  /** Back to the OTP step (re-enter / resend a code). */
  onBack: () => void;
  /** Back to the email entry (try a different email). */
  onRestart: () => void;
  /** After applySession — resolves the user into auth context (parent redirects). */
  onCompleted: () => Promise<void>;
}

const MAX_NAME_LENGTH = 100;

type ProfileFieldErrors = {
  firstName?: string;
  lastName?: string;
};

function requiredText(value: string, label: string, max: number): string | null {
  if (!value.trim()) return `Enter your ${label}.`;
  if (value.trim().length > max) return `Keep your ${label} under ${max} characters.`;
  return null;
}

export function BusinessSignupProfile({
  email,
  maskedEmail,
  code,
  onBack,
  onRestart,
  onCompleted,
}: BusinessSignupProfileProps) {
  const router = useRouter();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Terminal outcomes: a 400 JOIN_DECISION_ERROR (deferred) or a 409
  // ACCOUNT_ALREADY_EXISTS ends this attempt with a safe state, never a fake
  // success or a client-side org/membership.
  const [outcome, setOutcome] = useState<'form' | 'deferred' | 'accountExists'>('form');
  // One Idempotency-Key per completion attempt — minted once on mount, reused
  // for every retry of the same attempt so a dropped response can't create a
  // second account. (Smallest local mechanism; no persistent system.)
  const [idempotencyKey] = useState(() => createIdempotencyKey());

  const clearFieldError = (key: keyof ProfileFieldErrors) => {
    setFieldErrors((f) => ({ ...f, [key]: undefined }));
  };

  // ── Submit — real Auth V2 register/complete (business path) ────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const firstNameErr = requiredText(firstName, 'first name', MAX_NAME_LENGTH);
    const lastNameErr = requiredText(lastName, 'last name', MAX_NAME_LENGTH);
    if (firstNameErr || lastNameErr) {
      setFieldErrors({
        firstName: firstNameErr ?? undefined,
        lastName: lastNameErr ?? undefined,
      });
      return;
    }
    setFieldErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    // verification_id comes from the challenge persisted by register/begin —
    // never constructed or trusted from the client here.
    const pending = sessionStore.getPending();
    const verification_id =
      pending?.kind === 'register' && pending.email === email ? pending.verification_id : null;
    if (!verification_id) {
      setSubmitError('This registration session expired. Go back and request a new code to continue.');
      setIsSubmitting(false);
      return;
    }

    try {
      const completed = await authServiceV2.registerComplete(
        {
          account_type: 'business',
          email,
          code,
          verification_id,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          // org_name and workspace_name omitted — identity-only business registration.
          // Organization creation moves to post-consent OrganizationSetupStep (FE-ONB-V2-2).
        },
        idempotencyKey,
      );

      // Session init (Task 11): access_token -> bearer_token, organization_id ->
      // active_org_id, workspace_id -> active_workspace_id.
      sessionStore.applySession({
        identity_id: completed.identity_id,
        session_id: completed.session_id,
        bearer_token: completed.access_token,
        active_org_id: completed.organization_id ?? null,
        active_workspace_id: completed.workspace_id ?? null,
      });

      // FE-ONB-V2-6: onboardingComplete (ptk_onboarding, localStorage) is NOT
      // scoped to an identity — it's a single flag per browser. A brand-new
      // business identity (org: null here — creation deferred to
      // OrganizationSetupStep) can never have legitimately finished onboarding
      // before, so a stale true left over from an earlier account/session in
      // this same browser must not short-circuit OnboardingGate straight past
      // Organization Setup. Reset unconditionally, right where the new
      // session is applied.
      useOnboardingStore.getState().resetOnboarding();

      // Resolve the user into the shared auth context — the parent's
      // already-authenticated bounce then redirects to the dashboard.
      await onCompleted();
    } catch (err) {
      const codeErr = getErrorCode(err);
      if (codeErr === V2ErrorCodes.JOIN_DECISION_ERROR) {
        // Deferred (REQUEST_ACCESS / INVITE_REQUIRED / SSO_REQUIRED / BLOCKED):
        // the backend owns the join path — safe state, no fake success.
        setOutcome('deferred');
      } else if (codeErr === V2ErrorCodes.ACCOUNT_ALREADY_EXISTS) {
        setOutcome('accountExists');
      } else {
        setSubmitError(getErrorMessage(err, 'Unable to finish setting up your workspace. Please try again.'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Terminal states ────────────────────────────────────────────────────────

  if (outcome === 'deferred') {
    return <JoinDeferredScreen onSignIn={() => router.push('/login')} />;
  }

  if (outcome === 'accountExists') {
    return <AccountExistsScreen email={email} onSignIn={() => router.push('/login')} onRestart={onRestart} />;
  }

  // ── Profile form (identity-only — organization created post-consent) ──────────

  return (
    <AuthenticationShell mode="split" footer={TERMS_FOOTER}>
      <AuthContent>
        <AuthPanel className="w-full">
          <AuthSection>
            <SignupSteps current={3} />

            <div className="flex flex-col gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Confirm your details</h1>
              <p className="text-sm text-muted-foreground">
                Confirm your details for <strong className="font-semibold text-foreground">{maskedEmail}</strong>.
                Organization setup comes after consent.
              </p>
            </div>

            {submitError ? (
              <FormAlert variant="error" title="Unable to complete" className="auth-fade-in">
                {submitError}
              </FormAlert>
            ) : null}

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
              {/* Your profile */}
              <div className="flex flex-col gap-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-secondary-foreground">
                  Your profile
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <AuthInput
                    id="business-first-name"
                    label="First name"
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      if (fieldErrors.firstName) clearFieldError('firstName');
                    }}
                    error={fieldErrors.firstName}
                    required
                    autoComplete="given-name"
                    disabled={isSubmitting}
                  />
                  <AuthInput
                    id="business-last-name"
                    label="Last name"
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value);
                      if (fieldErrors.lastName) clearFieldError('lastName');
                    }}
                    error={fieldErrors.lastName}
                    required
                    autoComplete="family-name"
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              <AuthActions
                primary={
                  <LoadingButton type="submit" size="lg" fullWidth loading={isSubmitting} loadingLabel="Creating your account…">
                    Create account
                  </LoadingButton>
                }
                secondary={
                  <Button variant="secondary" size="lg" fullWidth onClick={onBack} disabled={isSubmitting}>
                    Back to code
                  </Button>
                }
              />
            </form>
          </AuthSection>
        </AuthPanel>
      </AuthContent>
    </AuthenticationShell>
  );
}

export default BusinessSignupProfile;