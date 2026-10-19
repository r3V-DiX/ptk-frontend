'use client';

import React from 'react';
import { LockKey } from '@phosphor-icons/react';

export function PlanTrustFooter() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-[11px] text-slate-500 dark:text-slate-400 pt-1 select-none">
      <span className="flex items-center gap-1.5">
        <LockKey size={14} className="text-emerald-500 shrink-0" />
        <span>Secure checkout & instant provisioning</span>
      </span>
      <span className="hidden sm:inline text-slate-300 dark:text-slate-700">•</span>
      <span>Switch or cancel anytime</span>
      <span className="hidden sm:inline text-slate-300 dark:text-slate-700">•</span>
      <span>24/7 scanner infrastructure</span>
    </div>
  );
}

export default PlanTrustFooter;
