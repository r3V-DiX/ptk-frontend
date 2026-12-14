'use client';

import React, { useRef, useState } from 'react';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { getErrorMessage } from '@/features/auth/utils/auth-errors';
import {
  AuthenticationShell,
  AuthContent,
  AuthPanel,
  AuthSection,
  AuthActions,
} from '@/features/auth/layouts';
import { OtpVerification } from '@/features/auth/components/otp';
import { LoadingButton } from '@/features/auth/components/buttons';
import { TurnstileWidget } from '@/components/security/TurnstileWidget';
import { SignupSteps } from './SignupSteps';
import { TERMS_FOOTER } from '../RegisterShared';

const OTP_LENGTH = 6;

export interface BusinessVerificationStepProps {
  email: string;
  maskedEmail: string;
  expiresIn?: number;
  onBack: () => void;
  onContinue: (code: string) => void;
}

export function BusinessVerificationStep({
  email,
  maskedEmail,
  expiresIn,
  onBack,
  onContinue,
}: BusinessVerificationStepProps) {
  const [effectiveMaskedEmail, setEffectiveMaskedEmail] = useState(maskedEmail);
  const [challengeExpiresIn, setChallengeExpiresIn] = useState<number | undefined>(expiresIn);
  const [challengeKey, setChallengeKey] = useState(0);
  const [isVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExpired, setIsExpired] = useState(false);
  const [resendConfirmation, setResendConfirmation] = useState<string | null>(null);
  const [enteredCode, setEnteredCode] = useState('');
  const [showResendChallenge, setShowResendChallenge] = useState(false);
  const [resendTurnstileReset, setResendTurnstileReset] = useState(0);
  const resendInFlightRef = useRef(false);

  const codeComplete = enteredCode.length === OTP_LENGTH;

  const executeResend = async (turnstileToken: string) => {
    if (!turnstileToken || resendInFlightRef.current) return;
    resendInFlightRef.current = true;
    setIsResending(true);
    setError(null);
    setIsExpired(false);
    setResendConfirmation(null);
    try {
      const res = await authServiceV2.registerBegin('business', email, turnstileToken);
      setEffectiveMaskedEmail(res.masked_email ?? email);
      setChallengeExpiresIn(res.expires_in);
      setResendConfirmation('A new code is on the way. Check your inbox.');
      setChallengeKey((k) => k + 1);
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
                resendSlot={
                  showResendChallenge ? (
                    <TurnstileWidget
                      id="business-resend-turnstile"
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

export default BusinessVerificationStep;
