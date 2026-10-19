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
  SpinnerGap as Loader2,
  Sparkle as Sparkles,
  User,
  Buildings as Building2,
  XCircle,
  MagnifyingGlass,
  ShieldCheck,
  FileText,
} from '@phosphor-icons/react';
import { FormAlert } from '@/features/auth/components/feedback';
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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [annualBilling, setAnnualBilling] = useState<boolean>(true);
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

  return (
    <div className="relative w-full max-w-7xl mx-auto flex items-center justify-center gap-6 py-2">
      {/* Left Hero Punchline (Desktop 2xl: view) */}
      <div className="hidden 2xl:flex flex-col gap-2 w-52 shrink-0 pr-4 select-none">
        <h2 className="text-2xl font-black text-slate-900 dark:text-white leading-tight">
          Stronger<br />Security<br />Assessments
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
          Scan. Analyze. Prioritize.<br />Fix Faster.
        </p>
        <div className="w-8 h-1 bg-indigo-600 rounded-full mt-2" />
      </div>

      {/* Center Main Card & Cards Grid */}
      <div className="flex-1 max-w-4xl min-w-0 flex flex-col gap-4">
        {/* Header section */}
        <div className="flex flex-col items-center text-center gap-1">
          <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
            <Sparkles size={14} weight="bold" />
            <span className="text-[10px] font-bold uppercase tracking-wider">
              Plan & Capacity
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Choose your security plan
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
            Select the plan that best fits your security assessment needs. You can upgrade, downgrade or change your plan anytime. Quotas can be adjusted as your needs grow.
          </p>
        </div>

        {/* Track Switcher (Individual vs Teams & Business) */}
        {onAudienceChange && (
          <div className="flex justify-center">
            <div className="inline-flex rounded-full border border-slate-200/90 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800 p-1 w-full max-w-md shadow-2xs">
              <button
                type="button"
                onClick={() => onAudienceChange('individual')}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 rounded-full py-2 px-4 text-xs font-bold transition-all cursor-pointer',
                  audience === 'individual'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <User size={14} weight="bold" />
                <span>Individual</span>
              </button>
              <button
                type="button"
                onClick={() => onAudienceChange('business')}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 rounded-full py-2 px-4 text-xs font-bold transition-all cursor-pointer',
                  audience === 'business'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <Building2 size={14} weight="bold" />
                <span>Teams & Business</span>
              </button>
            </div>
          </div>
        )}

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
            <Loader2 size={24} className="animate-spin text-indigo-600" aria-hidden="true" />
            <p className="text-xs text-slate-500 dark:text-slate-400">Loading available plans…</p>
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center bg-white dark:bg-slate-900">
            <XCircle size={28} className="text-slate-400" />
            <p className="text-xs font-semibold text-slate-900 dark:text-white">No plans match the active filter</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Try resetting your filter to view all available tiers.</p>
            <button
              type="button"
              onClick={() => setTierFilter('all')}
              className="mt-1.5 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white shadow-2xs cursor-pointer hover:bg-indigo-700"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div
            role="radiogroup"
            aria-label="Choose a plan"
            className={cn(
              'grid gap-4 sm:gap-5 items-stretch',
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
                onProceed={() => onSelect(plan, { annual: annualBilling })}
                submitting={submitting}
              />
            ))}
          </div>
        )}

        {/* Multi-column Trust Footer */}
        <PlanTrustFooter />
      </div>

      {/* Right Feature Showcase (Desktop 2xl: view) */}
      <div className="hidden 2xl:flex flex-col items-center gap-3 w-52 shrink-0 pl-4 select-none">
        {/* Isometric 3D Hexagon Emblem */}
        <div className="relative w-24 h-24 mb-1 flex items-center justify-center">
          <div className="absolute inset-0 bg-indigo-500/25 blur-2xl rounded-full" />
          <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-500 p-0.5 shadow-xl shadow-indigo-500/30 transform -rotate-3 hover:rotate-0 transition-transform">
            <div className="w-full h-full rounded-2xl bg-slate-900/40 backdrop-blur-xs flex items-center justify-center">
              <span className="font-black text-2xl text-white tracking-wider">P</span>
            </div>
          </div>
        </div>

        {/* Floating Capability Pills */}
        <div className="flex flex-col gap-2 w-full">
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-800 shadow-2xs text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            <MagnifyingGlass size={14} weight="bold" className="text-blue-500 shrink-0" />
            <span className="truncate">Automated Scanning</span>
          </div>
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-800 shadow-2xs text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            <ShieldCheck size={14} weight="bold" className="text-indigo-500 shrink-0" />
            <span className="truncate">Vulnerability Analysis</span>
          </div>
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-800 shadow-2xs text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            <Sparkles size={14} weight="bold" className="text-purple-500 shrink-0" />
            <span className="truncate">AI-Powered Insights</span>
          </div>
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-800 shadow-2xs text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            <FileText size={14} weight="bold" className="text-blue-500 shrink-0" />
            <span className="truncate">Actionable Reports</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PlanStep;
