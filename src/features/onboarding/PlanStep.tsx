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
    <div className="w-full max-w-6xl mx-auto py-2 sm:py-4 flex flex-col gap-6">
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl p-5 sm:p-8 lg:p-10 shadow-xl transition-all flex flex-col gap-6">
        {/* Header section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col gap-1 text-center sm:text-left">
            <div className="flex items-center gap-1.5 justify-center sm:justify-start text-[var(--accent-primary)]">
              <Sparkles size={16} weight="bold" />
              <span className="text-[10px] font-bold uppercase tracking-wider">
                Plan & Capacity
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Choose your plan
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
              Select your workspace tier matching your team&apos;s security assessment and scanning capacity.
            </p>
          </div>

          {/* Segmented audience switcher (Track filter) */}
          {onAudienceChange && (
            <div className="inline-flex self-center sm:self-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-800/80 p-1 shrink-0 shadow-2xs">
              <button
                type="button"
                onClick={() => onAudienceChange('individual')}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                  audience === 'individual'
                    ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <User size={14} weight="bold" />
                <span>Individual</span>
              </button>
              <button
                type="button"
                onClick={() => onAudienceChange('business')}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                  audience === 'business'
                    ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <Building2 size={14} weight="bold" />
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

        {/* Informative helper banner */}
        <div className="flex items-start sm:items-center gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 px-4 py-2.5 text-xs text-slate-600 dark:text-slate-400">
          <Info size={17} className="mt-0.5 sm:mt-0 shrink-0 text-blue-500" />
          <span>
            <strong className="font-semibold text-slate-900 dark:text-white">Workspace Subscription:</strong> Your tier sets initial quotas and scan concurrency. You can upgrade, switch, or adjust your plan at any time from Organization Settings.
          </span>
        </div>

        {error && (
          <FormAlert variant="error" title="Error" className="py-2 text-xs">
            {error}
          </FormAlert>
        )}

        {/* Plan Cards Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16">
            <Loader2 size={28} className="animate-spin text-[var(--accent-primary)]" aria-hidden="true" />
            <p className="text-sm text-slate-500 dark:text-slate-400">Loading available plans…</p>
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
            <XCircle size={32} className="text-slate-400" />
            <p className="text-sm font-semibold text-slate-900 dark:text-white">No plans match the active filter</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Try resetting your filter to view all available tiers.</p>
            <button
              type="button"
              onClick={() => setTierFilter('all')}
              className="mt-2 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white shadow-xs cursor-pointer hover:opacity-95"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div
            role="radiogroup"
            aria-label="Choose a plan"
            className={cn(
              'grid gap-5 lg:gap-6 items-stretch',
              filteredPlans.length === 1
                ? 'grid-cols-1 max-w-md mx-auto w-full'
                : filteredPlans.length === 2
                ? 'grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto w-full'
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
        <div className="flex flex-col gap-3 pt-2">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            icon={submitting ? undefined : ArrowRight}
            disabled={!selected || submitting}
            onClick={() => selected && onSelect(selected, { annual: annualBilling })}
            className="py-3.5 text-sm font-semibold shadow-lg shadow-indigo-500/20"
          >
            {submitting ? (
              <span className="flex items-center gap-2">
                <Loader2 size={18} className="animate-spin" />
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
