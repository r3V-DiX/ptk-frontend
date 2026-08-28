'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

export const SIGNUP_STEPS = ['Work email', 'Verify', 'Profile'] as const;
export type SignupStepIndex = 1 | 2 | 3;

export function SignupSteps({ current }: { current: SignupStepIndex }) {
  return (
    <nav aria-label="Signup progress" className="w-full mb-6">
      <ol className="flex items-center justify-between w-full relative">
        {SIGNUP_STEPS.map((label, i) => {
          const step = (i + 1) as SignupStepIndex;
          const isComplete = step < current;
          const isCurrent = step === current;
          const isLast = i === SIGNUP_STEPS.length - 1;

          return (
            <li
              key={label}
              className="flex flex-col items-center relative flex-1"
              aria-current={isCurrent ? 'step' : undefined}
            >
              {/* Connecting line to next step */}
              {!isLast && (
                <div 
                  className={cn(
                    'absolute top-3.5 left-1/2 w-full h-[1.5px] -z-0',
                    isComplete ? 'bg-indigo-600' : 'bg-slate-200'
                  )} 
                />
              )}

              {/* Step Circle Badge */}
              <div
                className={cn(
                  'relative z-10 flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold bg-white transition-all',
                  isCurrent && 'border-2 border-indigo-600 text-indigo-600 ring-4 ring-indigo-50',
                  isComplete && 'border-2 border-indigo-600 bg-indigo-600 text-white',
                  !isCurrent && !isComplete && 'border border-slate-300 text-slate-400',
                )}
              >
                {isComplete ? (
                  <Check size={12} strokeWidth={3} />
                ) : (
                  <span>{step}</span>
                )}
              </div>

              {/* Step label */}
              <span
                className={cn(
                  'mt-1.5 text-[11px] font-medium transition-colors',
                  isCurrent ? 'text-slate-900 font-semibold' : 'text-slate-400'
                )}
              >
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
