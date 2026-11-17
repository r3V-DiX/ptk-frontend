// Path: src/components/new-scan/components/StepBar.tsx
// Authoritative Pentoolkit V2 Workflow Stepper with Step Subtitles

'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface StepBarProps {
  steps: string[];
  current: number;
  onStepClick: (stepIndex: number) => void;
  className?: string;
}

const STEP_SUBTITLES: Record<string, string> = {
  'Target': 'Define scope',
  'Target Scope': 'Define scope',
  'Recurrence': 'Schedule & recurrence',
  'Scan Profile': 'Choose assessment depth',
  'Tool Pipeline': 'Configure tools',
  'Review & Launch': 'Confirm and start',
};

export function StepBar({
  steps,
  current,
  onStepClick,
  className = '',
}: StepBarProps) {
  return (
    <nav
      aria-label="Scan creation workflow progress"
      className={cn('w-full select-none', className)}
    >
      <ol className="flex items-center w-full list-none p-0 m-0">
        {steps.map((label, i) => {
          const isCompleted = i < current;
          const isCurrent = i === current;
          const isClickable = isCompleted;
          const isLast = i === steps.length - 1;
          const subtitle = STEP_SUBTITLES[label] || `Step ${i + 1}`;

          return (
            <li
              key={label}
              className={cn(
                'flex items-center',
                isLast ? 'shrink-0' : 'flex-1 min-w-0'
              )}
            >
              {/* ── Step Node Button ──────────────────────────────────── */}
              <button
                type="button"
                disabled={!isClickable}
                onClick={() => isClickable && onStepClick(i)}
                aria-current={isCurrent ? 'step' : undefined}
                className={cn(
                  'group inline-flex items-center gap-3 rounded-2xl p-1.5 transition-all duration-150 shrink-0 text-left cursor-default',
                  isClickable && 'cursor-pointer hover:bg-[var(--bg-elevated)]'
                )}
              >
                {/* Number Circle Badge */}
                <span
                  className={cn(
                    'flex size-9 sm:size-10 items-center justify-center rounded-full text-xs sm:text-sm font-bold transition-all shrink-0',
                    isCurrent
                      ? 'bg-[var(--accent-primary)] text-white shadow-md shadow-[var(--accent-primary)]/20 ring-4 ring-[var(--accent-primary)]/15'
                      : isCompleted
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)]'
                  )}
                >
                  {isCompleted ? (
                    <Check size={16} strokeWidth={2.8} className="text-[var(--accent-primary-text)]" />
                  ) : (
                    <span>{i + 1}</span>
                  )}
                </span>

                {/* Step Title & Subtitle */}
                <div className="flex flex-col">
                  <span
                    className={cn(
                      'text-xs sm:text-sm font-bold tracking-tight transition-colors whitespace-nowrap',
                      isCurrent
                        ? 'text-[var(--text-primary)]'
                        : isCompleted
                        ? 'text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)]'
                    )}
                  >
                    {label}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] hidden sm:block whitespace-nowrap font-normal">
                    {subtitle}
                  </span>
                </div>
              </button>

              {/* ── Connecting Line ──────────────────────────────────── */}
              {!isLast && (
                <div
                  aria-hidden="true"
                  className={cn(
                    'flex-1 h-[2px] mx-3 sm:mx-6 md:mx-8 transition-colors duration-200 rounded-full',
                    i < current ? 'bg-[var(--accent-primary)]' : 'bg-[var(--border-subtle)]'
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
