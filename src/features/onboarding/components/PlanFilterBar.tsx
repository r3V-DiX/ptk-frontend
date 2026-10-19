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
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/60 p-2 sm:p-2.5 transition-colors shadow-2xs">
      {/* Tier quick filter tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
        <span className="hidden md:flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider pl-1 pr-1.5">
          <SlidersHorizontal size={12} />
          Filter:
        </span>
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
                  ? 'bg-[var(--accent-primary)] text-white font-semibold shadow-2xs'
                  : 'bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300'
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Billing Cycle Toggle (Monthly vs Annual - Save 20%) & Currency Selector */}
      <div className="flex items-center justify-end flex-wrap gap-2.5 shrink-0 pl-1">
        <div className="flex items-center gap-2">
          <span
            onClick={() => onAnnualBillingChange(false)}
            className={cn(
              'text-xs font-medium cursor-pointer transition-colors',
              !annualBilling
                ? 'text-slate-900 dark:text-white font-bold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            )}
          >
            Monthly
          </span>

          {/* Toggle Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={annualBilling}
            aria-label="Toggle annual billing for 20% discount"
            onClick={() => onAnnualBillingChange(!annualBilling)}
            className={cn(
              'relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
              annualBilling ? 'bg-[var(--accent-primary)]' : 'bg-slate-300 dark:bg-slate-700'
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
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            )}
          >
            <span>Annual</span>
            <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
              Save 20%
            </span>
          </span>
        </div>

        <div className="hidden sm:block w-px h-4.5 bg-slate-200 dark:bg-slate-700" />

        <CurrencySelector variant="dropdown" align="right" />
      </div>
    </div>
  );
}

export default PlanFilterBar;
