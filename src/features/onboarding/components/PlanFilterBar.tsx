'use client';

import React from 'react';
import { SlidersHorizontal } from '@phosphor-icons/react';
import { CurrencySelector } from '@/components/ui/CurrencySelector';
import { cn } from '@/lib/cn';

export type TierFilterKey = 'all' | 'free' | 'pro' | 'enterprise';

export interface PlanFilterBarProps {
  plansCount: number;
  tierFilter: TierFilterKey;
  onTierFilterChange: (filter: TierFilterKey) => void;
  annualBilling: boolean;
  onAnnualBillingChange: (annual: boolean) => void;
}

export function PlanFilterBar({
  plansCount,
  tierFilter,
  onTierFilterChange,
  annualBilling,
  onAnnualBillingChange,
}: PlanFilterBarProps) {
  const FILTER_OPTIONS: { key: TierFilterKey; label: string }[] = [
    { key: 'all', label: `All Tiers (${plansCount})` },
    { key: 'free', label: 'Free' },
    { key: 'pro', label: 'Pro (Popular)' },
    { key: 'enterprise', label: 'Enterprise / VIP' },
  ];

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 sm:p-2.5 transition-colors shadow-sm">
      {/* 1. Filter Plans */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5 lg:pb-0">
        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider pl-2 whitespace-nowrap">
          Filter Plans
        </span>
        <div className="flex items-center gap-1.5">
          {FILTER_OPTIONS.map((opt) => {
            const isActive = tierFilter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onTierFilterChange(opt.key)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-medium transition-all whitespace-nowrap cursor-pointer',
                  isActive
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100'
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="hidden lg:block w-px h-5 bg-slate-200 dark:bg-slate-800" />

      {/* 2. Billing Cycle */}
      <div className="flex items-center justify-between lg:justify-center gap-3 px-2 lg:px-0">
        <span className="hidden sm:inline-block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider whitespace-nowrap">
          Billing Cycle
        </span>
        <div className="flex items-center gap-2">
          <span
            onClick={() => onAnnualBillingChange(false)}
            className={cn(
              'text-xs font-medium cursor-pointer transition-colors',
              !annualBilling
                ? 'text-slate-900 dark:text-white font-bold'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            )}
          >
            Monthly
          </span>

          <button
            type="button"
            role="switch"
            aria-checked={annualBilling}
            aria-label="Toggle annual billing for 20% discount"
            onClick={() => onAnnualBillingChange(!annualBilling)}
            className={cn(
              'relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600',
              annualBilling ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
            )}
          >
            <span
              className={cn(
                'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out',
                annualBilling ? 'translate-x-5' : 'translate-x-0'
              )}
            />
          </button>

          <span
            onClick={() => onAnnualBillingChange(true)}
            className={cn(
              'flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors',
              annualBilling
                ? 'text-slate-900 dark:text-white font-bold'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            )}
          >
            <span>Annual</span>
            <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 text-[10px] font-bold leading-none">
              Save 20%
            </span>
          </span>
        </div>
      </div>

      <div className="hidden lg:block w-px h-5 bg-slate-200 dark:bg-slate-800" />

      {/* 3. Currency Selector */}
      <div className="flex items-center justify-end px-2 lg:px-0">
        <CurrencySelector variant="dropdown" align="right" />
      </div>
    </div>
  );
}

export default PlanFilterBar;
