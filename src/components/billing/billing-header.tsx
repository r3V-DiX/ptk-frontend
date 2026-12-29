'use client';
// src/components/billing/billing-header.tsx
// Authoritative Pentoolkit V2 Billing Hero Header

import React from 'react';
import { CreditCard, Sparkle, Tag } from '@phosphor-icons/react';
import { CurrencySelector } from '@/components/ui/CurrencySelector';
import { Skeleton } from '@/lib/ui/Skeleton';

interface BillingHeaderProps {
  loading?: boolean;
  isOrgWorkspace: boolean;
  planName: string;
  planTier: string;
  isPlatformAdmin: boolean;
  annualBilling: boolean;
  onAnnualBillingChange: (a: boolean) => void;
}

export function BillingHeader({
  loading = false,
  isOrgWorkspace,
  planName,
  planTier,
  isPlatformAdmin,
  annualBilling,
  onAnnualBillingChange,
}: BillingHeaderProps) {
  return (
    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4">
          <div className="size-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 shadow-xs">
            <CreditCard size={24} />
          </div>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              {loading ? (
                <>
                  <Skeleton width={250} height={28} radius={8} />
                  <Skeleton width={88} height={26} radius={999} />
                </>
              ) : (
                <>
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
                    {isOrgWorkspace ? 'Organization Subscription & Quotas' : 'Personal Plans & Billing'}
                  </h1>
                  <span className="px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-xs font-mono font-bold text-indigo-400 shadow-2xs">
                    {isPlatformAdmin ? 'PLATFORM ADMIN' : `${planTier} TIER`}
                  </span>
                </>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
              Manage subscription tiers, monitor real-time daily/monthly quota limits, and download payment receipts.
            </p>
          </div>
        </div>

        {/* Currency & Annual Toggle Controls */}
        <div className="flex items-center gap-3 flex-wrap self-start lg:self-auto">
          {/* Multi-Currency Dropdown Selector */}
          <CurrencySelector variant="dropdown" align="right" />

          {/* Annual Billing Toggle */}
          <div className="inline-flex items-center gap-2 p-1 pl-3 pr-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs shadow-2xs">
            <span className="font-semibold text-[var(--text-secondary)]">Annual</span>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Save 20%
            </span>
            <button
              type="button"
              onClick={() => onAnnualBillingChange(!annualBilling)}
              className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer border-none ${
                annualBilling ? 'bg-indigo-600' : 'bg-[var(--bg-card)] border border-[var(--border-default)]'
              }`}
              aria-label="Toggle annual billing discount"
            >
              <div
                className={`size-3.5 rounded-full bg-white transition-transform absolute top-0.5 left-0.5 shadow-sm ${
                  annualBilling ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
