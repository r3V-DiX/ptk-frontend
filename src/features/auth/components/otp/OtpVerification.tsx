'use client';
// src/features/auth/components/otp/OtpVerification.tsx
// FI-A4 Task 1 — the single reusable one-time-code control shared by Sign In
// and Create Account (the page supplies maskedEmail + an onComplete handler).
// No OTP logic is duplicated between flows.
//
// Behaviour: 6 digit boxes (length prop), auto-advance/backspace/arrows/Home/
// End/paste/autofill, numeric-only input, single-fire completion, states
// (isSubmitting/disabled/error/expired), resend with live cooldown,
// masked-email display, back action.
//
// A11y (FI-A4 Task 2): role="group"+aria-labelledby, per-box aria-label
// "Digit N of 6", inputMode=numeric, one-time-code autocomplete (box 0),
// InlineError role="alert", polite statuses (verifying / expiry / cooldown /
// resend confirmation), real <button> resend.

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';

import { cn } from '@/lib/cn';
import { OTP_INPUT_CLASS } from '@/features/auth/components/forms';
import { Button } from '@/features/auth/components/buttons';
import { FormAlert, InlineError } from '@/features/auth/components/feedback';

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
}

const DEFAULT_LENGTH = 6;
const DEFAULT_RESEND_COOLDOWN = 30;

