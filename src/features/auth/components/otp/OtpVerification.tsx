'use client';
// src/features/auth/components/otp/OtpVerification.tsx
// FI-A4 Task 1 — the single reusable one-time-code control shared by Sign In
// and Create Account (the page supplies maskedEmail + an onComplete handler).
// No OTP logic is duplicated between flows.
//
// Subcomponent OtpDigitInputs manages individual digit boxes, auto-advance,
// backspace, arrows, and clipboard paste to keep file size under 200 lines.

import { useEffect, useId, useState, type FormEvent } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';

import { Button } from '@/features/auth/components/buttons';
import { FormAlert, InlineError } from '@/features/auth/components/feedback';
import { OtpDigitInputs } from './OtpDigitInputs';

export interface OtpVerificationProps {
  /** Where the code was sent — shown to the user and read by screen readers. */
  maskedEmail: string;
  /** Number of digit boxes (default 6). */
  length?: number;
  /** Persistent visible group name (default "Enter the one-time code"). */
  label?: string;
  /** Seconds the challenge stays valid. Drives the expiry countdown + auto-expiry. */
  expiresIn?: number;
  /** A verification attempt is in flight — locks the boxes, announces politely. */
  isSubmitting?: boolean;
  /** Hard-disabled state (no input allowed, no messages). */
  disabled?: boolean;
  /** Field-level error (invalid / expired code) — role="alert", clears the boxes. */
  error?: string | null;
  /** Marks the challenge as expired — locks the boxes and surfaces the alert. */
  isExpired?: boolean;
  /** Fired once when every box is filled (full 6-digit code). */
  onComplete: (code: string) => void;
  /** Fired with the current code on every change (e.g. to clear a stale error). */
  onChange?: (code: string) => void;
  /** Back action — returns to the credentials form. Renders a secondary button. */
  onBack?: () => void;
  /** Accessible label for the back button (default "Back"). */
  backLabel?: string;
  /** Re-issues the challenge (login/begin, register/begin…). */
  onResend?: () => void;
  /** The resend request is in flight. */
  isResending?: boolean;
  /** Cooldown seconds before resend re-enables (default 30). */
  resendCooldown?: number;
  /** Polite confirmation after a successful resend (page-held: a resend remounts
   *  this control via `key`, so the page passes the text back in). */
  resendConfirmation?: string | null;
  /** Optional inline slot rendered directly under the resend control (e.g. on-demand Turnstile check). */
  resendSlot?: React.ReactNode;
  /** Renders an explicit primary submit button inside a <form> (supports Enter & manual retry). */
  showSubmitButton?: boolean;
  /** Label for the submit button (default "Verify code"). */
  submitLabel?: string;
  /** Label shown on the submit button while submitting (default "Verifying…"). */
  submittingLabel?: string;
}

const DEFAULT_LENGTH = 6;
const DEFAULT_RESEND_COOLDOWN = 30;

