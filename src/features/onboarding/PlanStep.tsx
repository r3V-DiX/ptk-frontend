'use client';

/**
 * src/features/onboarding/PlanStep.tsx
 *
 * "Choose your plan" onboarding step coordinator.
 * Composes PlanFilterBar, PlanCard, and PlanTrustFooter for a clean,
 * modular, and accessible tier selection experience under 160 lines.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRight,
  SpinnerGap as Loader2,
  Sparkle as Sparkles,
  Info,
  User,
  Buildings as Building2,
  XCircle,
} from '@phosphor-icons/react';
import { Button } from '@/features/auth/components/buttons';
import { FormAlert } from '@/features/auth/components/feedback';
import { useCurrency } from '@/contexts/currency-context';
import { cn } from '@/lib/cn';
import { PlanFilterBar, type TierFilterKey } from './components/PlanFilterBar';
import { PlanCard } from './components/PlanCard';
import { PlanTrustFooter } from './components/PlanTrustFooter';
import type { OnboardingPlan } from './onboardingTypes';

export interface PlanStepProps {
  /** Plans to present — fed by useOnboardingPlans */
  plans: OnboardingPlan[];
  /** Set while plan catalog loads. */
  loading?: boolean;
  /** Submitting/checkout state */
  submitting?: boolean;
  /** Error message to display */
  error?: string | null;
  /** Active audience selection (individual | business). */
  audience?: 'individual' | 'business';
  /** Audience change callback. */
  onAudienceChange?: (audience: 'individual' | 'business') => void;
  /** Called with the chosen plan. */
  onSelect: (plan: OnboardingPlan, options?: { annual?: boolean }) => void;
  /** Optional back action. */
  onBack?: () => void;
}

export function PlanStep({
  plans,
  loading = false,
  submitting = false,
  error = null,
  audience = 'business',
  onAudienceChange,
  onSelect,
}: PlanStepProps) {
  const { formatAmount } = useCurrency();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [annualBilling, setAnnualBilling] = useState<boolean>(false);
  const [tierFilter, setTierFilter] = useState<TierFilterKey>('all');

  // Filter plans based on the selected tier category
  const filteredPlans = useMemo(() => {
    return plans.filter((plan) => {
      if (tierFilter === 'all') return true;
      const tier = (plan.tier || '').toUpperCase();
      const id = plan.id.toLowerCase();
      if (tierFilter === 'free') {
        return tier === 'FREE' || id.includes('free') || id.includes('starter') || plan.priceMonthly === 0;
      }
      if (tierFilter === 'pro') {
        return tier === 'PRO' || id.includes('pro') || id.includes('researcher');
      }
      if (tierFilter === 'enterprise') {
        return tier === 'ENTERPRISE' || id.includes('enterprise') || id.includes('vip') || id.includes('dedicated');
      }
      return true;
    });
  }, [plans, tierFilter]);

  // Keep selection valid when plans or filter changes
  useEffect(() => {
    if (filteredPlans.length > 0) {
      const stillSelected = filteredPlans.some((p) => p.id === selectedId);
      if (!stillSelected) {
        const preferred = filteredPlans.find((p) => p.highlighted) || filteredPlans[0];
        setSelectedId(preferred.id);
      }
    } else {
      setSelectedId(null);
    }
  }, [filteredPlans, selectedId]);

  const selected = plans.find((p) => p.id === selectedId) ?? null;

  return (
    <div className="w-full max-w-5xl mx-auto py-1 sm:py-2 flex flex-col">
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-4 sm:p-5 lg:p-6 transition-all flex flex-col gap-3.5 sm:gap-4">
        {/* Header section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-col gap-0.5 text-center sm:text-left">
            <div className="flex items-center gap-1.5 justify-center sm:justify-start text-[var(--accent-primary)]">
              <Sparkles size={14} weight="bold" />
              <span className="text-[9px] font-bold uppercase tracking-wider">
                Plan & Capacity
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Choose your plan
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
              Select your tier matching your security assessment capacity. Quotas can be adjusted anytime.
            </p>
          </div>

          {/* Segmented audience switcher (Track filter) */}
          {onAudienceChange && (
            <div className="inline-flex self-center sm:self-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/80 p-0.5 shrink-0 shadow-2xs">
              <button
                type="button"
                onClick={() => onAudienceChange('individual')}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                  audience === 'individual'
                    ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <User size={13} weight="bold" />
                <span>Individual</span>
              </button>
              <button
                type="button"
                onClick={() => onAudienceChange('business')}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                  audience === 'business'
                    ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <Building2 size={13} weight="bold" />
                <span>Teams & Business</span>
              </button>
            </div>
          )}
        </div>

        {/* Interactive Filters Strip */}
        <PlanFilterBar
          plansCount={plans.length}
          tierFilter={tierFilter}
          onTierFilterChange={setTierFilter}
          annualBilling={annualBilling}
          onAnnualBillingChange={setAnnualBilling}
        />

        {error && (
          <FormAlert variant="error" title="Error" className="py-2 text-xs">
            {error}
          </FormAlert>
        )}

        {/* Plan Cards Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12">
            <Loader2 size={24} className="animate-spin text-[var(--accent-primary)]" aria-hidden="true" />
            <p className="text-xs text-slate-500 dark:text-slate-400">Loading available plans…</p>
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center">
            <XCircle size={28} className="text-slate-400" />
            <p className="text-xs font-semibold text-slate-900 dark:text-white">No plans match the active filter</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Try resetting your filter to view all available tiers.</p>
            <button
              type="button"
              onClick={() => setTierFilter('all')}
              className="mt-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1 text-xs font-semibold text-white shadow-2xs cursor-pointer hover:opacity-95"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div
            role="radiogroup"
            aria-label="Choose a plan"
            className={cn(
              'grid gap-3.5 sm:gap-4 items-stretch',
              filteredPlans.length === 1
                ? 'grid-cols-1 max-w-md mx-auto w-full'
                : filteredPlans.length === 2
                ? 'grid-cols-1 md:grid-cols-2 max-w-3xl mx-auto w-full'
                : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            )}
          >
            {filteredPlans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                annualBilling={annualBilling}
                selected={plan.id === selectedId}
                onSelect={() => setSelectedId(plan.id)}
              />
            ))}
          </div>
        )}

        {/* Bottom CTA & Trust assurance */}
        <div className="flex flex-col gap-2 pt-1">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            icon={submitting ? undefined : ArrowRight}
            disabled={!selected || submitting}
            onClick={() => selected && onSelect(selected, { annual: annualBilling })}
            className="py-2.5 sm:py-3 text-sm font-semibold shadow-md shadow-indigo-500/15 cursor-pointer"
          >
            {submitting ? (
              <span className="flex items-center gap-2">
                <Loader2 size={16} className="animate-spin" />
                <span>Setting up {selected?.name || 'plan'}…</span>
              </span>
            ) : selected ? (
              selected.priceMonthly === 0
                ? `Continue with ${selected.name}`
                : annualBilling
                ? `Upgrade to ${selected.name} (${formatAmount(Math.round((selected.priceMonthly || 0) * 0.8))} / mo · Billed Annually)`
                : `Upgrade to ${selected.name} (${formatAmount(selected.priceMonthly || 0)} / mo)`
            ) : (
              'Select a plan to continue'
            )}
          </Button>

          <PlanTrustFooter />
        </div>
      </div>
    </div>
  );
}

export default PlanStep;
