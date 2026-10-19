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
}

function getPlanTierIcon(planId: string) {
  const id = planId.toLowerCase();
  if (id.includes('enterprise') || id.includes('vip') || id.includes('dedicated')) return Crown;
  if (id.includes('pro') || id.includes('professional') || id.includes('researcher')) return ShieldCheck;
  return Zap;
}

export function PlanCard({ plan, annualBilling, selected, onSelect }: PlanCardProps) {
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
  const displayFeatures = featuresList.slice(0, 4);
  const extraFeaturesCount = featuresList.length - displayFeatures.length;

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'group relative flex h-full flex-col justify-between rounded-xl border p-3.5 sm:p-4 text-left transition-all duration-200 cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
        selected
          ? 'border-[var(--accent-primary)] bg-indigo-50/40 dark:bg-indigo-950/25 ring-2 ring-[var(--accent-primary)]/30 shadow-md shadow-[var(--accent-primary)]/5'
          : plan.highlighted
            ? 'border-indigo-400/50 bg-white dark:bg-slate-900 hover:border-indigo-500 hover:shadow-md shadow-2xs hover:-translate-y-0.5'
            : 'border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs hover:-translate-y-0.5',
      )}
    >
      {plan.highlighted ? (
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-0.5 text-[9px] font-bold text-white shadow-xs uppercase tracking-wider">
          Recommended
        </span>
      ) : null}

      <div className="flex flex-col gap-2.5 sm:gap-3">
        {/* Top Header: Icon, Name, Radio */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors',
                isEnterprise
                  ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30'
                  : isPro
                    ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30'
                    : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
              )}
            >
              <Icon size={16} weight="bold" />
            </span>

            <div className="flex min-w-0 flex-col">
              <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-tight">{plan.name}</p>
              <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">{plan.tagline}</p>
            </div>
          </div>

          {/* Radio Indicator */}
          {selected ? (
            <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white shadow-2xs mt-0.5">
              <Check size={11} weight="bold" aria-hidden="true" />
            </span>
          ) : (
            <span className="h-4.5 w-4.5 shrink-0 rounded-full border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 group-hover:border-indigo-500 mt-0.5" />
          )}
        </div>

        {/* Pricing Block */}
        <div>
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white font-mono tracking-tight">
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
            <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
              Billed annually ({formatAmount(finalPriceMonthly * 12)}/yr) · Save 20%
            </p>
          ) : null}
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
            {plan.description}
          </p>
        </div>

        {/* Quotas matrix with clear labels & icons */}
        <PlanQuotasGrid plan={plan} />
      </div>

      {/* Feature checklist */}
      <div className="mt-3 border-t border-slate-100 dark:border-slate-800 pt-2.5">
        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
          Included Features
        </p>
        <ul className="flex flex-col gap-1.5">
          {displayFeatures.map((feature) => (
            <li key={feature} className="flex items-start gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 leading-snug">
              <CheckCircle2
                size={13}
                weight="bold"
                className="mt-0.5 shrink-0 text-emerald-500"
                aria-hidden="true"
              />
              <span className="line-clamp-1">{feature}</span>
            </li>
          ))}
          {extraFeaturesCount > 0 && (
            <li className="text-[10px] font-medium text-slate-400 dark:text-slate-500 pl-4">
              +{extraFeaturesCount} more security capabilities
            </li>
          )}
        </ul>
      </div>
    </button>
  );
}

export default PlanCard;
