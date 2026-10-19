'use client';

import React from 'react';
import {
  Check,
  CheckCircle as CheckCircle2,
  Crown,
  ShieldCheck,
  Lightning as Zap,
} from '@phosphor-icons/react';
import { useCurrency } from '@/contexts/currency-context';
import { cn } from '@/lib/cn';
import { PlanQuotasGrid } from './PlanQuotasGrid';
import type { OnboardingPlan } from '../onboardingTypes';

export interface PlanCardProps {
  plan: OnboardingPlan;
  annualBilling: boolean;
  selected: boolean;
  onSelect: () => void;
  onProceed?: () => void;
  submitting?: boolean;
}

function getPlanTierIcon(planId: string) {
  const id = planId.toLowerCase();
  if (id.includes('enterprise') || id.includes('vip') || id.includes('dedicated')) return Crown;
  if (id.includes('pro') || id.includes('professional') || id.includes('researcher')) return Crown;
  return Zap;
}

export function PlanCard({ plan, annualBilling, selected, onSelect, onProceed, submitting }: PlanCardProps) {
  const { formatAmount } = useCurrency();
  const Icon = getPlanTierIcon(plan.id);
  const isEnterprise =
    plan.id.toLowerCase().includes('enterprise') ||
    plan.id.toLowerCase().includes('vip') ||
    plan.id.toLowerCase().includes('dedicated');
  const isPro = !isEnterprise && (plan.highlighted || plan.tier === 'PRO' || plan.id.toLowerCase().includes('pro'));

  const basePrice = plan.priceMonthly ?? 0;
  const isPaid = basePrice > 0 || (plan.tier && plan.tier !== 'FREE');
  const finalPriceMonthly = annualBilling && isPaid ? Math.round(basePrice * 0.8) : basePrice;

  let displayPriceStr = '';
  let displayPeriodStr = '/ mo';

  if (!isPaid || basePrice === 0) {
    displayPriceStr = formatAmount(0);
    displayPeriodStr = '/ forever';
  } else {
    displayPriceStr = formatAmount(finalPriceMonthly);
    displayPeriodStr = '/ month';
  }

  const featuresList = Array.isArray(plan.features) ? plan.features : [];

  const handleAction = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onProceed) {
      onProceed();
    } else {
      onSelect();
    }
  };

  return (
    <div
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'group relative flex h-full flex-col justify-between rounded-2xl border p-5 sm:p-6 text-left transition-all duration-200 cursor-pointer bg-white dark:bg-slate-900',
        selected || plan.highlighted
          ? 'border-2 border-indigo-600 ring-2 ring-indigo-500/10 shadow-xl shadow-indigo-500/10'
          : 'border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-sm hover:shadow-md'
      )}
    >
      {plan.highlighted && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-3.5 py-0.5 text-[10px] font-bold text-white shadow-xs uppercase tracking-wider">
          Recommended
        </span>
      )}

      <div className="flex flex-col gap-3.5">
        {/* Top Header: Icon, Name, Radio */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors',
                isPaid
                  ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400'
                  : 'bg-blue-50 dark:bg-blue-950/40 text-blue-500 dark:text-blue-400'
              )}
            >
              <Icon size={18} weight="bold" />
            </span>

            <div className="flex min-w-0 flex-col">
              <p className="text-base font-bold text-slate-900 dark:text-white leading-tight">{plan.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">{plan.tagline}</p>
            </div>
          </div>

          {/* Radio Indicator */}
          {selected ? (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-2xs mt-0.5">
              <Check size={12} weight="bold" aria-hidden="true" />
            </span>
          ) : (
            <span className="h-5 w-5 shrink-0 rounded-full border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 group-hover:border-indigo-400 mt-0.5" />
          )}
        </div>

        {/* Pricing Block */}
        <div>
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-mono tracking-tight">
              {displayPriceStr}
            </span>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {displayPeriodStr}
            </span>
            {annualBilling && isPaid && basePrice > 0 && (
              <span className="text-xs text-slate-400 line-through ml-1 font-mono">
                {formatAmount(basePrice)}
              </span>
            )}
          </div>
          {annualBilling && isPaid && basePrice > 0 ? (
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              Billed annually ({formatAmount(finalPriceMonthly * 12)}/yr) - Save 20%
            </p>
          ) : null}
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
            {plan.description}
          </p>
        </div>

        {/* Quotas matrix with clear labels & icons */}
        <PlanQuotasGrid plan={plan} />

        {/* Feature checklist */}
        <div className="mt-1 border-t border-slate-100 dark:border-slate-800 pt-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
            Included Features
          </p>
          <ul className="flex flex-col gap-2">
            {featuresList.map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 leading-snug">
                <CheckCircle2
                  size={15}
                  weight="fill"
                  className="mt-0.5 shrink-0 text-emerald-500"
                  aria-hidden="true"
                />
                <span className="line-clamp-1">{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Dedicated Card Button */}
      <div className="pt-4">
        {isPaid ? (
          <button
            type="button"
            onClick={handleAction}
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-bold text-xs shadow-md shadow-indigo-500/20 transition-all cursor-pointer disabled:opacity-60"
          >
            {submitting && selected ? 'Setting up Pro…' : `Upgrade to Pro (${displayPriceStr} / mo${annualBilling ? ' - Billed Annually' : ''})`}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleAction}
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 active:scale-[0.99] text-slate-900 dark:text-white font-bold text-xs transition-all cursor-pointer shadow-2xs disabled:opacity-60"
          >
            {submitting && selected ? 'Setting up Free…' : 'Select Free Plan'}
          </button>
        )}
      </div>
    </div>
  );
}

export default PlanCard;
