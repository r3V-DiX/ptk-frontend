'use client';
// src/app/(auth)/register/RegisterVerification.tsx
// FI-A4 Part2 — the Create Account verification + completion step. Renders the
// reusable OTP component (features/auth/components/otp) and completes the Auth
// V2 registration flow:
//
//   register/begin (already done in RegisterContent) → OTP entry → first/last
//   name → register/complete { email, code, verification_id, first_name,
//   last_name } → access_token → sessionStore.applySession → refreshUser() →
//   the already-authenticated bounce in RegisterContent redirects via the
//   AU-2 centralized resolvePostAuthDestination() (preserving /join deep
//   links via ?redirect=).
//
// The verification_id is NOT guessed — it is read from sessionStore.getPending()
// (kind 'register', the challenge persisted by register/begin). Resend re-calls
// register/begin to mint a fresh challenge (new verification_id + expires_in +
// masked_email), then the OTP control is remounted via key={challengeKey}.
//
// The individual RegisterCompleteRequest requires ONLY first_name + last_name
// (org_name/workspace_name are Optional business-flow fields — NOT collected
// here; org/workspace onboarding is a later sprint). No password is collected:
// the V2 register contract has no password field.

import { useRef, useState } from 'react';

import { useAuth } from '@/contexts/auth-context';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { getErrorCode, getErrorMessage } from '@/features/auth/utils/auth-errors';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { sessionStore } from '@/lib/store/sessionStore';
import { V2ErrorCodes } from '@/types/api/base-response.types';

import { AuthenticationShell, AuthContent, AuthPanel, AuthSection } from '@/features/auth/layouts';
import { OtpVerification } from '@/features/auth/components/otp';
import { AuthInput } from '@/features/auth/components/forms';
import { LoadingButton } from '@/features/auth/components/buttons';
import { TurnstileWidget } from '@/components/security/TurnstileWidget';
import { TERMS_FOOTER } from './RegisterShared';

export interface RegisterVerificationProps {
  /** The email the challenge was issued for — matches sessionStore.getPending(). */
  email: string;
  /** Initial masked email from register/begin; refreshed on resend. */
  maskedEmail: string;
  /** Seconds the challenge stays valid (from register/begin expires_in). */
  expiresIn?: number;
  onBack: () => void;
  /** Fired once the code is accepted and the session is applied so RegisterContent redirects even if ?expired=true. */
  onVerified?: () => void;
}

const OTP_LENGTH = 6;
const MAX_NAME_LENGTH = 100;

function validateName(value: string, fieldLabel: 'first name' | 'last name'): string | null {
  if (!value.trim()) return `Enter your ${fieldLabel}.`;
  if (value.trim().length > MAX_NAME_LENGTH) {
    return `Keep your ${fieldLabel} under ${MAX_NAME_LENGTH} characters.`;
  }
  return null;
}

