import React from 'react';
import {
  Crown,
  Lightning as Zap,
  Gauge,
  Target,
  CalendarBlank,
  User,
  Users,
  ShieldCheck,
  FileText,
  CheckCircle as CheckCircle2,
  ArrowRight,
} from '@phosphor-icons/react';
import { useCurrency } from '@/contexts/currency-context';
import { cn } from '@/lib/cn';
import type { OnboardingPlan } from '../onboardingTypes';

export interface PlanCardProps {
  plan: OnboardingPlan;
  annualBilling: boolean;
  selected: boolean;
  onSelect: () => void;
  onProceed?: () => void;
  submitting?: boolean;
}

function getFeatureIcon(text: string, isPaid: boolean) {
  const lower = text.toLowerCase();
  if (lower.includes('per day') || lower.includes('daily')) {
    return isPaid ? Zap : Gauge;
  }
  if (lower.includes('target')) return Target;
  if (lower.includes('per month') || lower.includes('monthly')) return CalendarBlank;
  if (lower.includes('member') || lower.includes('seat')) {
    return isPaid ? Users : User;
  }
  if (lower.includes('vulnerability') || lower.includes('toolchain') || lower.includes('scanner') || lower.includes('ai-powered')) {
    return ShieldCheck;
  }
  if (lower.includes('report') || lower.includes('export')) return FileText;
  return CheckCircle2;
}

export function PlanCard({ plan, annualBilling, selected, onSelect, onProceed, submitting }: PlanCardProps) {
  const { formatAmount } = useCurrency();
  const isPaid: boolean = Boolean((plan.priceMonthly ?? 0) > 0 || (plan.tier && plan.tier !== 'FREE'));
  const basePrice = plan.priceMonthly ?? 0;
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
        'group relative flex h-full flex-col justify-between rounded-3xl border p-6 sm:p-7 text-left transition-all duration-200 cursor-pointer bg-white dark:bg-slate-900',
        isPaid
          ? 'border-2 border-indigo-600 shadow-xl shadow-indigo-500/10'
          : 'border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md'
      )}
    >
      {plan.highlighted && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-3.5 py-0.5 text-[10px] font-bold text-white shadow-xs uppercase tracking-wider flex items-center gap-1">
          ★ RECOMMENDED
        </span>
      )}

      <div className="flex flex-col gap-4">
        {/* Top Header: Icon, Name, Radio */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={cn(
                'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-colors',
                isPaid
                  ? 'bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400'
                  : 'bg-blue-50 dark:bg-blue-950/50 text-blue-500 dark:text-blue-400'
              )}
            >
              {isPaid ? <Crown size={22} weight="bold" /> : <Zap size={22} weight="bold" />}
            </span>

            <div className="flex min-w-0 flex-col">
              <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
                {plan.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                {plan.tagline}
              </p>
            </div>
          </div>

          {/* Radio Indicator */}
          {selected || plan.highlighted ? (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-indigo-600 bg-white dark:bg-slate-900 mt-0.5">
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
            </span>
          ) : (
            <span className="h-5 w-5 shrink-0 rounded-full border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 group-hover:border-indigo-400 mt-0.5" />
          )}
        </div>

        {/* Pricing Block */}
        <div>
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white font-mono tracking-tight">
              {displayPriceStr}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
              {displayPeriodStr}
            </span>
            {annualBilling && isPaid && basePrice > 0 && (
              <span className="text-xs sm:text-sm text-slate-400 line-through ml-1 font-mono">
                {formatAmount(basePrice)}
              </span>
            )}
          </div>
          {annualBilling && isPaid && basePrice > 0 ? (
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              Billed annually ({formatAmount(finalPriceMonthly * 12)}/yr) - Save 20%
            </p>
          ) : null}
        </div>

        {/* Unified Icon Feature Checklist */}
        <div className="mt-2 border-t border-slate-100 dark:border-slate-800 pt-4">
          <ul className="flex flex-col gap-3">
            {featuresList.map((feature) => {
              const FeatureIcon = getFeatureIcon(feature, isPaid);
              return (
                <li key={feature} className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 font-medium">
                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center',
                      isPaid ? 'text-indigo-600 dark:text-indigo-400' : 'text-blue-500 dark:text-blue-400'
                    )}
                  >
                    <FeatureIcon size={16} weight="bold" />
                  </span>
                  <span className="line-clamp-1">{feature}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Dedicated Card Action Button */}
      <div className="pt-6">
        {isPaid ? (
          <button
            type="button"
            onClick={handleAction}
            disabled={submitting}
            className="w-full py-3 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-bold text-xs shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
          >
            <span>{submitting && selected ? 'Setting up Pro…' : `Upgrade to Pro (${displayPriceStr} / mo)`}</span>
            <ArrowRight size={14} weight="bold" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleAction}
            disabled={submitting}
            className="w-full py-3 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 active:scale-[0.99] text-slate-900 dark:text-white font-bold text-xs transition-all cursor-pointer shadow-2xs disabled:opacity-60"
          >
            {submitting && selected ? 'Setting up Free…' : 'Select Free Plan'}
          </button>
        )}
      </div>
    </div>
  );
}

export default PlanCard;
