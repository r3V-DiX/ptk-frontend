// Path: src/components/new-scan/components/StepBar.tsx
// Authoritative Pentoolkit V2 Workflow Stepper with Step Subtitles (Matching Reference UI)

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
  'Target': 'Define the scope',
  'Target Scope': 'Define the scope',
  'Recurrence': 'Set schedule & cron',
  'Scan Profile': 'Choose how to scan',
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
                  isClickable && 'cursor-pointer hover:bg-[var(--bg-elevated)]/60'
                )}
              >
                {/* Number Circle Badge */}
                <span
                  className={cn(
                    'flex size-9 sm:size-10 items-center justify-center rounded-full text-sm font-black transition-all shrink-0',
                    isCurrent
                      ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/30 ring-4 ring-indigo-500/15'
                      : isCompleted
                      ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)]'
                  )}
                >
                  {isCompleted ? (
                    <Check size={16} strokeWidth={3} className="text-indigo-400" />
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
                  <span className="text-[11px] text-[var(--text-muted)] hidden sm:block whitespace-nowrap">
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
                    i < current ? 'bg-indigo-500' : 'bg-[var(--border-subtle)]'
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
