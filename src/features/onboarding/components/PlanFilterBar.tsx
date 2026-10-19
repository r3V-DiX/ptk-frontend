'use client';

/**
 * src/features/onboarding/components/PlanFilterBar.tsx
 *
 * Streamlined billing cycle toggle & currency selector bar matching
 * the user's latest onboarding design mockup (media_1792391110865.png).
 * Strictly under 100 lines.
 */

import React from 'react';
import { CurrencySelector } from '@/components/ui/CurrencySelector';
import { cn } from '@/lib/cn';

export type TierFilterKey = 'all' | 'free' | 'pro' | 'enterprise';

export interface PlanFilterBarProps {
  annualBilling: boolean;
  onAnnualBillingChange: (annual: boolean) => void;
  plansCount?: number;
  tierFilter?: TierFilterKey;
  onTierFilterChange?: (filter: TierFilterKey) => void;
  className?: string;
}

export function PlanFilterBar({
  annualBilling,
  onAnnualBillingChange,
  className,
}: PlanFilterBarProps) {
  return (
    <div className={cn('flex items-center justify-center gap-3 sm:gap-4 flex-wrap my-1', className)}>
      {/* 1. Monthly / Annual Billing Switcher Pill */}
      <div className="inline-flex items-center rounded-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-1 shadow-2xs">
        <button
          type="button"
          onClick={() => onAnnualBillingChange(false)}
          className={cn(
            'rounded-full px-4 sm:px-5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
            !annualBilling
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          Monthly
        </button>
        <button
          type="button"
          onClick={() => onAnnualBillingChange(true)}
          className={cn(
            'rounded-full px-4 sm:px-5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
            annualBilling
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          )}
        >
          Annual
        </button>
        <span className="bg-[#DCFCE7] dark:bg-emerald-950/60 text-[#16A34A] dark:text-emerald-400 font-bold text-xs px-2.5 py-1 rounded-full ml-1 sm:ml-1.5 select-none">
          Save 20%
        </span>
      </div>

      {/* 2. Standalone Pill Currency Selector */}
      <CurrencySelector
        variant="dropdown"
        align="right"
        buttonClassName="rounded-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 px-4 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700"
      />
    </div>
  );
}

export default PlanFilterBar;
