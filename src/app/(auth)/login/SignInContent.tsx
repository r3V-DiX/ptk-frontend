'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Mail } from 'lucide-react';

import { useAuth } from '@/contexts/auth-context';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { getErrorMessage } from '@/features/auth/utils/auth-errors';
import { redirectWithPolicyCheck } from '@/lib/auth/policyRedirect';
import { resolvePostAuthDestination } from '@/lib/auth/postAuthDestination';

import {
  AuthenticationShell,
  AuthContent,
  AuthPanel,
} from '@/features/auth/layouts';
import { LoadingButton } from '@/features/auth/components/buttons';
import { FormAlert } from '@/features/auth/components/feedback';

import { CenteredSpinner, TERMS_FOOTER, validateEmail } from './SignInShared';
import { SignInVerification } from './SignInVerification';
import { SignInSocialSection } from './SignInSocialSection';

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
  // Set once a code is accepted here, so ?expired=true stops blocking the redirect.
  const [signedIn, setSignedIn] = useState(false);
  const ignoreExistingUser = searchParams.get('expired') === 'true' && !signedIn;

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
    if (!isLoading && isAuthenticated && user && !ignoreExistingUser) {
      const dest = resolvePostAuthDestination(user, searchParams.get('redirect'));
      redirectWithPolicyCheck(router.replace.bind(router), dest);
    }
  }, [isLoading, isAuthenticated, user, router, searchParams, ignoreExistingUser]);

  if ((isLoading || isAuthenticated) && !ignoreExistingUser) {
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

  // ── Verification step ─────────────────
  if (phase === 'verification' && maskedEmail) {
    return (
      <SignInVerification
        email={email.trim()}
        maskedEmail={maskedEmail}
        expiresIn={expiresIn}
        rememberMe={false}
        onBack={goBackToCredentials}
        onSignedIn={() => setSignedIn(true)}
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
              className="mb-5 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-500 transition-colors hover:text-indigo-600"
            >
              <span aria-hidden="true">←</span>
              Back to Home
            </Link>

            {/* Header */}
            <div className="text-center mb-5 sm:mb-6">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Welcome back
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 sm:mt-1.5">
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
                    Use your work email to access your workspace.
                  </p>
                )}
              </div>

              {/* Continue with email CTA using canonical LoadingButton */}
              <LoadingButton
                id="signin-submit-btn"
                type="submit"
                size="lg"
                fullWidth
                loading={isSubmitting}
                loadingLabel="Continuing…"
                icon={Mail}
                className="mt-1 shadow-sm hover:shadow"
              >
                Continue with email
              </LoadingButton>
            </form>

            {/* Social / OAuth Providers & SSO Section */}
            <SignInSocialSection
              isSubmitting={isSubmitting}
              onError={setSubmitError}
            />

            {/* Sign Up Link */}
            <p className="text-center text-sm text-slate-600 mt-3">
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
