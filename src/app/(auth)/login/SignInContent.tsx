'use client';
// src/app/(auth)/login/SignInContent.tsx
// FI-A3.2 Task 2 + FI-A4 Part1 — the Sign In flow (Auth V2, real API).
//
// Flow: email → POST /auth/login/begin (email-only) → decision (otp / oauth /
// sso / register). On OTP the screen transitions to the verification step
// (SignInVerification → reusable OtpVerification), which completes the sign-in:
// login/complete → access_token → applySession → refreshUser. The
// already-authenticated bounce below then redirects via redirectWithPolicyCheck,
// preserving the ?redirect= deep link + the role-based default.
//
// Passwordless (FI-A5.2C-P2): the V2 login/begin contract has NO password field,
// so the form collects email only and sends it to login/begin. The remember-me
// preference is captured here and threaded into applySession at completion time.

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

import { useAuth } from '@/contexts/auth-context';
import { authService } from '@/features/auth/services/auth.service';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { getErrorMessage } from '@/features/auth/utils/auth-errors';
import { redirectWithPolicyCheck } from '@/lib/auth/policyRedirect';
import { resolvePostAuthDestination } from '@/lib/auth/postAuthDestination';

import {
  AuthenticationShell,
  AuthContent,
  AuthPanel,
  AuthSection,
  AuthActions,
} from '@/features/auth/layouts';
import { BusinessEmailField, RememberMeField } from '@/features/auth/components/forms';
import { LoadingButton } from '@/features/auth/components/buttons';
import { GoogleButton, MicrosoftButton, GitHubButton } from '@/features/auth/components/providers';
import { FormAlert } from '@/features/auth/components/feedback';

import { CenteredSpinner, OrDivider, TERMS_FOOTER, validateEmail } from './SignInShared';
import { SignInVerification } from './SignInVerification';

// ── Sign In content ───────────────────────────────────────────────────────────

