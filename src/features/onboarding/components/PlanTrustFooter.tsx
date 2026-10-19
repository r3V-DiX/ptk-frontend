'use client';

/**
 * src/features/onboarding/components/PlanTrustFooter.tsx
 *
 * Trust indicators footer matching mockup (media_1792391110865.png):
 * - Secure checkout
 * - Switch or cancel anytime
 * - 24/7 scanner infrastructure
 * Strictly under 75 lines.
 */

import React from 'react';
import { LockKey, ArrowsClockwise, HardDrives } from '@phosphor-icons/react';

export function PlanTrustFooter() {
  return (
    <div className="w-full max-w-4xl mx-auto rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs p-3 sm:p-3.5 shadow-2xs">
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100 dark:divide-slate-800 gap-3 md:gap-0">
        {/* Item 1: Secure checkout */}
        <div className="flex items-center gap-3 md:px-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <LockKey size={17} weight="fill" />
          </span>
          <div className="flex flex-col min-w-0">
            <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
              Secure checkout
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
              Your data and payments are always secure.
            </p>
          </div>
        </div>

        {/* Item 2: Switch or cancel anytime */}
        <div className="flex items-center gap-3 pt-2 md:pt-0 md:px-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <ArrowsClockwise size={17} weight="bold" />
          </span>
          <div className="flex flex-col min-w-0">
            <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
              Switch or cancel anytime
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
              No long-term commitments.
            </p>
          </div>
        </div>

        {/* Item 3: 24/7 scanner infrastructure */}
        <div className="flex items-center gap-3 pt-2 md:pt-0 md:px-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <HardDrives size={17} weight="bold" />
          </span>
          <div className="flex flex-col min-w-0">
            <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
              24/7 scanner infrastructure
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
              Reliable and always available.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PlanTrustFooter;
