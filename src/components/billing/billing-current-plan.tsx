'use client';
// src/components/billing/billing-current-plan.tsx
// Authoritative Pentoolkit V2 Active Plan Telemetry & Meters

import React from 'react';
import { Lightning, WarningCircle, ShieldCheck } from '@phosphor-icons/react';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';

interface BillingCurrentPlanProps {
  loading?: boolean;
  planName: string;
  planTier: string;
  isPlatformAdmin: boolean;
  dailyUsed: number;
  dailyLimit: number | null;
  dailyPct: number;
  monthlyUsed: number;
  monthlyLimit: number | null;
  monthlyPct: number;
  targetUsed: number;
  targetLimit: number | null;
  targetPct: number;
}

export function BillingCurrentPlan({
  loading = false,
  planName,
  planTier,
  isPlatformAdmin,
  dailyUsed,
  dailyLimit,
  dailyPct,
  monthlyUsed,
  monthlyLimit,
  monthlyPct,
  targetUsed,
  targetLimit,
  targetPct,
}: BillingCurrentPlanProps) {
  if (loading) {
    return (
      <SkeletonContainer label="Loading current plan" className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs space-y-5">
        <div className="flex items-center justify-between p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
          <div className="space-y-2">
            <Skeleton width={130} height={11} />
            <Skeleton width={160} height={22} />
          </div>
          <Skeleton width={92} height={26} radius={999} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5">
              <div className="flex justify-between">
                <Skeleton width={88} height={12} />
                <Skeleton width={56} height={12} />
              </div>
              <Skeleton width="100%" height={8} radius={999} />
              <Skeleton width={120} height={10} />
            </div>
          ))}
        </div>
      </SkeletonContainer>
    );
  }

  if (isPlatformAdmin) {
    return (
      <div className="rounded-2xl bg-[var(--bg-card)] border border-indigo-500/30 p-6 sm:p-7 shadow-xs flex items-start gap-4">
        <div className="size-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 shadow-xs">
          <ShieldCheck size={24} weight="bold" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
            Platform Administrator Active
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] m-0 leading-relaxed max-w-3xl">
            You are logged in with Platform Administrator privileges. All security scanner tools, bulk multi-target scanning, scheduled triggers, and reporting capabilities operate without plan-tier restrictions or quota exhaustion limits.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs space-y-5">
      {/* Daily Quota Exhaustion Warning */}
      {dailyLimit !== null && dailyUsed >= dailyLimit && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-400 font-medium">
            <WarningCircle size={18} weight="bold" className="shrink-0 text-amber-400" />
            <span>
              <strong>Daily Scan Quota Exhausted ({dailyUsed}/{dailyLimit}):</strong> You have reached your limit for today. Quotas reset daily at 00:00 UTC.
            </span>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
        <div>
          <div className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-wider">
            Active Workspace Tier
          </div>
          <div className="text-base sm:text-lg font-black text-[var(--text-primary)] mt-0.5">
            {planName}
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-xs font-mono font-bold text-indigo-400">
          {planTier} TIER
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Daily Scans */}
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-[var(--text-primary)]">Daily Scans</span>
            <span className="font-mono text-[var(--text-secondary)]">
              {dailyLimit !== null ? `${dailyUsed} / ${dailyLimit}` : `${dailyUsed} (Unlimited)`}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--bg-card)] overflow-hidden border border-[var(--border-subtle)]">
            <div
              className={`h-full transition-all duration-300 ${
                dailyPct >= 100 ? 'bg-rose-400' : dailyPct >= 75 ? 'bg-amber-400' : 'bg-indigo-500'
              }`}
              style={{ width: `${dailyLimit ? dailyPct : 10}%` }}
            />
          </div>
          <p className="text-[10.5px] text-[var(--text-muted)] m-0">Resets daily at 00:00 UTC</p>
        </div>

        {/* Monthly Scans */}
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-[var(--text-primary)]">Monthly Quota</span>
            <span className="font-mono text-[var(--text-secondary)]">
              {monthlyLimit !== null ? `${monthlyUsed} / ${monthlyLimit}` : `${monthlyUsed} (Unlimited)`}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--bg-card)] overflow-hidden border border-[var(--border-subtle)]">
            <div
              className={`h-full transition-all duration-300 ${
                monthlyPct >= 100 ? 'bg-rose-400' : monthlyPct >= 75 ? 'bg-amber-400' : 'bg-blue-400'
              }`}
              style={{ width: `${monthlyLimit ? monthlyPct : 10}%` }}
            />
          </div>
          <p className="text-[10.5px] text-[var(--text-muted)] m-0">Monthly billing cycle cap</p>
        </div>

        {/* Target Capacity */}
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-[var(--text-primary)]">Inventory Targets</span>
            <span className="font-mono text-[var(--text-secondary)]">
              {targetLimit !== null ? `${targetUsed} / ${targetLimit}` : `${targetUsed} (Unlimited)`}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--bg-card)] overflow-hidden border border-[var(--border-subtle)]">
            <div
              className={`h-full transition-all duration-300 ${
                targetPct >= 100 ? 'bg-rose-400' : targetPct >= 75 ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
              style={{ width: `${targetLimit ? targetPct : 10}%` }}
            />
          </div>
          <p className="text-[10.5px] text-[var(--text-muted)] m-0">Active perimeter assets</p>
        </div>
      </div>
    </div>
  );
}
