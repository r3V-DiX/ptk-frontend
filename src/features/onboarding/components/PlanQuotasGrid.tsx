import React from 'react';
import { User, Target, FileText } from '@phosphor-icons/react';
import type { OnboardingPlan } from '../onboardingTypes';

export interface PlanQuotasGridProps {
  plan: OnboardingPlan;
}

export function PlanQuotasGrid({ plan }: PlanQuotasGridProps) {
  const seatsDisplay = plan.seatLimit ?? '1';
  const targetsDisplay = plan.maxTargets ?? 'Unlimited';
  const scansDisplay = plan.maxScansPerMonth ? plan.maxScansPerMonth.toLocaleString() : 'Unlimited';

  return (
    <div className="grid grid-cols-3 divide-x divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2 sm:p-2.5 transition-colors">
      {/* Seat */}
      <div className="flex flex-col items-center justify-center text-center px-1">
        <User size={14} className="text-indigo-500 dark:text-indigo-400 mb-0.5" />
        <strong className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight">
          {seatsDisplay}
        </strong>
        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
          Seat{Number(seatsDisplay) > 1 ? 's' : ''}
        </span>
      </div>

      {/* Active targets */}
      <div className="flex flex-col items-center justify-center text-center px-1">
        <Target size={14} className="text-blue-500 dark:text-blue-400 mb-0.5" />
        <strong className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight">
          {targetsDisplay}
        </strong>
        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
          Active targets
        </span>
      </div>

      {/* Scans per month */}
      <div className="flex flex-col items-center justify-center text-center px-1">
        <FileText size={14} className="text-purple-500 dark:text-purple-400 mb-0.5" />
        <strong className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight">
          {scansDisplay}
        </strong>
        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium truncate max-w-full">
          Scans per month
        </span>
      </div>
    </div>
  );
}

export default PlanQuotasGrid;