function formatRemaining(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function OtpVerification({
  maskedEmail,
  length = DEFAULT_LENGTH,
  label = 'Enter the one-time code',
  expiresIn,
  isSubmitting = false,
  disabled = false,
  error = null,
  isExpired = false,
  onComplete,
  onChange,
  onBack,
  backLabel = 'Back',
  onResend,
  isResending = false,
  resendCooldown = DEFAULT_RESEND_COOLDOWN,
  resendConfirmation = null,
  resendSlot = null,
  showSubmitButton = false,
  submitLabel = 'Verify code',
  submittingLabel = 'Verifying…',
}: OtpVerificationProps) {
  const baseId = useId();
  const labelId = `${baseId}-label`;
  const hintId = `${baseId}-hint`;
  const errorId = `${baseId}-error`;

  const [digits, setDigits] = useState<string[]>(() => Array.from({ length }, () => ''));
  const [cooldown, setCooldown] = useState(resendCooldown);
  const [remaining, setRemaining] = useState<number | null>(expiresIn ?? null);

  const expired = isExpired || (remaining !== null && remaining <= 0);
  const locked = disabled || isSubmitting || expired || isResending;
  const isComplete = digits.length === length && digits.every((d) => /^\d$/.test(d));

  // ── Resend cooldown countdown ─────────────────────────────────────────────
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // ── Challenge expiry countdown ────────────────────────────────────────────
  useEffect(() => {
    if (remaining === null || remaining <= 0) return;
    const t = setTimeout(() => {
      setRemaining((r) => (r === null ? null : Math.max(0, r - 1)));
    }, 1000);
    return () => clearTimeout(t);
  }, [remaining]);

  // ── Track failed attempts & clear boxes only on expiry ───────────────────
  const [prevError, setPrevError] = useState<string | null>(error);
  const [prevExpired, setPrevExpired] = useState(expired);
  const [hasFailedAttempt, setHasFailedAttempt] = useState(false);
  if (error !== prevError || expired !== prevExpired) {
    setPrevError(error);
    setPrevExpired(expired);
    if (error) {
      setHasFailedAttempt(true);
    }
    if (expired) {
      setDigits(Array.from({ length }, () => ''));
    }
  }

  const handleDigitsChange = (next: string[]) => {
    setDigits(next);
    onChange?.(next.join(''));
  };

  const handleResendClick = () => {
    if (disabled || isSubmitting || isResending || cooldown > 0) return;
    setCooldown(resendCooldown);
    setHasFailedAttempt(false);
    setDigits(Array.from({ length }, () => ''));
    onResend?.();
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (locked || !isComplete) return;
    onComplete(digits.join(''));
  };

  const content = (
    <>
      {/* Group — accessible name + instructions (what / where) */}
      <div role="group" aria-labelledby={labelId} aria-describedby={error ? errorId : hintId}>
        <span id={labelId} className="text-[var(--text-xs)] font-medium text-secondary-foreground">
          {label}
        </span>
        <p id={hintId} className="mt-1 text-sm text-muted-foreground">
          Enter the {length}-digit code sent to{' '}
          <strong className="font-semibold text-foreground break-all">{maskedEmail}</strong>. The code expires shortly.
        </p>

        <OtpDigitInputs
          baseId={baseId}
          length={length}
          digits={digits}
          locked={locked}
          autoSubmit={!hasFailedAttempt}
          error={error}
          errorId={errorId}
          onChange={handleDigitsChange}
          onComplete={onComplete}
        />
      </div>

      {/* Verifying… — polite loading announcement */}
      {isSubmitting ? (
        showSubmitButton ? (
          <span role="status" aria-live="polite" className="sr-only">
            Verifying your code…
          </span>
        ) : (
          <p role="status" aria-live="polite" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />
            Verifying your code…
          </p>
        )
      ) : null}

      {/* Expiry countdown */}
      {!isSubmitting && !expired && remaining !== null ? (
        <p role="status" aria-live="polite" className="text-xs text-muted-foreground">
          Code expires in {formatRemaining(remaining)}.
        </p>
      ) : null}

      {/* Expired state */}
      {expired ? (
        <FormAlert variant="warning" title="Code expired">
          This code is no longer valid. Request a new one below.
        </FormAlert>
      ) : null}

      {/* Invalid-code error — assertive */}
      {error && !expired ? <InlineError id={errorId}>{error}</InlineError> : null}

      {/* Resend — disabled during the cooldown, with the wait time announced */}
      <div className="flex items-center gap-2">
        {cooldown > 0 ? (
          <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
            You can request a new code in {cooldown}s.
          </p>
        ) : (
          <button
            type="button"
            onClick={handleResendClick}
            disabled={disabled || isSubmitting || isResending}
            className="cursor-pointer text-sm font-medium text-[var(--accent-primary-text)] transition-colors hover:underline disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isResending ? 'Sending…' : 'Resend code'}
          </button>
        )}
      </div>

      {/* Resend success confirmation */}
      {resendConfirmation ? (
        <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
          {resendConfirmation}
        </p>
      ) : null}

      {/* Optional on-demand resend verification slot */}
      {resendSlot ? <div className="pt-1">{resendSlot}</div> : null}

      {/* Primary submit + Back actions */}
      {showSubmitButton || onBack ? (
        <div className="flex flex-col gap-3">
          {showSubmitButton ? (
            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={isSubmitting}
              disabled={disabled || expired || isResending || !isComplete}
            >
              {isSubmitting ? submittingLabel : submitLabel}
            </Button>
          ) : null}
          {onBack ? (
            <Button
              variant="secondary"
              size={showSubmitButton ? 'lg' : 'md'}
              fullWidth={showSubmitButton}
              icon={ArrowLeft}
              onClick={onBack}
              disabled={isSubmitting || isResending}
            >
              {backLabel}
            </Button>
          ) : null}
        </div>
      ) : null}
    </>
  );

  if (showSubmitButton) {
    return (
      <form noValidate onSubmit={handleSubmit} className="flex w-full flex-col gap-4">
        {content}
      </form>
    );
  }

  return <div className="flex w-full flex-col gap-4">{content}</div>;
}

export default OtpVerification;
