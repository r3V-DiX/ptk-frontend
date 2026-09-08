'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Building2 } from 'lucide-react';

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
import { OtpVerification } from '@/features/auth/components/otp';
import { LoadingButton } from '@/features/auth/components/buttons';
import { GoogleButton, MicrosoftButton, GitHubButton } from '@/features/auth/components/providers';
import { FormAlert } from '@/features/auth/components/feedback';
import { ButtonSpinner } from '@/features/auth/components/loading';

import { CenteredSpinner, OrDivider, TERMS_FOOTER, validateBusinessEmail } from '../RegisterShared';
import { AccountTypeSelector } from '../AccountTypeSelector';
import { BusinessSignupProfile } from './BusinessSignupProfile';
import { SignupSteps } from './SignupSteps';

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
  const [enteredCode, setEnteredCode] = useState('');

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
        setSubmitError(`Unable to start ${provider} signup. Please try again.`);
      }
    } catch (err) {
      setLoading(false);
      setSubmitError(getErrorMessage(err, `Unable to start ${provider} signup. Please try again.`));
    }
  };

  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      const dest = resolvePostAuthDestination(user);
      redirectWithPolicyCheck(router.replace.bind(router), dest);
    }
  }, [isLoading, isAuthenticated, user, router]);

  if (isLoading || isAuthenticated) return <CenteredSpinner />;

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
      const res = await authServiceV2.registerBegin('business', email.trim());
      setMaskedEmail(res.masked_email ?? email.trim());
      setExpiresIn(res.expires_in);
      setPhase('verification');
    } catch (err) {
      const code = getErrorCode(err);
      const status = getErrorStatus(err);
      const requestId = getErrorRequestId(err);

      if (code === V2ErrorCodes.PUBLIC_EMAIL_REJECTED || code === V2ErrorCodes.INVALID_EMAIL) {
        setFieldErrors({ email: getErrorMessage(err, 'Use your work email address.') });
        setSubmitError(null);
      } else if (code === 'NETWORK_ERROR' || status === 0) {
        setSubmitError("We couldn't complete registration right now. Please try again in a moment.");
      } else if (status >= 500) {
        setSubmitError('We could not start your workspace setup. Please try again in a moment.');
      } else {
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

  return (
    <AuthenticationShell mode="split" footer={TERMS_FOOTER}>
      <AuthContent>
        <AuthPanel className="w-full">
          <div className="flex flex-col">
            <SignupSteps current={1} />

            {/* Headline */}
            <div className="text-center mb-5">
              <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900">
                Set up your security workspace
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Create your organization account and start securing your team in minutes.
              </p>
            </div>

            {submitError && (
              <div className="mb-4">
                <FormAlert variant="error" title="Unable to continue" className="auth-fade-in">
                  {submitError}
                </FormAlert>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              <AccountTypeSelector
                value="business"
                disabled={isSubmitting}
                onSelect={(type) => {
                  if (type === 'individual') router.push('/register');
                }}
              />

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="business-email"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  Business email <span className="text-red-500">*</span>
                </label>
                <input
                  id="business-email"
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
                  <p className="text-xs text-slate-400 mt-0.5">
                    Use your company email to create and manage your workspace.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] active:bg-[#3730A3] text-white font-medium text-sm flex items-center justify-center gap-2 shadow-sm hover:shadow-md transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.99] mt-1"
              >
                {isSubmitting ? (
                  <ButtonSpinner size={16} />
                ) : (
                  <span>Continue</span>
                )}
              </button>
            </form>

            <OrDivider />

            <div className="flex flex-col gap-2.5">
              <GoogleButton
                onClick={() => handleProviderOAuth('google', () => authService.getGoogleAuthUrl('BUSINESS', typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined), setGoogleLoading)}
                disabled={googleLoading || isSubmitting}
                loading={googleLoading}
              />
              <MicrosoftButton
                onClick={() => handleProviderOAuth('microsoft', () => authService.getMicrosoftAuthUrl('BUSINESS', typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined), setMicrosoftLoading)}
                disabled={microsoftLoading || isSubmitting}
                loading={microsoftLoading}
              />
              <GitHubButton 
                disabled
                title="GitHub sign-in is disabled."
              />
            </div>

            {/* Need SSO prompt */}
            <div className="pt-4 pb-1 text-center text-xs text-slate-600 flex items-center justify-center gap-1.5">
              <Building2 size={13} className="text-slate-400" />
              <span>Need SSO for your organization?</span>
              <a
                href="mailto:sales@pentoolkit.com?subject=Enterprise%20SSO%20Inquiry"
                className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
              >
                Contact sales
              </a>
            </div>

            {/* Already have account */}
            <p className="text-center text-sm text-slate-600 mt-2">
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
  onContinue: (code: string) => void;
}) {
  const [effectiveMaskedEmail, setEffectiveMaskedEmail] = useState(maskedEmail);
  const [challengeExpiresIn, setChallengeExpiresIn] = useState<number | undefined>(expiresIn);
  const [challengeKey, setChallengeKey] = useState(0);
  const [isVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExpired, setIsExpired] = useState(false);
  const [resendConfirmation, setResendConfirmation] = useState<string | null>(null);
  const [enteredCode, setEnteredCode] = useState('');

  const codeComplete = enteredCode.length === OTP_LENGTH;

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
      setChallengeKey((k) => k + 1);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to resend the code. Please try again.'));
    } finally {
      setIsResending(false);
    }
  };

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
