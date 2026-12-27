'use client';
// src/app/(auth)/login/SignInVerification.tsx
// FI-A4 Part1 — the Sign In verification step. Renders the reusable OTP
// component (features/auth/components/otp) and completes the Auth V2 flow:
//
//   login/begin (already done in SignInContent) → OTP entry → login/complete
//   { email, code, verification_id } → access_token → sessionStore.applySession
//   → refreshUser() resolves the user into the shared Auth context → the
//   already-authenticated bounce in SignInContent redirects via
//   redirectWithPolicyCheck, preserving the ?redirect= deep link + role default.
//
// The verification_id is NOT guessed — it is read from sessionStore.getPending()
// (kind 'login', the challenge persisted by login/begin). Resend re-calls
// login/begin to mint a fresh challenge (new verification_id + expires_in +
// masked_email), then the component's resend-cooldown/expiry timers reset.
// rememberMe captured on the credentials form is threaded into applySession.

import { useRef, useState } from 'react';
import Link from 'next/link';

import { useAuth } from '@/contexts/auth-context';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { getErrorCode, getErrorMessage } from '@/features/auth/utils/auth-errors';
import { sessionStore } from '@/lib/store/sessionStore';
import { V2ErrorCodes } from '@/types/api/base-response.types';

import { AuthenticationShell, AuthContent, AuthPanel, AuthSection, AuthActions } from '@/features/auth/layouts';
import { LoadingButton } from '@/features/auth/components/buttons';
import { OtpVerification } from '@/features/auth/components/otp';
import { TurnstileWidget } from '@/components/security/TurnstileWidget';
import { TERMS_FOOTER } from './SignInShared';

const OTP_LENGTH = 6;

export interface SignInVerificationProps {
  /** The email the challenge was issued for — matches sessionStore.getPending(). */
  email: string;
  /** Initial masked email from login/begin; refreshed on resend. */
  maskedEmail: string;
  /** Seconds the challenge stays valid (from login/begin otp.expires_in). */
  expiresIn?: number;
  /** Remember-me preference captured on the credentials form. */
  rememberMe: boolean;
  onBack: () => void;
  /** Fired after OTP verification + refreshUser succeed so SignInContent redirects even if ?expired=true. */
  onVerified?: () => void;
}

export function SignInVerification({ email, maskedEmail, expiresIn, rememberMe, onBack, onVerified }: SignInVerificationProps) {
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
  const [enteredCode, setEnteredCode] = useState('');
  const [showResendChallenge, setShowResendChallenge] = useState(false);
  const [resendTurnstileReset, setResendTurnstileReset] = useState(0);
  const resendInFlightRef = useRef(false);
  const verifyingInFlightRef = useRef(false);

  const codeComplete = enteredCode.length === OTP_LENGTH;

  // ── Complete — login/complete → applySession → refreshUser (redirect via bounce) ──

  const handleComplete = async (code: string) => {
    if (verifyingInFlightRef.current || isVerifying || code.length !== OTP_LENGTH) return;
    verifyingInFlightRef.current = true;
    setEnteredCode(code);
    setIsVerifying(true);
    setError(null);
    const pending = sessionStore.getPending();
    // Use the verification_id persisted by login/begin — never constructed here.
    const verification_id =
      pending?.kind === 'login' && pending.email === email ? pending.verification_id : null;
    if (!verification_id) {
      setIsExpired(true);
      setEnteredCode('');
      setError('This sign-in session expired. Request a new code to continue.');
      verifyingInFlightRef.current = false;
      setIsVerifying(false);
      return;
    }
    try {
      const completed = await authServiceV2.loginComplete({ email, code, verification_id });
      sessionStore.applySession({
        identity_id: completed.identity_id,
        session_id: completed.session_id,
        bearer_token: completed.access_token,
        active_org_id: completed.active_org_id ?? null,
        active_workspace_id: completed.active_workspace_id ?? null,
        remember_me: rememberMe,
      });
      // Resolve the user into the shared Auth context. SignInContent's
      // already-authenticated bounce then redirects (deep-link + role + policy).
      await refreshUser();
      // refreshUser() swallows 401 and clears sessionStore without throwing,
      // so verify that a session actually survived instead of silently stalling.
      if (!sessionStore.hasSession()) {
        setEnteredCode('');
        setError('Sign-in succeeded, but your session cookie could not be verified. Please ensure cookies are enabled and try again.');
      } else {
        onVerified?.();
      }
    } catch (err) {
      if (getErrorCode(err) === V2ErrorCodes.VERIFICATION_EXPIRED) {
        setIsExpired(true);
        setEnteredCode('');
      }
      setError(getErrorMessage(err, 'Unable to verify the code. Please try again.'));
    } finally {
      verifyingInFlightRef.current = false;
      setIsVerifying(false);
    }
  };

  // ── Resend — on-demand Turnstile check → re-call login/begin ──

  const executeResend = async (turnstileToken: string) => {
    if (!turnstileToken || resendInFlightRef.current) return;
    resendInFlightRef.current = true;
    setIsResending(true);
    setError(null);
    setIsExpired(false);
    setResendConfirmation(null);
    setEnteredCode('');
    try {
      const res = await authServiceV2.loginBegin(email, turnstileToken);
      if (res.decision === 'otp' && res.otp) {
        setEffectiveMaskedEmail(res.otp.masked_email ?? email);
        setChallengeExpiresIn(res.otp.expires_in);
        setResendConfirmation('A new code is on the way. Check your inbox.');
        setChallengeKey((k) => k + 1); // remount the OTP control for the fresh code
      }
      // login/begin already persisted the fresh challenge into sessionStore.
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

  const handleVerificationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (codeComplete && !isVerifying && !isExpired && !isResending) {
      void handleComplete(enteredCode);
    }
  };

  return (
    <AuthenticationShell mode="split" footer={TERMS_FOOTER}>
      <AuthContent>
        <AuthPanel className="w-full">
          <AuthSection>
            <div className="flex flex-col gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Check your email</h1>
              <p className="text-sm text-muted-foreground">Enter the one-time code to finish signing in.</p>
            </div>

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
                  void handleComplete(code);
                }}
                onChange={(code) => {
                  setEnteredCode(code);
                  if (error) setError(null);
                  setResendConfirmation(null);
                }}
                onResend={handleResend}
                resendSlot={
                  showResendChallenge ? (
                    <TurnstileWidget
                      id="signin-resend-turnstile"
                      action="login"
                      theme="light"
                      onTokenChange={(token) => {
                        if (token) void executeResend(token);
                      }}
                      resetSignal={resendTurnstileReset}
                    />
                  ) : null
                }
                onBack={onBack}
                backLabel="Back to sign in"
              />

              <AuthActions
                primary={
                  <LoadingButton
                    id="signin-verify-btn"
                    type="submit"
                    size="lg"
                    fullWidth
                    loading={isVerifying}
                    loadingLabel="Verifying…"
                    disabled={!codeComplete || isVerifying || isExpired || isResending}
                  >
                    Verify &amp; sign in
                  </LoadingButton>
                }
              />
            </form>

            <div className="pt-2 text-center text-sm text-slate-600">
              New to Pentoolkit?{' '}
              <Link
                href="/register"
                className="font-semibold text-indigo-600 hover:text-indigo-700 transition-colors hover:underline"
              >
                Create an account
              </Link>
            </div>
          </AuthSection>
        </AuthPanel>
      </AuthContent>
    </AuthenticationShell>
  );
}

export default SignInVerification;
