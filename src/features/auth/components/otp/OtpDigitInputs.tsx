'use client';

import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';
import { OTP_INPUT_CLASS } from '@/features/auth/components/forms';

const OTP_ERROR_CLASS = 'border-[var(--sev-critical-border)]';

export interface OtpDigitInputsProps {
  baseId: string;
  length: number;
  digits: string[];
  locked: boolean;
  autoSubmit?: boolean;
  error?: string | null;
  errorId: string;
  onChange: (digits: string[]) => void;
  onComplete: (code: string) => void;
}

export function OtpDigitInputs({
  baseId,
  length,
  digits,
  locked,
  autoSubmit = true,
  error,
  errorId,
  onChange,
  onComplete,
}: OtpDigitInputsProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const digitsRef = useRef<string[]>(digits);
  const completedRef = useRef(false);

  useEffect(() => {
    digitsRef.current = digits;
    if (!digits.every((d) => d !== '')) completedRef.current = false;
  }, [digits]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (error) inputRefs.current[0]?.focus();
  }, [error]);

  const focusInput = (index: number) => {
    const el = inputRefs.current[index];
    if (!el) return;
    el.focus();
    el.select();
  };

  const applyValue = (value: string, fromIndex: number, isPaste = false) => {
    if (locked) return;
    let allDigits = value.replace(/\D/g, '');
    if (!allDigits) return;

    const prevDigit = digitsRef.current[fromIndex];
    let chars: string[];
    if (!isPaste && prevDigit && allDigits.length === 2) {
      // Single-box overwrite guard: if a filled box receives a 2-digit value
      // from typing (cursor before or after the existing digit), keep only the
      // newly typed digit instead of spilling into the next box.
      const newDigit =
        allDigits[0] === prevDigit
          ? allDigits[1]
          : allDigits[1] === prevDigit
            ? allDigits[0]
            : allDigits[1];
      chars = [newDigit];
    } else {
      // Browser autofill / context-menu paste into box 0 may append/prepend to prevDigit
      if (!isPaste && fromIndex === 0 && prevDigit && allDigits.length === length + 1) {
        if (allDigits.startsWith(prevDigit)) {
          allDigits = allDigits.slice(1);
        } else if (allDigits.endsWith(prevDigit)) {
          allDigits = allDigits.slice(0, -1);
        }
      }
      chars = allDigits.split('').slice(0, length - fromIndex);
    }

    const next = [...digitsRef.current];
    chars.forEach((c, i) => {
      next[fromIndex + i] = c;
    });
    digitsRef.current = next;
    onChange(next);
    const filled = next.every((d) => d !== '');
    if (filled) {
      focusInput(length - 1);
      if (isPaste || (autoSubmit && !completedRef.current)) {
        completedRef.current = true;
        onComplete(next.join(''));
      }
    } else {
      completedRef.current = false;
      const firstEmpty = next.findIndex((d) => d === '');
      focusInput(firstEmpty === -1 ? length - 1 : firstEmpty);
    }
  };

  const handleChange = (index: number) => (e: React.ChangeEvent<HTMLInputElement>) => {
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
        onChange(next);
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
    const raw = e.clipboardData.getData('text');
    const exactMatch = raw.match(new RegExp(`\\b\\d{${length}}\\b`));
    const chars = exactMatch ? exactMatch[0] : raw.replace(/\D/g, '').slice(0, length);
    if (chars.length > 0) applyValue(chars, 0, true);
  };

  return (
    <div className="mt-3 flex items-center justify-between sm:justify-start gap-1.5 sm:gap-2 max-w-full">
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
            maxLength={i === 0 ? 16 : 1}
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
            className={cn(
              OTP_INPUT_CLASS,
              'w-9 h-11 sm:w-11 sm:h-12 text-base sm:text-lg shrink-0',
              error && OTP_ERROR_CLASS,
            )}
          />
        );
      })}
    </div>
  );
}

export default OtpDigitInputs;
