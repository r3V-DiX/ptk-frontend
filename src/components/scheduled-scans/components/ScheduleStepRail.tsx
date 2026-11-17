'use client';

import React from 'react';
import { Target, Clock, Wrench, CheckCircle2, Check } from 'lucide-react';
import { cn } from '@/lib/cn';

export type StepId = 0 | 1 | 2 | 3;

const STEPS: { label: string; subtitle: string; icon: React.ElementType }[] = [
  { label: 'Target Scope', subtitle: 'Define scan targets', icon: Target },
  { label: 'Cadence & Timing', subtitle: 'Frequency & cron', icon: Clock },
  { label: 'Tool Pipeline', subtitle: 'Configure scanners', icon: Wrench },
  { label: 'Review & Activate', subtitle: 'Confirm & launch', icon: CheckCircle2 },
];

interface Props {
  step: StepId;
  visitedMax: StepId;
  onNavigate: (s: StepId) => void;
  className?: string;
}

export default function ScheduleStepRail({
  step,
  visitedMax,
  onNavigate,
  className = '',
}: Props) {
  return (
    <nav
      aria-label="Scheduled scan creation workflow progress"
      className={cn('w-full select-none', className)}
    >
      <ol className="flex items-center w-full list-none p-0 m-0">
        {STEPS.map((s, i) => {
          const idx = i as StepId;
          const isCompleted = idx < step;
          const isCurrent = idx === step;
          const isClickable = idx <= visitedMax;
          const isLast = idx === STEPS.length - 1;
          const Icon = s.icon;

          return (
            <li
              key={s.label}
              className={cn(
                'flex items-center',
                isLast ? 'shrink-0' : 'flex-1 min-w-0'
              )}
            >
              {/* Step Node Button */}
              <button
                type="button"
                disabled={!isClickable}
                onClick={() => isClickable && onNavigate(idx)}
                aria-current={isCurrent ? 'step' : undefined}
                className={cn(
                  'group inline-flex items-center gap-3 rounded-2xl p-1.5 transition-all duration-150 shrink-0 text-left',
                  isClickable ? 'cursor-pointer hover:bg-[var(--bg-elevated)]' : 'cursor-default opacity-80'
                )}
              >
                {/* Number / Status Circle Badge */}
                <span
                  className={cn(
                    'flex size-9 sm:size-10 items-center justify-center rounded-full text-xs sm:text-sm font-bold transition-all shrink-0',
                    isCurrent
                      ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 ring-4 ring-indigo-500/15'
                      : isCompleted
                      ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)]'
                  )}
                >
                  {isCompleted ? (
                    <Check size={16} strokeWidth={2.8} className="text-emerald-500" />
                  ) : (
                    <span>{idx + 1}</span>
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
                    {s.label}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] hidden sm:block whitespace-nowrap font-normal">
                    {s.subtitle}
                  </span>
                </div>
              </button>

              {/* Connecting Line */}
              {!isLast && (
                <div
                  aria-hidden="true"
                  className={cn(
                    'flex-1 h-[2px] mx-3 sm:mx-6 md:mx-8 transition-colors duration-200 rounded-full',
                    idx < step ? 'bg-indigo-500' : 'bg-[var(--border-subtle)]'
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
