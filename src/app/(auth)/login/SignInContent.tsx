'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Mail, Building2 } from 'lucide-react';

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
} from '@/features/auth/layouts';
import { GoogleButton, MicrosoftButton, GitHubButton } from '@/features/auth/components/providers';
import { FormAlert } from '@/features/auth/components/feedback';
import { ButtonSpinner } from '@/features/auth/components/loading';

import { CenteredSpinner, OrDivider, TERMS_FOOTER, validateEmail } from './SignInShared';
import { SignInVerification } from './SignInVerification';

export function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isLoading } = useAuth();

  // Credentials form
  const [email, setEmail] = useState(() => searchParams.get('email')?.trim() || '');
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

  // Providers loading state
  const [googleLoading, setGoogleLoading] = useState(false);
  const [microsoftLoading, setMicrosoftLoading] = useState(false);

  // ── Query-param surface ────────────────
  useEffect(() => {
    if (searchParams.get('expired') === 'true') setSessionExpired(true);
    if (searchParams.get('registered') === 'true') setSuccessMsg('Account created. Sign in to continue.');
    if (searchParams.get('error')) setSubmitError('Sign-in failed. Please try again.');
    const emailParam = searchParams.get('email');
    if (emailParam && emailParam.trim()) {
      setEmail(emailParam.trim());
    }
  }, [searchParams]);

  // ── Already authenticated bounce ───────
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
          message: 'This email is configured for SSO. Contact your administrator.',
        });
        return;
      }
      setSubmitError(res.message ?? 'Unable to sign in with this email.');
    } catch (err) {
      setSubmitError(getErrorMessage(err, 'Unable to sign in. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Providers OAuth ───────────────────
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

  // ── Verification step ─────────────────
  if (phase === 'verification' && maskedEmail) {
    return (
      <SignInVerification
        email={email.trim()}
        maskedEmail={maskedEmail}
        expiresIn={expiresIn}
        rememberMe={false}
        onBack={goBackToCredentials}
      />
    );
  }

  // ── Credentials phase ─────────────────
  return (
    <AuthenticationShell mode="split" footer={TERMS_FOOTER}>
      <AuthContent>
        <AuthPanel className="w-full">
          <div className="flex flex-col">
            <Link
              href="/"
              className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-indigo-600"
            >
              <span aria-hidden="true">←</span>
              Back to Home
            </Link>
            {/* Header */}
            <div className="text-center mb-6">
              <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900">
                Welcome back
              </h1>
              <p className="text-sm text-slate-500 mt-1.5">
                Sign in to your Pentoolkit workspace.
              </p>
            </div>

            {/* Global notification messages */}
            {sessionExpired && (
              <div className="mb-4">
                <FormAlert variant="warning" title="Session expired">
                  Your session ended. Please sign in again.
                </FormAlert>
              </div>
            )}
            {successMsg && (
              <div className="mb-4">
                <FormAlert variant="success">{successMsg}</FormAlert>
              </div>
            )}
            {notice && (
              <div className="mb-4">
                <FormAlert variant="info" title={notice.title}>
                  {notice.message}
                </FormAlert>
              </div>
            )}
            {submitError && (
              <div className="mb-4">
                <FormAlert variant="error" title="Unable to sign in">
                  {submitError}
                </FormAlert>
              </div>
            )}

            {/* Credentials form — Email only (passwordless) */}
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="signin-email"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  Business email
                </label>
                <input
                  id="signin-email"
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
                  className={`h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:outline-none focus:ring-4 focus:ring-indigo-500/10 ${fieldErrors.email
                      ? 'border-red-500 focus:border-red-500'
                      : 'border-slate-200 focus:border-indigo-600'
                    }`}
                />
                {fieldErrors.email ? (
                  <p className="text-xs text-red-500 mt-0.5">{fieldErrors.email}</p>
                ) : (
                  <p className="text-xs text-slate-400 mt-0.5">
                    Use your work email to access your workspace.
                  </p>
                )}
              </div>

              {/* Continue with email CTA */}
              <button
                id="signin-submit-btn"
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] active:bg-[#3730A3] text-white font-medium text-sm flex items-center justify-center gap-2 shadow-sm hover:shadow-md transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.99] mt-1"
              >
                {isSubmitting ? (
                  <ButtonSpinner size={16} />
                ) : (
                  <Mail size={16} className="text-white/90" />
                )}
                <span>Continue with email</span>
              </button>
            </form>

            {/* Divider */}
            <OrDivider />

            {/* Social / OAuth Providers */}
            <div className="flex flex-col gap-2.5">
              <GoogleButton
                onClick={() => handleProviderOAuth('google', () => authService.getGoogleAuthUrl(undefined, typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined), setGoogleLoading)}
                disabled={googleLoading || isSubmitting}
                loading={googleLoading}
              />
              <MicrosoftButton
                onClick={() => handleProviderOAuth('microsoft', () => authService.getMicrosoftAuthUrl(undefined, typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined), setMicrosoftLoading)}
                disabled={microsoftLoading || isSubmitting}
                loading={microsoftLoading}
              />
              <GitHubButton
                disabled
                title="GitHub sign-in is disabled."
              />
            </div>

            {/* Enterprise SSO Link (Disabled) */}
            <div className="pt-4 pb-2 text-center">
              <button
                type="button"
                disabled
                title="Enterprise SSO is currently disabled."
                className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 cursor-not-allowed opacity-60 transition-colors select-none"
              >
                <Building2 size={15} />
                <span>Use enterprise SSO</span>
              </button>
            </div>

            {/* Sign Up Link */}
            <p className="text-center text-sm text-slate-600 mt-2">
              New to Pentoolkit?{' '}
              <Link
                href="/register"
                className="font-semibold text-indigo-600 hover:text-indigo-700 transition-colors hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        </AuthPanel>
      </AuthContent>
    </AuthenticationShell>
  );
}

export default SignInContent;
