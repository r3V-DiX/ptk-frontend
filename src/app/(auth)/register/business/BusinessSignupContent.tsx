'use client';
// src/app/(auth)/register/business/BusinessSignupContent.tsx
// FI-A5.1B — Business Signup entry + business-email verification + orchestration.
//
// Flow: /register/business → business email → POST /auth/register/begin
// (account_type "business") → OTP step (reuses the FI-A4 OtpVerification) →
// profile/organization completion step (Part2). This file orchestrates the
// phases and holds the captured code; the profile/org form, register/complete
// call, session init and join-decision handling live in BusinessSignupProfile.tsx.
//
// Backend is the source of truth for business-email eligibility — register/begin
// rejects PUBLIC_EMAIL_REJECTED / INVALID_EMAIL; the frontend validates only for
// fast UX (validateEmail) and getErrorMessage() centralizes copy via CODE_MESSAGES.
//
// No provider buttons: the Auth V2 business registration contract is OTP-only
// (OTP purpose business_verify); the V1 OAuth buttons on the individual register
// page are an individual-flow affordance — the entry is email → Continue.

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

import { useAuth } from '@/contexts/auth-context';
import { authService } from '@/features/auth/services/auth.service';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { getErrorCode, getErrorMessage, getErrorRequestId, getErrorStatus } from '@/features/auth/utils/auth-errors';
import { V2ErrorCodes } from '@/types/api/base-response.types';
import { redirectWithPolicyCheck } from '@/lib/auth/policyRedirect';
import { resolvePostAuthDestination } from '@/lib/auth/postAuthDestination';
import { logAuthEvent } from '@/lib/utils/auth-logging';

import {
  AuthenticationShell,
  AuthContent,
  AuthPanel,
  AuthSection,
  AuthActions,
} from '@/features/auth/layouts';
import { BusinessEmailField } from '@/features/auth/components/forms';
import { OtpVerification } from '@/features/auth/components/otp';
import { LoadingButton } from '@/features/auth/components/buttons';
import { GoogleButton, MicrosoftButton } from '@/features/auth/components/providers';
import { FormAlert } from '@/features/auth/components/feedback';

import { CenteredSpinner, TERMS_FOOTER, validateBusinessEmail, validateEmail } from '../RegisterShared';
import { AccountTypeSelector } from '../AccountTypeSelector';
import { BusinessSignupProfile } from './BusinessSignupProfile';
import { SignupSteps } from './SignupSteps';

// ── Business Signup entry + orchestration ────────────────────────────────────

type Phase = 'entry' | 'verification' | 'profile';