/** Border override for the error state (--sev-critical), kept local to the control. */
const OTP_ERROR_CLASS = 'border-[var(--sev-critical-border)]';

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
}: OtpVerificationProps) {
  const baseId = useId();
  const labelId = `${baseId}-label`;
  const hintId = `${baseId}-hint`;
  const errorId = `${baseId}-error`;

  const [digits, setDigits] = useState<string[]>(() => Array.from({ length }, () => ''));
  const [cooldown, setCooldown] = useState(resendCooldown);
  const [remaining, setRemaining] = useState<number | null>(expiresIn ?? null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const digitsRef = useRef<string[]>(digits);
  const completedRef = useRef(false);

  const expired = isExpired || (remaining !== null && remaining <= 0);
  const locked = disabled || isSubmitting || expired || isResending;

  const commitDigits = (next: string[]) => setDigits(next);

  // Mirror `digits` into a ref for synchronous handler reads (refs may not be
  // written during render); also releases the completion latch when incomplete.
  useEffect(() => {
    digitsRef.current = digits;
    if (!digits.every((d) => d !== '')) completedRef.current = false;
  }, [digits]);

  // ── Resend cooldown countdown (how long to wait before resending) ───────────

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // ── Challenge expiry countdown (pure decrement — no wall-clock; the backend
  //    enforces real expiry and a resend remounts via the page's `key`) ───────
  useEffect(() => {
    if (remaining === null || remaining <= 0) return;
    const t = setTimeout(() => {
      setRemaining((r) => (r === null ? null : Math.max(0, r - 1)));
    }, 1000);
    return () => clearTimeout(t);
  }, [remaining]);

  // ── Auto-focus the first box on mount ───────────────────────────────────────

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // ── Clear the boxes the moment an invalid/expired code arrives ──────────────

  // setState during render (the documented alternative to the discouraged
  // setState-in-effect) so the retry starts from empty boxes. The digits ref is
  // synced by the effect above; only the rendered state is touched here.
  const [prevError, setPrevError] = useState<string | null>(error);
  const [prevExpired, setPrevExpired] = useState(expired);
  if (error !== prevError || expired !== prevExpired) {
    setPrevError(error);
    setPrevExpired(expired);
    if (error || expired) {
      setDigits(Array.from({ length }, () => ''));
    }
  }

  // Refocus the first (now-cleared) box when a code is rejected.
  useEffect(() => {
    if (error) inputRefs.current[0]?.focus();
  }, [error]);

  const focusInput = (index: number) => {
    const el = inputRefs.current[index];
    if (!el) return;
    el.focus();
    el.select();
  };

  /** Distribute a digit string starting at `fromIndex`, then detect completion. */
  const applyValue = (value: string, fromIndex: number) => {
    if (locked) return;
    const chars = value.replace(/\D/g, '').split('').slice(0, length - fromIndex);
    if (chars.length === 0) return;
    const next = [...digitsRef.current];
    chars.forEach((c, i) => {
      next[fromIndex + i] = c;
    });
    commitDigits(next);
    const code = next.join('');
    onChange?.(code);
    const filled = next.every((d) => d !== '');
    if (filled) {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete(code);
      }
    } else {
      completedRef.current = false;
      const firstEmpty = next.findIndex((d) => d === '');
      focusInput(firstEmpty === -1 ? length - 1 : firstEmpty);
    }
  };

  const handleChange = (index: number) => (e: React.ChangeEvent<HTMLInputElement>) => {
    // maxLength caps manual input at one digit; multi-digit values (autofill)
    // are distributed across the remaining boxes.
    applyValue(e.target.value, index);
  };

  const handleKeyDown = (index: number) => (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (locked) return;
    const current = digitsRef.current;
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (current[index]) {
        const next = [...current];
        next[index] = '';
        commitDigits(next);
        onChange?.(next.join(''));
        completedRef.current = false;
      } else if (index > 0) {
        focusInput(index - 1);
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (index > 0) focusInput(index - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (index < length - 1) focusInput(index + 1);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
    } else if (e.key === 'Home') {
      e.preventDefault();
      focusInput(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      focusInput(length - 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const chars = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (chars.length > 0) applyValue(chars, 0);
  };

  const handleResendClick = () => {
    if (disabled || isSubmitting || isResending || cooldown > 0) return;
    setCooldown(resendCooldown);
    commitDigits(Array.from({ length }, () => ''));
    completedRef.current = false;
    onResend?.();
  };

  return (
    <div className="flex w-full flex-col gap-4">
      {/* Group — accessible name + instructions (what / where) */}
      <div role="group" aria-labelledby={labelId} aria-describedby={error ? errorId : hintId}>
        <span id={labelId} className="text-[var(--text-xs)] font-medium text-secondary-foreground">
          {label}
        </span>
        <p id={hintId} className="mt-1 text-sm text-muted-foreground">
          Enter the {length}-digit code sent to{' '}
          <strong className="font-semibold text-foreground">{maskedEmail}</strong>. The code expires shortly.
        </p>

        <div className="mt-3 flex items-center gap-2">
          {digits.map((digit, i) => {
            const isLast = i === length - 1;
            return (
              <input
                key={i}
                ref={(el) => {
                  inputRefs.current[i] = el;
                }}
                id={`${baseId}-digit-${i}`}
                type="text"
                inputMode="numeric"
                autoComplete={i === 0 ? 'one-time-code' : 'off'}
                pattern="[0-9]*"
                maxLength={1}
                enterKeyHint={isLast ? 'done' : 'next'}
                value={digit}
                aria-label={`Digit ${i + 1} of ${length}`}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                disabled={locked}
                onChange={handleChange(i)}
                onKeyDown={handleKeyDown(i)}
                onPaste={handlePaste}
                onFocus={(e) => e.target.select()}
                className={cn(OTP_INPUT_CLASS, error && OTP_ERROR_CLASS)}
              />
            );
          })}
        </div>
      </div>

      {/* Verifying… — polite loading announcement */}
      {isSubmitting ? (
        <p role="status" aria-live="polite" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />
          Verifying your code…
        </p>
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

      {/* Resend success confirmation — polite, announced (page-held text) */}
      {resendConfirmation ? (
        <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
          {resendConfirmation}
        </p>
      ) : null}

      {/* Back action */}
      {onBack ? (
        <div>
          <Button variant="secondary" icon={ArrowLeft} onClick={onBack} disabled={isSubmitting || isResending}>
            {backLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export default OtpVerification;
