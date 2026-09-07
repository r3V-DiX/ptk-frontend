'use client';
// src/app/dashboard/scans/scans-quota-banner.tsx
// Authoritative Pentoolkit V2 Scans Quota Warning Banner

import React from 'react';
import Link from 'next/link';
import { AlertTriangle, Sparkles, ArrowRight } from 'lucide-react';

interface ScansQuotaBannerProps {
  isDailyExceeded: boolean;
  dailyQuota?: { used: number; limit: number | null };
  monthlyQuota?: { used: number; limit: number | null };
  planName: string;
}

export function ScansQuotaBanner({
  isDailyExceeded,
  dailyQuota,
  monthlyQuota,
  planName,
}: ScansQuotaBannerProps) {
  return (
    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-amber-500/30 dark:border-amber-500/40 p-5 sm:p-6 shadow-xs relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-amber-500 to-transparent" />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 shadow-2xs shrink-0 mt-0.5 lg:mt-0">
            <AlertTriangle size={20} />
          </div>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-base sm:text-lg font-black tracking-tight text-[var(--text-primary)] m-0">
                {isDailyExceeded ? 'Daily Scan Quota Exhausted' : 'Monthly Scan Quota Exhausted'}
              </h2>
              <span className="px-3 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-xs font-bold text-[var(--text-primary)] shadow-2xs">
                {isDailyExceeded
                  ? `${dailyQuota?.used} / ${dailyQuota?.limit} Scans Used Today`
                  : `${monthlyQuota?.used} / ${monthlyQuota?.limit} Scans This Month`}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 m-0 leading-relaxed max-w-3xl">
              {isDailyExceeded
                ? `You have reached your daily scan limit for today on the ${planName} plan. Quotas reset daily at 00:00 UTC, or you can upgrade to Pro Researcher for higher scan limits.`
                : `You have reached the monthly scan allocation for the ${planName} plan. Your quota resets on the 1st of next month, or an administrator can upgrade your team plan.`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 self-end lg:self-center">
          <Link
            href="/dashboard/billing"
            className="inline-flex items-center justify-center h-10 px-4 text-xs sm:text-sm font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] hover:border-indigo-500 transition-all no-underline shadow-2xs cursor-pointer"
          >
            Plan Details
          </Link>
          <Link
            href="/dashboard/billing"
            className="inline-flex items-center justify-center gap-1.5 h-10 px-5 text-xs sm:text-sm font-bold rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white transition-all no-underline shadow-2xs cursor-pointer"
          >
            <Sparkles size={14} />
            <span>Upgrade Plan</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