export function BusinessSignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isLoading, refreshUser } = useAuth();

  const [phase, setPhase] = useState<Phase>('entry');
  const [email, setEmail] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string }>({});
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null);
  const [expiresIn, setExpiresIn] = useState<number | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [microsoftLoading, setMicrosoftLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // The 6-digit code captured on the OTP step — verified by register/complete
  // (Part2 profile step); passed down so completion uses the real backend OTP.
  const [enteredCode, setEnteredCode] = useState('');

  const handleProviderOAuth = async (
    provider: 'google' | 'microsoft',
    getUrl: () => Promise<{ url: string }>,
    setLoading: (v: boolean) => void,
  ) => {
    setLoading(true);
    setSubmitError(null);
    const redirect = searchParams.get('redirect');
    if (redirect) sessionStorage.setItem('ptk_oauth_redirect', redirect);
    sessionStorage.setItem('ptk_oauth_provider', provider);
    try {
      const res = await getUrl();
      if (res?.url) {
        window.location.href = res.url;
      } else {
        setLoading(false);
        setSubmitError(`Unable to start ${provider} signup. Please try again.`);
      }
    } catch (err) {
      setLoading(false);
      setSubmitError(getErrorMessage(err, `Unable to start ${provider} signup. Please try again.`));
    }
  };

  // ── Already authenticated → bounce via the centralized AU-2 resolver
  //    (mirrors the individual register page).
  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      const dest = resolvePostAuthDestination(user);
      redirectWithPolicyCheck(router.replace.bind(router), dest);
    }
  }, [isLoading, isAuthenticated, user, router]);

  if (isLoading || isAuthenticated) return <CenteredSpinner />;

  // ── Submit — real Auth V2 register/begin with account_type "business" ──────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailErr = validateBusinessEmail(email);
    if (emailErr) {
      setFieldErrors({ email: emailErr });
      return;
    }
    setFieldErrors({});
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      // The V2 backend enforces business-email eligibility (the 22-domain public
      // list lives ONLY there) and issues the OTP challenge (purpose
      // business_verify). register/begin persists the verification_id to
      // sessionStore (kind 'register') so the OTP step can chain.
      const res = await authServiceV2.registerBegin('business', email.trim());
      setMaskedEmail(res.masked_email ?? email.trim());
      setExpiresIn(res.expires_in);
      setPhase('verification');
    } catch (err) {
      const code = getErrorCode(err);
      const status = getErrorStatus(err);
      const requestId = getErrorRequestId(err);

      if (code === V2ErrorCodes.PUBLIC_EMAIL_REJECTED || code === V2ErrorCodes.INVALID_EMAIL) {
        // Field-level — "use your work email address." Curated copy via
        // getErrorMessage → CODE_MESSAGES; no internal backend detail surfaced.
        setFieldErrors({ email: getErrorMessage(err, 'Use your work email address.') });
        setSubmitError(null);
      } else if (code === 'NETWORK_ERROR' || status === 0) {
        // No HTTP response ever reached the browser — connectivity, CORS, or
        // a backend/upstream timeout (e.g. a slow OTP-email send) can all
        // land here indistinguishably on the client. Never imply the email
        // was sent, and don't reuse the shared curated NETWORK_ERROR copy
        // (api-error.ts) here — this flow's honest failure mode is "we don't
        // know whether this went through," which is worth its own wording.
        setSubmitError("We couldn't complete registration right now. Please try again in a moment.");
      } else if (status >= 500) {
        // Server error — generic, safe; never reveal internal backend detail.
        setSubmitError('We could not start your workspace setup. Please try again in a moment.');
      } else {
        // RATE_LIMITED / other flow errors with an actual backend response →
        // centralised copy, preserving the backend's own error code/message.
        setSubmitError(getErrorMessage(err, 'We could not start your workspace setup. Please try again.'));
      }

      logAuthEvent({
        event: 'AUTH_REGISTER_BEGIN_FAILED',
        endpoint: '/api/v2/auth/register/begin',
        status,
        error_code: code,
        request_id: requestId,
        stage: 'register_begin',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const backToEntry = () => {
    setPhase('entry');
    setSubmitError(null);
  };

  // ── Verification / seam phases ─────────────────────────────────────────────

  if (phase === 'verification' && maskedEmail) {
    return (
      <VerificationStep
        email={email.trim()}
        maskedEmail={maskedEmail}
        expiresIn={expiresIn}
        onBack={backToEntry}
        onContinue={(code) => {
          setEnteredCode(code);
          setPhase('profile');
        }}
      />
    );
  }

  if (phase === 'profile') {
    return (
      <BusinessSignupProfile
        email={email.trim()}
        maskedEmail={maskedEmail ?? email.trim()}
        code={enteredCode}
        onBack={() => {
          setEnteredCode('');
          setPhase('verification');
        }}
        onRestart={() => {
          setEnteredCode('');
          setPhase('entry');
        }}
        onCompleted={refreshUser}
      />
    );
  }

  // ── Entry phase ────────────────────────────────────────────────────────────

  return (
    <AuthenticationShell mode="split" footer={TERMS_FOOTER}>
      <AuthContent>
        <AuthPanel className="w-full">
          <AuthSection>
            <SignupSteps current={1} />

            {/* Headline */}
            <div className="flex flex-col gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Set up your security workspace</h1>
              <p className="text-sm text-muted-foreground">
                Business email required. Verify your work address to start securing your organization.
              </p>
            </div>

            {submitError ? (
              <FormAlert variant="error" title="Unable to continue" className="auth-fade-in">
                {submitError}
              </FormAlert>
            ) : null}

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
              <AccountTypeSelector
                value="business"
                disabled={isSubmitting}
                onSelect={(type) => {
                  if (type === 'individual') router.push('/register');
                }}
              />

              <BusinessEmailField
                id="business-email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((f) => ({ ...f, email: undefined }));
                }}
                error={fieldErrors.email}
                required
                autoComplete="email"
                disabled={isSubmitting}
              />

              <AuthActions
                primary={
                  <LoadingButton type="submit" size="lg" fullWidth loading={isSubmitting} loadingLabel="Sending code…">
                    Continue
                  </LoadingButton>
                }
              />
            </form>

            <div className="relative my-4 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[var(--border-default)]" />
              </div>
              <span className="relative bg-[var(--bg-card)] px-3 text-xs uppercase text-muted-foreground">
                or continue with
              </span>
            </div>

            <div className="flex flex-col gap-3">
              <GoogleButton
                onClick={() => handleProviderOAuth('google', () => authService.getGoogleAuthUrl('BUSINESS'), setGoogleLoading)}
                disabled={googleLoading || isSubmitting}
                loading={googleLoading}
              />
              <MicrosoftButton
                onClick={() => handleProviderOAuth('microsoft', () => authService.getMicrosoftAuthUrl('BUSINESS'), setMicrosoftLoading)}
                disabled={microsoftLoading || isSubmitting}
                loading={microsoftLoading}
              />
            </div>

            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link
                href="/login"
                className="font-medium text-[var(--accent-primary-text)] transition-colors hover:underline"
              >
                Sign in
              </Link>
            </p>
          </AuthSection>
        </AuthPanel>
      </AuthContent>
    </AuthenticationShell>
  );
}

