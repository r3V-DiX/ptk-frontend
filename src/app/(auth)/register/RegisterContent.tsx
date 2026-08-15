'use client';
// src/app/(auth)/register/RegisterContent.tsx
// FI-A3.2 Task 3 — the Create Account form (Auth V2, real API).
//
// Flow: email → POST /auth/register/begin (account_type + email) → verification
// step (RegisterVerification). RegisterVerification owns the rest: OTP entry →
// first/last name → register/complete → access_token → applySession →
// refreshUser, and the already-authenticated bounce below redirects.
//
// Passwordless (FI-A5.2C-P2): the V2 registration contract has NO password
// field — register/begin is { account_type, email } and register/complete is
// { email, code, verification_id, first_name, last_name }. The form collects
// email only and begins the OTP flow. first_name/last_name are collected at the
// FI-A4 code-entry step. No organization/workspace/plan info is collected
// (onboarding) and no terms/privacy acknowledgement is required — the V2
// contract does not require one at this stage.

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
import { BusinessEmailField } from '@/features/auth/components/forms';
import { LoadingButton } from '@/features/auth/components/buttons';
import { GoogleButton, MicrosoftButton, GitHubButton } from '@/features/auth/components/providers';
import { FormAlert } from '@/features/auth/components/feedback';

import { CenteredSpinner, OrDivider, TERMS_FOOTER, validateEmail } from './RegisterShared';
import { RegisterVerification } from './RegisterVerification';
import { AccountTypeSelector } from './AccountTypeSelector';

// ── Create Account content ───────────────────────────────────────────────────

export function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isLoading } = useAuth();

  // Credentials form
  const [email, setEmail] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string }>({});

  // Flow state
  const [phase, setPhase] = useState<'create' | 'verification'>('create');
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null);
  const [expiresIn, setExpiresIn] = useState<number | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  // Providers
  const [googleLoading, setGoogleLoading] = useState(false);
  const [microsoftLoading, setMicrosoftLoading] = useState(false);

  // ── Query-param surface (expired / error) ──────────────────────────────────

  useEffect(() => {
    if (searchParams.get('expired') === 'true') setSessionExpired(true);
    if (searchParams.get('error')) setSubmitError('Account creation failed. Please try again.');
  }, [searchParams]);

  // ── Already authenticated → bounce via the centralized AU-2 resolver
  //    (preserves explicit ?redirect= deep links, e.g. /join/*); never
  //    redirect when expired=true.
  useEffect(() => {
    if (!isLoading && isAuthenticated && user && searchParams.get('expired') !== 'true') {
      const dest = resolvePostAuthDestination(user, searchParams.get('redirect'));
      redirectWithPolicyCheck(router.replace.bind(router), dest);
    }
  }, [isLoading, isAuthenticated, user, router, searchParams]);

  if ((isLoading || isAuthenticated) && searchParams.get('expired') !== 'true') {
    return <CenteredSpinner />;
  }

  const goBackToCreate = () => {
    setPhase('create');
    setSubmitError(null);
  };

  // ── Submit — real Auth V2 register/begin (individual; password NOT sent) ───

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailErr = validateEmail(email);
    if (emailErr) {
      setFieldErrors({ email: emailErr });
      return;
    }
    setFieldErrors({});
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      // Real Auth V2 register/begin — the backend contract has NO password
      // field, so only account_type + email are transmitted.
      const res = await authServiceV2.registerBegin('individual', email.trim());
      setMaskedEmail(res.masked_email ?? email.trim());
      setExpiresIn(res.expires_in);
      setPhase('verification');
    } catch (err) {
      // Friendly message; machine-readable code preserved via getErrorMessage
      // (reads the V2 { code, detail } envelope without exposing stack traces).
      setSubmitError(getErrorMessage(err, 'Unable to create your account. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Providers — reuse the existing V1 OAuth URL flows (Safe per FI-A3.0) ───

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

  // ── Verification + completion — OTP, name collection, register/complete
  //    (RegisterVerification owns the OTP → complete → applySession flow) ─────

  if (phase === 'verification' && maskedEmail) {
    return (
      <RegisterVerification
        email={email.trim()}
        maskedEmail={maskedEmail}
        expiresIn={expiresIn}
        onBack={goBackToCreate}
      />
    );
  }

  // ── Create account phase ────────────────────────────────────────────────────

  return (
    <AuthenticationShell mode="split" footer={TERMS_FOOTER}>
      <AuthContent>
        <AuthPanel className="w-full">
          <AuthSection>
            {/* Headline */}
            <div className="flex flex-col gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Create account</h1>
              <p className="text-sm text-muted-foreground">Start scanning your attack surface in minutes.</p>
            </div>

            {/* Global messages */}
            {sessionExpired ? (
              <FormAlert variant="warning" title="Session expired">
                Your session ended. Please sign in again.
              </FormAlert>
            ) : null}
            {submitError ? (
              <FormAlert variant="error" title="Unable to create account">
                {submitError}
              </FormAlert>
            ) : null}

            {/* Create account form — email only (passwordless) */}
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
              <AccountTypeSelector
                value="individual"
                disabled={isSubmitting}
                onSelect={(type) => {
                  if (type === 'business') router.push('/register/business');
                }}
              />

              <BusinessEmailField
                id="register-email"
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
                  <LoadingButton type="submit" size="lg" fullWidth loading={isSubmitting} loadingLabel="Creating account…">
                    Create account
                  </LoadingButton>
                }
              />
            </form>

            <OrDivider />

            <div className="flex flex-col gap-3">
              <GoogleButton
                onClick={() => handleProviderOAuth('google', () => authService.getGoogleAuthUrl('PERSONAL'), setGoogleLoading)}
                disabled={googleLoading || isSubmitting}
                loading={googleLoading}
              />
              <MicrosoftButton
                onClick={() => handleProviderOAuth('microsoft', () => authService.getMicrosoftAuthUrl('PERSONAL'), setMicrosoftLoading)}
                disabled={microsoftLoading || isSubmitting}
                loading={microsoftLoading}
              />
              <GitHubButton disabled title="GitHub sign-in is not available yet." />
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

export default RegisterContent;
