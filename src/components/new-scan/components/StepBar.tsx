'use client';
// Path: src/components/new-scan/components/StepBar.tsx
// Chunk 2: Modern Enterprise Workflow Stepper with connecting progress lines,
// accessible navigation, and clear step states (current, completed, upcoming).

import React from 'react';
import { Check } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

export interface StepBarProps {
  steps: string[];
  current: number;
  onStepClick: (stepIndex: number) => void;
  className?: string;
}

export function StepBar({
  steps,
  current,
  onStepClick,
  className = '',
}: StepBarProps) {
  return (
    <nav
      aria-label="Scan creation progress"
      className={cn('w-full select-none', className)}
    >
      <ol className="flex items-center w-full list-none p-0 m-0">
        {steps.map((label, i) => {
          const isCompleted = i < current;
          const isCurrent   = i === current;
          const isUpcoming  = i > current;
          const isClickable = isCompleted;
          const isLast      = i === steps.length - 1;

          return (
            <li
              key={label}
              className={cn(
                'flex items-center',
                isLast ? 'shrink-0' : 'flex-1 min-w-0'
              )}
            >
              {/* ── Step Button / Node ── */}
              <button
                type="button"
                disabled={!isClickable}
                onClick={() => isClickable && onStepClick(i)}
                aria-current={isCurrent ? 'step' : undefined}
                aria-disabled={!isClickable}
                aria-label={`Step ${i + 1}: ${label}${isCurrent ? ' (Current step)' : isCompleted ? ' (Completed, click to navigate back)' : ' (Upcoming)'}`}
                className={cn(
                  'group inline-flex items-center gap-2 sm:gap-2.5 rounded-lg py-1 px-1 transition-all duration-150 shrink-0 text-left',
                  isClickable
                    ? 'cursor-pointer hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2'
                    : isCurrent
                      ? 'cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2'
                      : 'cursor-default'
                )}
              >
                {/* Number / Check Circle (28–32px) */}
                <span
                  className={cn(
                    'flex size-7 sm:size-8 items-center justify-center rounded-full text-xs font-bold transition-all duration-150 shrink-0',
                    isCurrent
                      ? 'bg-primary text-white shadow-xs ring-2 ring-primary/25 ring-offset-1 ring-offset-background'
                      : isCompleted
                        ? 'bg-primary/15 text-primary border border-primary/30 group-hover:bg-primary/25 group-hover:border-primary/50'
                        : 'bg-surface-2 text-text-muted border border-border'
                  )}
                >
                  {isCompleted ? (
                    <Check size={13} weight="bold" className="text-primary" />
                  ) : (
                    <span>{i + 1}</span>
                  )}
                </span>

                {/* Step Label (13–14px) */}
                <span
                  className={cn(
                    'text-xs sm:text-[13px] md:text-sm transition-colors duration-150 whitespace-nowrap',
                    isCurrent
                      ? 'font-semibold text-text-primary'
                      : isCompleted
                        ? 'font-medium text-text-secondary group-hover:text-text-primary'
                        : 'font-normal text-text-muted'
                  )}
                >
                  {label}
                </span>
              </button>

              {/* ── Connecting Progress Line (between step nodes) ── */}
              {!isLast && (
                <div
                  aria-hidden="true"
                  className={cn(
                    'flex-1 h-[2px] mx-2 sm:mx-3 md:mx-4 transition-colors duration-200 rounded-full',
                    i < current
                      ? 'bg-primary'
                      : 'bg-border'
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default StepBar;
