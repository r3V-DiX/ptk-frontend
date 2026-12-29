'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

import { useAuth } from '@/contexts/auth-context';
import { authService } from '@/features/auth/services/auth.service';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { getErrorMessage, getErrorStatus } from '@/features/auth/utils/auth-errors';
import { redirectWithPolicyCheck } from '@/lib/auth/policyRedirect';
import { resolvePostAuthDestination } from '@/lib/auth/postAuthDestination';

import {
  AuthenticationShell,
  AuthContent,
  AuthPanel,
} from '@/features/auth/layouts';
import { GoogleButton, MicrosoftButton, GitHubButton } from '@/features/auth/components/providers';
import { FormAlert } from '@/features/auth/components/feedback';
import { LoadingButton } from '@/features/auth/components/buttons';
import { TurnstileWidget } from '@/components/security/TurnstileWidget';

import { CenteredSpinner, OrDivider, TERMS_FOOTER, validateEmail } from './RegisterShared';
import { RegisterVerification } from './RegisterVerification';
import { AccountTypeSelector } from './AccountTypeSelector';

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
  const [submitError, setSubmitError] = useState<string | null>(() =>
    searchParams.get('error') ? 'Account creation failed. Please try again.' : null,
  );
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetSignal, setTurnstileResetSignal] = useState(0);
  const sessionExpired = searchParams.get('expired') === 'true';
  const [justAuthenticated, setJustAuthenticated] = useState(false);

  // Providers
  const [googleLoading, setGoogleLoading] = useState(false);
  const [microsoftLoading, setMicrosoftLoading] = useState(false);

  // ── Already authenticated bounce ──────────────────────────────────────────
  // Skip stale auto-bounce when arriving with ?expired=true, but always redirect
  // once the user completes a fresh OTP registration (justAuthenticated).
  useEffect(() => {
    if (!isLoading && isAuthenticated && user && (justAuthenticated || searchParams.get('expired') !== 'true')) {
      const dest = resolvePostAuthDestination(user, searchParams.get('redirect'));
      redirectWithPolicyCheck(router.replace.bind(router), dest);
    }
  }, [isLoading, isAuthenticated, user, justAuthenticated, router, searchParams]);

  if ((isLoading || isAuthenticated) && (justAuthenticated || searchParams.get('expired') !== 'true')) {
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
    if (!turnstileToken) {
      setSubmitError('Please complete the security verification check before continuing.');
      return;
    }
    setFieldErrors({});
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const res = await authServiceV2.registerBegin('individual', email.trim(), turnstileToken);
      setMaskedEmail(res.masked_email ?? email.trim());
      setExpiresIn(res.expires_in);
      setPhase('verification');
    } catch (err) {
      const status = getErrorStatus(err);
      if (status >= 400 && status < 500 && status !== 429) {
        setTurnstileResetSignal((n) => n + 1);
      }
      setSubmitError(getErrorMessage(err, 'Unable to create your account. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Providers — OAuth URL flows ───────────────────────────────────────────
  const handleProviderOAuth = async (
    provider: 'google' | 'microsoft',
    getUrl: () => Promise<{ url: string; state?: string }>,
    setLoading: (v: boolean) => void,
  ) => {
    setLoading(true);
    setSubmitError(null);
    const redirect = searchParams.get('redirect');
    if (redirect) sessionStorage.setItem('ptk_oauth_redirect', redirect);
    sessionStorage.setItem('ptk_oauth_provider', provider);
    if (typeof window !== 'undefined') {
      const cb = `${window.location.origin}/auth/callback`;
      sessionStorage.setItem('ptk_oauth_redirect_uri', cb);
    }
    try {
      const res = await getUrl();
      if (res?.url) {
        if (res.state && typeof window !== 'undefined') {
          sessionStorage.setItem('ptk_oauth_state', res.state);
        }
        window.location.href = res.url;
      } else {
        setLoading(false);
        setSubmitError(`Unable to start ${provider === 'google' ? 'Google' : 'Microsoft'} sign-in.`);
      }
    } catch {
      setLoading(false);
      setSubmitError(`Unable to start ${provider === 'google' ? 'Google' : 'Microsoft'} sign-in. Please try again.`);
    }
  };

  // ── Verification step ─────────────────────────────────────────────────────
  if (phase === 'verification' && maskedEmail) {
    return (
      <RegisterVerification
        email={email.trim()}
        maskedEmail={maskedEmail}
        expiresIn={expiresIn}
        onBack={goBackToCreate}
        onVerified={() => setJustAuthenticated(true)}
      />
    );
  }

  // ── Create account phase ────────────────────────────────────────────────────
  return (
    <AuthenticationShell mode="split" footer={TERMS_FOOTER}>
      <AuthContent>
        <AuthPanel className="w-full">
          <div className="flex flex-col">
            {/* Header */}
            <div className="text-center mb-5">
              <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900">
                Set up your security workspace
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Create your account and start securing your targets in minutes.
              </p>
            </div>

            {/* Global message (single prioritized banner to avoid alert stacking) */}
            {submitError ? (
              <div className="mb-4">
                <FormAlert variant="error" title="Unable to create account">
                  {submitError}
                </FormAlert>
              </div>
            ) : sessionExpired ? (
              <div className="mb-4">
                <FormAlert variant="warning" title="Session expired">
                  Your session ended. Please sign in again.
                </FormAlert>
              </div>
            ) : null}

            {/* Create account form */}
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              <AccountTypeSelector
                value="individual"
                disabled={isSubmitting}
                onSelect={(type) => {
                  if (type === 'business') router.push('/register/business');
                }}
              />

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="register-email"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  id="register-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  spellCheck={false}
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((f) => ({ ...f, email: undefined }));
                  }}
                  disabled={isSubmitting}
                  className={`h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:outline-none focus:ring-4 focus:ring-indigo-500/10 ${
                    fieldErrors.email
                      ? 'border-red-500 focus:border-red-500'
                      : 'border-slate-200 focus:border-indigo-600'
                  }`}
                />
                {fieldErrors.email ? (
                  <p className="text-xs text-red-500 mt-0.5">{fieldErrors.email}</p>
                ) : (
                  <p className="text-xs text-slate-500 mt-0.5">
                    Use your email address to access your workspace.
                  </p>
                )}
              </div>

              <TurnstileWidget
                id="register-turnstile"
                action="register"
                theme="light"
                onTokenChange={setTurnstileToken}
                resetSignal={turnstileResetSignal}
              />

              <LoadingButton
                type="submit"
                size="lg"
                fullWidth
                loading={isSubmitting}
                loadingLabel="Continuing…"
                disabled={!turnstileToken || isSubmitting}
                className="mt-1 shadow-sm hover:shadow"
              >
                Continue
              </LoadingButton>
            </form>

            <OrDivider />

            <div className="flex flex-col gap-2.5">
              <GoogleButton
                onClick={() => handleProviderOAuth('google', () => authService.getGoogleAuthUrl('PERSONAL', typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined), setGoogleLoading)}
                disabled={googleLoading || isSubmitting}
                loading={googleLoading}
              />
              <MicrosoftButton
                onClick={() => handleProviderOAuth('microsoft', () => authService.getMicrosoftAuthUrl('PERSONAL', typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined), setMicrosoftLoading)}
                disabled={microsoftLoading || isSubmitting}
                loading={microsoftLoading}
              />
              <GitHubButton 
                disabled 
                title="GitHub sign-in is disabled." 
              />
            </div>

            <p className="text-center text-sm text-slate-600 mt-3">
              Already have an account?{' '}
              <Link
                href="/login"
                className="font-semibold text-indigo-600 hover:text-indigo-700 transition-colors hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </AuthPanel>
      </AuthContent>
    </AuthenticationShell>
  );
}

export default RegisterContent;
