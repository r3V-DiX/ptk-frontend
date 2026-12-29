'use client';
// src/components/billing/billing-pricing-cards.tsx
// Authoritative Pentoolkit V2 Subscription Plan Cards

import React from 'react';
import { Sparkle, Check, ArrowRight, SpinnerGap } from '@phosphor-icons/react';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';

import { useCurrency, type CurrencyCode } from '@/contexts/currency-context';

export interface PlanItem {
  id: string;
  name: string;
  tier: string;
  audience: 'individual' | 'business';
  monthlyPriceUsd: number;
  monthlyPriceInr: number;
  tagline: string;
  scansDaily: string;
  scansMonthly: string;
  targets: string;
  seats: string;
  highlighted?: boolean;
  features: string[];
}

interface BillingPricingCardsProps {
  loading?: boolean;
  plans: PlanItem[];
  currentTier: string | undefined;
  currency?: CurrencyCode;
  annualBilling: boolean;
  upgradingId: string | null;
  onSelectPlan: (plan: PlanItem) => void;
}

export function BillingPricingCards({
  loading = false,
  plans,
  currentTier,
  annualBilling,
  upgradingId,
  onSelectPlan,
}: BillingPricingCardsProps) {
  const { formatAmount } = useCurrency();

  if (loading) {
    return (
      <SkeletonContainer label="Loading plans" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-2xl p-6 sm:p-7 border border-[var(--border-default)] bg-[var(--bg-card)] flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <Skeleton width={120} height={20} />
              <Skeleton width="85%" height={12} />
              <Skeleton width={110} height={32} />
              <div className="space-y-2 pt-2">
                <Skeleton width="75%" height={12} />
                <Skeleton width="65%" height={12} />
                <Skeleton width="80%" height={12} />
              </div>
            </div>
            <Skeleton width="100%" height={40} radius={10} />
          </div>
        ))}
      </SkeletonContainer>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {plans.map((p) => {
        const isCurrent = currentTier && currentTier.toUpperCase() === p.tier.toUpperCase();

        const baseMonthly = p.monthlyPriceInr;
        const discountedMonthly = annualBilling ? Math.round(baseMonthly * 0.8) : baseMonthly;

        const displayPrice =
          baseMonthly === 0
            ? formatAmount(0)
            : formatAmount(discountedMonthly);

        return (
          <div
            key={p.id}
            className={`rounded-2xl p-6 sm:p-7 border flex flex-col justify-between transition-all relative ${
              isCurrent
                ? 'bg-[var(--bg-elevated)] border-emerald-500/40 shadow-xs'
                : p.highlighted
                ? 'bg-[var(--bg-card)] border-indigo-500 shadow-md shadow-indigo-500/10'
                : 'bg-[var(--bg-card)] border-[var(--border-default)]'
            }`}
          >
            {p.highlighted && !isCurrent && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
                Most Popular
              </span>
            )}

            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="text-lg font-black text-[var(--text-primary)] m-0">{p.name}</h3>
                {isCurrent && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                    Current Plan
                  </span>
                )}
              </div>

              <p className="text-xs text-[var(--text-muted)] m-0 mb-4 leading-relaxed">{p.tagline}</p>

              <div className="flex items-baseline gap-1.5 mb-4">
                <span className="text-3xl font-black text-[var(--text-primary)] font-mono">{displayPrice}</span>
                <span className="text-xs text-[var(--text-muted)]">
                  {baseMonthly === 0 ? '/ forever' : annualBilling ? '/ mo (billed yearly)' : '/ month'}
                </span>
              </div>

              {/* Quota Highlights Card */}
              <div className="grid grid-cols-2 gap-2 mb-5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Daily Limit</span>
                  <strong className="text-[var(--text-primary)] font-mono">{p.scansDaily}</strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Targets Capacity</span>
                  <strong className="text-[var(--text-primary)] font-mono">{p.targets}</strong>
                </div>
              </div>

              {/* Feature Checklist */}
              <ul className="space-y-2.5 mb-6 p-0 list-none text-xs text-[var(--text-secondary)]">
                {p.features.map((feat, fIdx) => (
                  <li key={fIdx} className="flex items-start gap-2.5">
                    <Check size={15} className="text-emerald-400 shrink-0 mt-0.5" weight="bold" />
                    <span className="leading-normal">{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Action Button */}
            <div>
              {isCurrent ? (
                <button
                  type="button"
                  disabled
                  className="w-full py-3 px-4 rounded-xl text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center gap-1.5 cursor-default"
                >
                  <Check size={15} weight="bold" />
                  <span>Active Workspace Plan</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectPlan(p)}
                  disabled={upgradingId === p.id}
                  className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 transition-all flex items-center justify-center gap-2 shadow-sm shadow-indigo-500/25 cursor-pointer disabled:opacity-50"
                >
                  {upgradingId === p.id ? (
                    <>
                      <SpinnerGap size={16} className="animate-spin" />
                      <span>Activating Plan…</span>
                    </>
                  ) : (
                    <>
                      <span>{baseMonthly === 0 ? 'Switch to Free' : `Upgrade to ${p.name}`}</span>
                      <ArrowRight size={14} weight="bold" />
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
