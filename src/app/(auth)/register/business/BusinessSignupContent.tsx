'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import { useAuth } from '@/contexts/auth-context';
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
} from '@/features/auth/layouts';
import { LoadingButton } from '@/features/auth/components/buttons';
import { FormAlert } from '@/features/auth/components/feedback';
import { TurnstileWidget } from '@/components/security/TurnstileWidget';

import { CenteredSpinner, TERMS_FOOTER, validateBusinessEmail } from '../RegisterShared';
import { AccountTypeSelector } from '../AccountTypeSelector';
import { BusinessSignupProfile } from './BusinessSignupProfile';
import { BusinessVerificationStep } from './BusinessVerificationStep';
import { BusinessSocialSection } from './BusinessSocialSection';
import { SignupSteps } from './SignupSteps';

type Phase = 'entry' | 'verification' | 'profile';

export function BusinessSignupContent() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, refreshUser } = useAuth();

  const [phase, setPhase] = useState<Phase>('entry');
  const [email, setEmail] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string }>({});
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null);
  const [expiresIn, setExpiresIn] = useState<number | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [enteredCode, setEnteredCode] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetSignal, setTurnstileResetSignal] = useState(0);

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
    if (!turnstileToken) {
      setSubmitError('Please complete the security verification check before continuing.');
      return;
    }
    setFieldErrors({});
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const res = await authServiceV2.registerBegin('business', email.trim(), turnstileToken);
      setMaskedEmail(res.masked_email ?? email.trim());
      setExpiresIn(res.expires_in);
      setPhase('verification');
    } catch (err) {
      const code = getErrorCode(err);
      const status = getErrorStatus(err);
      const requestId = getErrorRequestId(err);
      if (status >= 400 && status < 500 && status !== 429) {
        setTurnstileResetSignal((n) => n + 1);
      }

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
      <BusinessVerificationStep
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
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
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
                  <p className="text-xs text-slate-500 mt-0.5">
                    Use your company email to create and manage your workspace.
                  </p>
                )}
              </div>

              <TurnstileWidget
                id="business-register-turnstile"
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

            <BusinessSocialSection
              isSubmitting={isSubmitting}
              onError={setSubmitError}
            />

            {/* Already have account */}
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

export default BusinessSignupContent;
