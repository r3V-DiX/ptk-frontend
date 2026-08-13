'use client';
// src/app/(auth)/register/business/SignupSteps.tsx
// FI-A5.1B Part3 (Task 15) — subtle 3-step progress indicator for the business
// signup flow: 1. Work email → 2. Verify → 3. Organization.
//
// Design intent: orient the user without feeling like a checkout wizard.
// Compact 24px markers, thin connectors, small labels; accent is reserved for
// the active step, completed steps get a quiet filled check. Theme-aware
// (tokens only) and reduced-motion safe (static — no animation).
//
// A11y: <nav aria-label> wrapping an <ol>; the active <li> carries
// aria-current="step"; every step carries a visually-hidden "Step N of 3"
// ordinal so screen readers announce position, not just the label.

import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

export const SIGNUP_STEPS = ['Work email', 'Verify', 'Profile'] as const;
export type SignupStepIndex = 1 | 2 | 3;

export function SignupSteps({ current }: { current: SignupStepIndex }) {
  return (
    <nav aria-label="Signup progress" className="flex w-full items-center">
      <ol className="flex w-full items-start">
        {SIGNUP_STEPS.map((label, i) => {
          const step = (i + 1) as SignupStepIndex;
          const isComplete = step < current;
          const isCurrent = step === current;
          const hasLeft = i > 0;
          const hasRight = i < SIGNUP_STEPS.length - 1;
          return (
            <li
              key={label}
              className="flex flex-1 flex-col items-center"
              aria-current={isCurrent ? 'step' : undefined}
            >
              {/* Marker row — connectors sit on the marker's vertical level */}
              <span className="flex w-full items-center">
                {hasLeft ? (
                  <span
                    aria-hidden="true"
                    className={cn('h-px flex-1', step <= current ? 'bg-[var(--accent-border)]' : 'bg-[var(--border-default)]')}
                  />
                ) : null}
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                    isCurrent && 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] text-foreground',
                    isComplete && 'border-transparent bg-[var(--accent-primary)] text-primary-foreground',
                    !isCurrent && !isComplete && 'border-[var(--border-strong)] text-muted-foreground',
                  )}
                >
                  {isComplete ? (
                    <Check aria-hidden="true" size={12} strokeWidth={3} />
                  ) : (
                    <span aria-hidden="true">{step}</span>
                  )}
                </span>
                {hasRight ? (
                  <span
                    aria-hidden="true"
                    className={cn('h-px flex-1', step < current ? 'bg-[var(--accent-border)]' : 'bg-[var(--border-default)]')}
                  />
                ) : null}
              </span>
              <span className={cn('mt-1.5 text-xs', isCurrent ? 'font-medium text-foreground' : 'text-muted-foreground')}>
                <span className="sr-only">
                  Step {step} of {SIGNUP_STEPS.length},{' '}
                </span>
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default SignupSteps;