// ── Verification step — business OTP (reuses the FI-A4 OtpVerification) ──────
// Part1 collects ONLY the code: on a complete code the "Continue" action hands
// off to the profile/organization seam (Part2). Invalid / expired / already-used
// / too-many-attempts codes are surfaced by register/complete (Part2) through
// these exact props (isExpired / error) via the shared Auth V2 error mapping;
// resend and begin errors are handled here.

const OTP_LENGTH = 6;

function VerificationStep({
  email,
  maskedEmail,
  expiresIn,
  onBack,
  onContinue,
}: {
  email: string;
  maskedEmail: string;
  expiresIn?: number;
  onBack: () => void;
  /** Hands the captured 6-digit code to the profile/completion step (Part2). */
  onContinue: (code: string) => void;
}) {
  const [effectiveMaskedEmail, setEffectiveMaskedEmail] = useState(maskedEmail);
  const [challengeExpiresIn, setChallengeExpiresIn] = useState<number | undefined>(expiresIn);
  // Bumped on every successful resend to remount OtpVerification fresh (new
  // code → cleared boxes, reset cooldown, restarted expiry countdown).
  const [challengeKey, setChallengeKey] = useState(0);
  // Part1: verification of the code happens in register/complete (Part2), so the
  // "verifying" flag stays read-only here — Part2 toggles it when the completion
  // call lands. Read as isSubmitting/loading so the UI is already wired.
  const [isVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExpired, setIsExpired] = useState(false);
  const [resendConfirmation, setResendConfirmation] = useState<string | null>(null);
  const [enteredCode, setEnteredCode] = useState('');

  const codeComplete = enteredCode.length === OTP_LENGTH;

  // ── Resend — re-call register/begin (fresh verification_id + expiry) ──────

  const handleResend = async () => {
    setIsResending(true);
    setError(null);
    setIsExpired(false);
    setResendConfirmation(null);
    try {
      const res = await authServiceV2.registerBegin('business', email);
      setEffectiveMaskedEmail(res.masked_email ?? email);
      setChallengeExpiresIn(res.expires_in);
      setResendConfirmation('A new code is on the way. Check your inbox.');
      setChallengeKey((k) => k + 1); // remount the OTP control for the fresh code
      // register/begin already persisted the fresh challenge into sessionStore.
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to resend the code. Please try again.'));
    } finally {
      setIsResending(false);
    }
  };

  // ── Continue — Enter in the OTP boxes submits (Task 19). The code is only
  //    collected here; register/complete verifies it at the profile step. ─────
  const handleVerificationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (codeComplete && !isVerifying) onContinue(enteredCode);
  };

  return (
    <AuthenticationShell mode="split" footer={TERMS_FOOTER}>
      <AuthContent>
        <AuthPanel className="w-full">
          <AuthSection>
            <SignupSteps current={2} />

            <div className="flex flex-col gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Check your work email</h1>
              <p className="text-sm text-muted-foreground">
                Enter the one-time code we sent to verify your business email.
              </p>
            </div>

            {/* Enter in the OTP boxes submits the primary action (Task 19); the
                code is verified by register/complete at the profile step. Back/
                Resend inside OtpVerification are type="button" and never submit. */}
            <form onSubmit={handleVerificationSubmit} noValidate className="flex flex-col gap-4">
              <OtpVerification
                key={challengeKey}
                maskedEmail={effectiveMaskedEmail}
                expiresIn={challengeExpiresIn}
                isSubmitting={isVerifying}
                isExpired={isExpired}
                error={error}
                isResending={isResending}
                resendConfirmation={resendConfirmation}
                onComplete={(code) => {
                  setEnteredCode(code);
                  setError(null);
                }}
                onChange={(code) => {
                  setEnteredCode(code);
                  if (error) setError(null);
                  setResendConfirmation(null);
                }}
                onResend={handleResend}
                onBack={onBack}
                backLabel="Back to email"
              />

              <AuthActions
                primary={
                  <LoadingButton
                    type="submit"
                    size="lg"
                    fullWidth
                    loading={isVerifying}
                    loadingLabel="Continuing…"
                    disabled={!codeComplete || isVerifying}
                  >
                    Continue to workspace setup
                  </LoadingButton>
                }
              />
            </form>
          </AuthSection>
        </AuthPanel>
      </AuthContent>
    </AuthenticationShell>
  );
}

export default BusinessSignupContent;
