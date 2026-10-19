'use client';

import React from 'react';
import { Users, Target, Clock, ChartLineUp } from '@phosphor-icons/react';
import type { OnboardingPlan } from '../onboardingTypes';

export interface PlanQuotasGridProps {
  plan: OnboardingPlan;
}

export function PlanQuotasGrid({ plan }: PlanQuotasGridProps) {
  return (
    <div className="grid grid-cols-2 gap-1.5 sm:gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-2 sm:p-2.5 text-xs transition-colors">
      {/* Seats */}
      <div className="flex flex-col">
        <span className="flex items-center gap-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <Users size={12} className="shrink-0 text-indigo-500 dark:text-indigo-400" />
          Seats
        </span>
        <strong className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
          {plan.seatLimit ?? 'Unlimited'}
        </strong>
      </div>

      {/* Targets */}
      <div className="flex flex-col">
        <span className="flex items-center gap-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <Target size={12} className="shrink-0 text-blue-500 dark:text-blue-400" />
          Targets
        </span>
        <strong className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
          {plan.maxTargets ? `${plan.maxTargets} active` : 'Unlimited'}
        </strong>
      </div>

      {/* Daily Limit */}
      <div className="flex flex-col">
        <span className="flex items-center gap-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <Clock size={12} className="shrink-0 text-amber-500 dark:text-amber-400" />
          Daily
        </span>
        <strong className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
          {plan.maxScansPerDay ? `${plan.maxScansPerDay} / day` : 'Unlimited'}
        </strong>
      </div>

      {/* Monthly */}
      <div className="flex flex-col">
        <span className="flex items-center gap-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <ChartLineUp size={12} className="shrink-0 text-emerald-500 dark:text-emerald-400" />
          Monthly
        </span>
        <strong className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
          {plan.maxScansPerMonth ? `${plan.maxScansPerMonth.toLocaleString()} / mo` : 'Unlimited'}
        </strong>
      </div>
    </div>
  );
}

export default PlanQuotasGrid;