export function RegisterVerification({ email, maskedEmail, expiresIn, onBack, onVerified }: RegisterVerificationProps) {
  const { refreshUser } = useAuth();

  const [effectiveMaskedEmail, setEffectiveMaskedEmail] = useState(maskedEmail);
  const [challengeExpiresIn, setChallengeExpiresIn] = useState<number | undefined>(expiresIn);
  // Bumped on every successful resend to remount OtpVerification fresh (new
  // code → cleared boxes, reset cooldown, restarted expiry countdown).
  const [challengeKey, setChallengeKey] = useState(0);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExpired, setIsExpired] = useState(false);
  // Set after a successful resend (the OTP control remounts, so the page holds
  // the confirmation text and passes it back in).
  const [resendConfirmation, setResendConfirmation] = useState<string | null>(null);

  // Completion information — first + last name (the ONLY required fields on the
  // individual RegisterCompleteRequest; org/workspace are Optional business-flow
  // fields, not collected here).
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nameErrors, setNameErrors] = useState<{ firstName?: string; lastName?: string }>({});

  // The current code — OtpVerification reports it via onChange so the Create
  // account button can resubmit after a name-validation retry without making
  // the user re-enter the code.
  const [enteredCode, setEnteredCode] = useState('');
  const [showResendChallenge, setShowResendChallenge] = useState(false);
  const [resendTurnstileReset, setResendTurnstileReset] = useState(0);
  const resendInFlightRef = useRef(false);
  const verifyingInFlightRef = useRef(false);

  // ── Complete — register/complete → applySession → refreshUser (redirect via bounce) ──

  const handleComplete = async (code: string) => {
    if (verifyingInFlightRef.current || isVerifying || code.length !== OTP_LENGTH) return;
    setEnteredCode(code);

    // The code is complete — validate the required names BEFORE calling
    // register/complete (the contract requires both). On a validation miss the
    // errors surface inline and the Create account button resubmits the code.
    const firstNameErr = validateName(firstName, 'first name');
    const lastNameErr = validateName(lastName, 'last name');
    if (firstNameErr || lastNameErr) {
      setNameErrors({ firstName: firstNameErr ?? undefined, lastName: lastNameErr ?? undefined });
      return;
    }
    verifyingInFlightRef.current = true;
    setNameErrors({});
    setError(null);
    setIsVerifying(true);

    const pending = sessionStore.getPending();
    // Use the verification_id persisted by register/begin — never constructed here.
    const verification_id =
      pending?.kind === 'register' && pending.email === email ? pending.verification_id : null;
    if (!verification_id) {
      setIsExpired(true);
      setError('This registration session expired. Request a new code to continue.');
      verifyingInFlightRef.current = false;
      setIsVerifying(false);
      return;
    }
    try {
      const completed = await authServiceV2.registerComplete({
        email,
        code,
        verification_id,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
      });
      sessionStore.applySession({
        identity_id: completed.identity_id,
        session_id: completed.session_id,
        bearer_token: completed.access_token,
        active_org_id: completed.organization_id ?? null,
        active_workspace_id: completed.workspace_id ?? null,
      });
      onVerified?.();
      // FE-ONB-V2-6 / AU-2: a brand-new identity can never have legitimately
      // finished onboarding before, so start it with a clean plan/completion
      // slate. This is defense-in-depth, not the primary guard — the primary
      // guard is structural: onboardingStore's onboardingComplete flag is now
      // stamped with an identityId, and OnboardingGate only trusts it via
      // isCompleteFor(currentIdentityId), so a stale flag from a DIFFERENT
      // identity on this browser could never short-circuit this one even
      // without this explicit reset (see onboardingStore.ts's docstring).
      useOnboardingStore.getState().resetOnboarding();
      useOnboardingStore.getState().setAccountType('individual');
      // Resolve the user into the shared Auth context. RegisterContent's
      // already-authenticated bounce then redirects via the AU-2 resolver.
      await refreshUser();
    } catch (err) {
      if (getErrorCode(err) === V2ErrorCodes.VERIFICATION_EXPIRED) setIsExpired(true);
      setError(getErrorMessage(err, 'Unable to create your account. Please try again.'));
    } finally {
      verifyingInFlightRef.current = false;
      setIsVerifying(false);
    }
  };

  // ── Resend — on-demand Turnstile check → re-call register/begin ──

  const executeResend = async (turnstileToken: string) => {
    if (!turnstileToken || resendInFlightRef.current) return;
    resendInFlightRef.current = true;
    setIsResending(true);
    setError(null);
    setIsExpired(false);
    setResendConfirmation(null);
    try {
      const res = await authServiceV2.registerBegin('individual', email, turnstileToken);
      setEffectiveMaskedEmail(res.masked_email ?? email);
      setChallengeExpiresIn(res.expires_in);
      setResendConfirmation('A new code is on the way. Check your inbox.');
      setChallengeKey((k) => k + 1); // remount the OTP control for the fresh code
      // register/begin already persisted the fresh challenge into sessionStore.
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to resend the code. Please try again.'));
    } finally {
      setShowResendChallenge(false);
      resendInFlightRef.current = false;
      setIsResending(false);
    }
  };

  const handleResend = () => {
    setError(null);
    setResendConfirmation(null);
    setShowResendChallenge(true);
    setResendTurnstileReset((n) => n + 1);
  };

  const codeComplete = enteredCode.length === OTP_LENGTH;

  return (
    <AuthenticationShell mode="split" footer={TERMS_FOOTER}>
      <AuthContent>
        <AuthPanel className="w-full">
          <AuthSection>
            <div className="flex flex-col gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Check your email</h1>
              <p className="text-sm text-muted-foreground">
                Enter the one-time code, then finish setting up your account.
              </p>
            </div>

            <OtpVerification
              key={challengeKey}
              maskedEmail={effectiveMaskedEmail}
              expiresIn={challengeExpiresIn}
              isSubmitting={isVerifying}
              isExpired={isExpired}
              error={error}
              isResending={isResending}
              resendConfirmation={resendConfirmation}
              onComplete={(code) => handleComplete(code)}
              onChange={(code) => {
                setEnteredCode(code);
                if (error) setError(null);
                setResendConfirmation(null);
              }}
              onResend={handleResend}
              resendSlot={
                showResendChallenge ? (
                  <TurnstileWidget
                    id="register-resend-turnstile"
                    action="register"
                    theme="light"
                    onTokenChange={(token) => {
                      if (token) void executeResend(token);
                    }}
                    resetSignal={resendTurnstileReset}
                  />
                ) : null
              }
              onBack={onBack}
              backLabel="Back to create account"
            />

            {/* Completion information — first/last name (the only required fields
                on the individual RegisterCompleteRequest). No org/workspace info
                (onboarding is a later sprint), no password (the V2 contract has
                none). */}
            <div className="flex flex-col gap-4 border-t border-[var(--border-default)] pt-4">
              <h2 className="text-sm font-medium text-secondary-foreground">Tell us your name</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <AuthInput
                  id="register-first-name"
                  label="First name"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    if (nameErrors.firstName) setNameErrors((f) => ({ ...f, firstName: undefined }));
                  }}
                  error={nameErrors.firstName}
                  required
                  autoComplete="given-name"
                  disabled={isVerifying || isResending}
                />
                <AuthInput
                  id="register-last-name"
                  label="Last name"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    if (nameErrors.lastName) setNameErrors((f) => ({ ...f, lastName: undefined }));
                  }}
                  error={nameErrors.lastName}
                  required
                  autoComplete="family-name"
                  disabled={isVerifying || isResending}
                />
              </div>
              <LoadingButton
                type="button"
                size="lg"
                fullWidth
                loading={isVerifying}
                loadingLabel="Creating account…"
                disabled={!codeComplete || isVerifying}
                onClick={() => handleComplete(enteredCode)}
              >
                Create account
              </LoadingButton>
            </div>
          </AuthSection>
        </AuthPanel>
      </AuthContent>
    </AuthenticationShell>
  );
}

export default RegisterVerification;
