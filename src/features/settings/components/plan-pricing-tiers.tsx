'use client';
// src/features/settings/components/plan-pricing-tiers.tsx
// Authoritative Pentoolkit V2 Subscription Tiers & Checkout

import React from 'react';
import { Sparkle, Check, ArrowRight, SpinnerGap } from '@phosphor-icons/react';
import { Card } from './SettingsUiPrimitives';
import { useCurrency } from '@/contexts/currency-context';
import { CurrencySelector } from '@/components/ui/CurrencySelector';

export interface PlanTierItem {
  id: string;
  name: string;
  tier: string;
  price?: string;
  monthlyPriceInr: number;
  tagline: string;
  scansDaily: string;
  scansMonthly: string;
  targets: string;
  seats: string;
  features: string[];
  highlighted?: boolean;
}

interface PlanPricingTiersProps {
  availablePlans: PlanTierItem[];
  currentTier: string | undefined;
  upgradingId: string | null;
  isOrgWorkspace: boolean;
  onSwitchPlan: (planId: string, planName: string) => Promise<void>;
}

export function PlanPricingTiers({
  availablePlans,
  currentTier,
  upgradingId,
  isOrgWorkspace,
  onSwitchPlan,
}: PlanPricingTiersProps) {
  const { formatAmount } = useCurrency();

  return (
    <Card
      icon={<Sparkle size={16} />}
      title="Subscription Plans & Tier Upgrade"
      subtitle={`Select a plan for your ${isOrgWorkspace ? 'organization' : 'personal account'} to immediately activate higher limits and advanced scanner tools`}
      action={<CurrencySelector variant="dropdown" align="right" />}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {availablePlans.map((p) => {
          const isCurrent = currentTier && currentTier.toUpperCase() === p.tier.toUpperCase();
          const displayPrice = p.monthlyPriceInr === 0 ? formatAmount(0) + ' / mo' : `${formatAmount(p.monthlyPriceInr)} / mo`;

          return (
            <div
              key={p.id}
              className={`rounded-2xl p-5 border flex flex-col justify-between transition-all ${
                isCurrent
                  ? 'bg-[var(--bg-elevated)] border-emerald-500/40 shadow-xs'
                  : p.highlighted
                  ? 'bg-[var(--bg-card)] border-[var(--accent-primary)] shadow-sm'
                  : 'bg-[var(--bg-card)] border-[var(--border-default)]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="text-base font-bold text-[var(--text-primary)] m-0">{p.name}</h3>
                  {isCurrent ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-[10px] font-bold uppercase tracking-wider">
                      Active Plan
                    </span>
                  ) : p.highlighted ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary-text)] text-[10px] font-bold uppercase tracking-wider">
                      Recommended
                    </span>
                  ) : null}
                </div>

                <p className="text-xs text-[var(--text-muted)] m-0 mb-3">{p.tagline}</p>
                <div className="text-xl font-black text-[var(--text-primary)] mb-3">{displayPrice}</div>

                {/* Quota Highlights */}
                <div className="grid grid-cols-2 gap-2 mb-4 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">
                      Daily Limit
                    </span>
                    <strong className="text-[var(--text-primary)]">{p.scansDaily}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">
                      Targets Capacity
                    </span>
                    <strong className="text-[var(--text-primary)]">{p.targets}</strong>
                  </div>
                </div>

                {/* Feature list */}
                <ul className="space-y-2 mb-5 p-0 list-none text-xs text-[var(--text-secondary)]">
                  {p.features.map((feat, fIdx) => (
                    <li key={fIdx} className="flex items-center gap-2">
                      <Check size={14} className="text-[var(--status-success)] shrink-0" weight="bold" />
                      <span>{feat}</span>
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
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center gap-1.5 cursor-default"
                  >
                    <Check size={15} weight="bold" />
                    <span>Current Active Plan</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSwitchPlan(p.id, p.name)}
                    disabled={upgradingId === p.id}
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] transition-all flex items-center justify-center gap-2 shadow-2xs cursor-pointer disabled:opacity-50"
                  >
                    {upgradingId === p.id ? (
                      <>
                        <SpinnerGap size={15} className="animate-spin" />
                        <span>Activating Plan...</span>
                      </>
                    ) : (
                      <>
                        <span>Switch to {p.name}</span>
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
    </Card>
  );
}