export function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isLoading } = useAuth();

  // Credentials form
  const [email, setEmail] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string }>({});

  // Flow state
  const [phase, setPhase] = useState<'credentials' | 'verification'>('credentials');
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null);
  const [expiresIn, setExpiresIn] = useState<number | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ title: string; message: string } | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  // Providers
  const [googleLoading, setGoogleLoading] = useState(false);
  const [microsoftLoading, setMicrosoftLoading] = useState(false);

  // ── Query-param surface (expired / registered / oauth error) ────────────────

  useEffect(() => {
    if (searchParams.get('expired') === 'true') setSessionExpired(true);
    if (searchParams.get('registered') === 'true') setSuccessMsg('Account created. Sign in to continue.');
    if (searchParams.get('error')) setSubmitError('Sign-in failed. Please try again.');
  }, [searchParams]);

  // ── Already authenticated → bounce via the centralized AU-2 resolver.
  //    Never when expired=true (stale in-memory user caused this load via a
  //    middleware soft-nav; redirecting would loop).
  useEffect(() => {
    if (!isLoading && isAuthenticated && user && searchParams.get('expired') !== 'true') {
      const dest = resolvePostAuthDestination(user, searchParams.get('redirect'));
      redirectWithPolicyCheck(router.replace.bind(router), dest);
    }
  }, [isLoading, isAuthenticated, user, router, searchParams]);

  if ((isLoading || isAuthenticated) && searchParams.get('expired') !== 'true') {
    return <CenteredSpinner />;
  }

  const goBackToCredentials = () => {
    setPhase('credentials');
    setNotice(null);
    setSubmitError(null);
  };

  // ── Submit — real Auth V2 login/begin (email only; passwordless) ────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailErr = validateEmail(email);
    if (emailErr) {
      setFieldErrors({ email: emailErr });
      return;
    }
    setFieldErrors({});
    setSubmitError(null);
    setNotice(null);
    setIsSubmitting(true);
    try {
      const res = await authServiceV2.loginBegin(email.trim());
      if (res.decision === 'otp' && res.otp) {
        setMaskedEmail(res.otp.masked_email ?? email.trim());
        setExpiresIn(res.otp.expires_in);
        setPhase('verification');
        return;
      }
      if (res.decision === 'register') {
        setSubmitError('No account found for this email. Create one to get started.');
        return;
      }
      if (res.decision === 'oauth') {
        setNotice(
          res.provider === 'google'
            ? {
                title: 'Use Google sign-in',
                message: `${email.trim()} is registered with Google. Use Continue with Google below.`,
              }
            : {
                title: 'Use a provider to sign in',
                message: 'This email uses a sign-in provider. Use the matching button below.',
              },
        );
        return;
      }
      if (res.decision === 'sso') {
        setNotice({
          title: 'Single sign-on required',
          message: 'This email uses SSO. Contact your administrator to sign in.',
        });
        return;
      }
      setSubmitError(res.message ?? 'Unable to sign in with this email.');
    } catch (err) {
      // Friendly message; machine-readable code preserved via getErrorMessage
      // (reads the V2 { code, detail } envelope without exposing stack traces).
      setSubmitError(getErrorMessage(err, 'Unable to sign in. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Providers — reuse the existing V1 OAuth URL flows (Safe per FI-A3.0) ────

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
        console.error('[auth] OAuth start failed: no URL returned', {
          provider,
          stage: 'oauth_start',
          error_code: 'OAUTH_URL_MISSING',
        });
        setSubmitError(`Unable to start ${provider === 'google' ? 'Google' : 'Microsoft'} sign-in.`);
      }
    } catch (err: unknown) {
      setLoading(false);
      const e = err as { response?: { status?: number; data?: { error?: { code?: string } } }; error?: { code?: string; status_code?: number }; meta?: { request_id?: string } };
      console.error('[auth] OAuth start failed', {
        provider,
        stage: 'oauth_start',
        error_code: e?.response?.data?.error?.code ?? e?.error?.code ?? 'OAUTH_START_FAILED',
        http_status: e?.response?.status ?? e?.error?.status_code ?? null,
        request_id: e?.meta?.request_id ?? null,
      });
      setSubmitError(`Unable to start ${provider === 'google' ? 'Google' : 'Microsoft'} sign-in. Please try again.`);
    }
  };

  // ── Verification step — OTP entry + login/complete (SignInVerification owns it) ──

  if (phase === 'verification' && maskedEmail) {
    return (
      <SignInVerification
        email={email.trim()}
        maskedEmail={maskedEmail}
        expiresIn={expiresIn}
        rememberMe={rememberMe}
        onBack={goBackToCredentials}
      />
    );
  }

  // ── Credentials phase ───────────────────────────────────────────────────────

  return (
    <AuthenticationShell mode="split" footer={TERMS_FOOTER}>
      <AuthContent>
        <AuthPanel className="w-full">
          <AuthSection>
            {/* Headline */}
            <div className="flex flex-col gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Sign in</h1>
              <p className="text-sm text-muted-foreground">Enter your details to access your workspace.</p>
            </div>

            {/* Global messages */}
            {sessionExpired ? (
              <FormAlert variant="warning" title="Session expired">
                Your session ended. Please sign in again.
              </FormAlert>
            ) : null}
            {successMsg ? <FormAlert variant="success">{successMsg}</FormAlert> : null}
            {notice ? (
              <FormAlert variant="info" title={notice.title}>
                {notice.message}
              </FormAlert>
            ) : null}
            {submitError ? (
              <FormAlert variant="error" title="Unable to sign in">
                {submitError}
              </FormAlert>
            ) : null}

            {/* Credentials form — email only (passwordless) */}
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
              <BusinessEmailField
                id="signin-email"
                hint="Use the email tied to your workspace."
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

              {/* Remember me — threaded into applySession at completion */}
              <RememberMeField
                id="signin-remember"
                label="Remember me"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                disabled={isSubmitting}
              />

              <AuthActions
                primary={
                  <LoadingButton type="submit" size="lg" fullWidth loading={isSubmitting} loadingLabel="Sending…">
                    Send verification code
                  </LoadingButton>
                }
              />
            </form>

            <OrDivider />

            <div className="flex flex-col gap-3">
              <GoogleButton
                onClick={() => handleProviderOAuth('google', () => authService.getGoogleAuthUrl(), setGoogleLoading)}
                disabled={googleLoading || isSubmitting}
                loading={googleLoading}
              />
              <MicrosoftButton
                onClick={() => handleProviderOAuth('microsoft', () => authService.getMicrosoftAuthUrl(), setMicrosoftLoading)}
                disabled={microsoftLoading || isSubmitting}
                loading={microsoftLoading}
              />
              <GitHubButton disabled title="GitHub sign-in is not available yet." />
            </div>

            <p className="text-center text-sm text-muted-foreground">
              Don&apos;t have an account?{' '}
              <Link
                href="/register"
                className="font-medium text-[var(--accent-primary-text)] transition-colors hover:underline"
              >
                Create one
              </Link>
            </p>
          </AuthSection>
        </AuthPanel>
      </AuthContent>
    </AuthenticationShell>
  );
}

export default SignInContent;
