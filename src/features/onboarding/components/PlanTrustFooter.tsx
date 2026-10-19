'use client';

import React from 'react';
import { LockKey, ArrowsClockwise, HardDrives } from '@phosphor-icons/react';

export function PlanTrustFooter() {
  return (
    <div className="w-full rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4 shadow-sm">
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100 dark:divide-slate-800 gap-3 md:gap-0">
        {/* Item 1 */}
        <div className="flex items-center gap-3 md:px-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
            <LockKey size={16} weight="bold" />
          </span>
          <div className="flex flex-col min-w-0">
            <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
              Secure checkout & instant provisioning
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 line-clamp-1">
              Your data and payments are always secure.
            </p>
          </div>
        </div>

        {/* Item 2 */}
        <div className="flex items-center gap-3 pt-2 md:pt-0 md:px-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
            <ArrowsClockwise size={16} weight="bold" />
          </span>
          <div className="flex flex-col min-w-0">
            <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
              Switch or cancel anytime
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 line-clamp-1">
              No long-term commitments.
            </p>
          </div>
        </div>

        {/* Item 3 */}
        <div className="flex items-center gap-3 pt-2 md:pt-0 md:px-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400">
            <HardDrives size={16} weight="bold" />
          </span>
          <div className="flex flex-col min-w-0">
            <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
              24/7 scanner infrastructure
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 line-clamp-1">
              Reliable and always available.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PlanTrustFooter;
