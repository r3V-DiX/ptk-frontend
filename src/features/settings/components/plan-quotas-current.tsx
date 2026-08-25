'use client';
// src/features/settings/components/plan-quotas-current.tsx
// Authoritative Pentoolkit V2 Plan Quotas & Consumption Gauges

import React from 'react';
import Link from 'next/link';
import { Lightning, WarningCircle } from '@phosphor-icons/react';
import { Card } from './SettingsUiPrimitives';

interface PlanQuotasCurrentProps {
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

export function PlanQuotasCurrent({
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
}: PlanQuotasCurrentProps) {
  return (
    <Card
      icon={<Lightning size={16} />}
      title="Current Plan & Capacity Quotas"
      subtitle="Live server-authoritative entitlement and consumption metrics"
      action={
        !isPlatformAdmin ? (
          <Link
            href="/dashboard/billing"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-bold transition-all hover:opacity-90 no-underline shadow-2xs"
          >
            <span>Compare All Plans</span>
          </Link>
        ) : undefined
      }
    >
      <div className="space-y-5">
        {!isPlatformAdmin && dailyLimit !== null && dailyUsed >= dailyLimit && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-amber-400 font-medium">
              <WarningCircle size={18} weight="bold" className="shrink-0 text-amber-400" />
              <span>
                <strong>Daily Scan Quota Exhausted ({dailyUsed}/{dailyLimit}):</strong> You have reached your scan limit for today. Quotas reset daily at 00:00 UTC.
              </span>
            </div>
            <Link
              href="/dashboard/billing"
              className="shrink-0 px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[11px] font-bold no-underline transition-all"
            >
              Upgrade
            </Link>
          </div>
        )}

        <div className="flex items-center justify-between p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
          <div>
            <div className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-wider">
              Active Workspace Plan
            </div>
            <div className="text-base sm:text-lg font-black text-[var(--text-primary)] mt-0.5">
              {planName}
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-xs font-mono font-bold text-[var(--accent-primary-text)]">
            {isPlatformAdmin ? 'PLATFORM ADMIN' : `${planTier} TIER`}
          </span>
        </div>

        <div className="space-y-4">
          {/* Daily Scans Meter */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs sm:text-sm font-semibold">
              <span className="text-[var(--text-primary)]">Daily Scans</span>
              <span className="font-mono text-[var(--text-secondary)]">
                {dailyLimit !== null ? `${dailyUsed} / ${dailyLimit} used` : `${dailyUsed} (Unlimited)`}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className={`h-full transition-all duration-300 ${
                  dailyPct >= 100
                    ? 'bg-[var(--sev-critical-text)]'
                    : dailyPct >= 75
                    ? 'bg-[var(--status-warning)]'
                    : 'bg-[var(--accent-primary)]'
                }`}
                style={{ width: `${dailyLimit ? dailyPct : 10}%` }}
              />
            </div>
          </div>

          {/* Monthly Scans Meter */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs sm:text-sm font-semibold">
              <span className="text-[var(--text-primary)]">Monthly Scans</span>
              <span className="font-mono text-[var(--text-secondary)]">
                {monthlyLimit !== null ? `${monthlyUsed} / ${monthlyLimit} used` : `${monthlyUsed} (Unlimited)`}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className={`h-full transition-all duration-300 ${
                  monthlyPct >= 100
                    ? 'bg-[var(--sev-critical-text)]'
                    : monthlyPct >= 75
                    ? 'bg-[var(--status-warning)]'
                    : 'bg-[var(--status-info)]'
                }`}
                style={{ width: `${monthlyLimit ? monthlyPct : 10}%` }}
              />
            </div>
          </div>

          {/* Targets Meter */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs sm:text-sm font-semibold">
              <span className="text-[var(--text-primary)]">Inventory Targets</span>
              <span className="font-mono text-[var(--text-secondary)]">
                {targetLimit !== null ? `${targetUsed} / ${targetLimit} targets` : `${targetUsed} (Unlimited)`}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className={`h-full transition-all duration-300 ${
                  targetPct >= 100
                    ? 'bg-[var(--sev-critical-text)]'
                    : targetPct >= 75
                    ? 'bg-[var(--status-warning)]'
                    : 'bg-[var(--status-success)]'
                }`}
                style={{ width: `${targetLimit ? targetPct : 10}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
