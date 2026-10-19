'use client';

/**
 * src/features/onboarding/PlanStep.tsx
 *
 * "Choose your plan" onboarding tier selection coordinator matching
 * the user's latest design mockup (media_1792391110865.png).
 * Strictly under 180 lines.
 */

import React, { useState, useEffect } from 'react';
import { SpinnerGap as Loader2, List, XCircle } from '@phosphor-icons/react';
import { FormAlert } from '@/features/auth/components/feedback';
import { cn } from '@/lib/cn';
import { PlanFilterBar } from './components/PlanFilterBar';
import { PlanCard } from './components/PlanCard';
import { PlanShieldShowcase } from './components/PlanShieldShowcase';
import { PlanTrustFooter } from './components/PlanTrustFooter';
import type { OnboardingPlan } from './onboardingTypes';

export interface PlanStepProps {
  /** Plans to present — fed by useOnboardingPlans */
  plans: OnboardingPlan[];
  /** Set while plan catalog loads */
  loading?: boolean;
  /** Submitting/checkout state */
  submitting?: boolean;
  /** Error message to display */
  error?: string | null;
  /** Active audience selection (individual | business) */
  audience?: 'individual' | 'business';
  /** Audience change callback */
  onAudienceChange?: (audience: 'individual' | 'business') => void;
  /** Called with the chosen plan */
  onSelect: (plan: OnboardingPlan, options?: { annual?: boolean }) => void;
  /** Optional back action */
  onBack?: () => void;
}

export function PlanStep({
  plans,
  loading = false,
  submitting = false,
  error = null,
  onSelect,
}: PlanStepProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [annualBilling, setAnnualBilling] = useState<boolean>(true);

  // Keep highlighted plan selected by default
  useEffect(() => {
    if (plans.length > 0) {
      const stillSelected = plans.some((p) => p.id === selectedId);
      if (!stillSelected) {
        const preferred = plans.find((p) => p.highlighted) || plans[plans.length - 1] || plans[0];
        setSelectedId(preferred.id);
      }
    } else {
      setSelectedId(null);
    }
  }, [plans, selectedId]);

  return (
    <div className="relative w-full max-w-6xl mx-auto flex flex-col items-center gap-5 sm:gap-6 py-2 px-3 sm:px-4">
      {/* 1. Header Section: Tag + Title + Subtitle */}
      <div className="flex flex-col items-center text-center gap-1.5 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
          <List size={13} weight="bold" />
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest">
            PLAN & CAPACITY
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-tight text-slate-900 dark:text-white leading-tight">
          Choose your <span className="text-indigo-600">plan</span>
        </h1>

        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-lg mx-auto leading-relaxed mt-0.5">
          Select the plan that fits your security assessment needs. You can upgrade, downgrade or change your plan anytime.
        </p>
      </div>

      {/* 2. Streamlined Billing Cycle & Currency Switcher Row */}
      <PlanFilterBar
        annualBilling={annualBilling}
        onAnnualBillingChange={setAnnualBilling}
      />

      {error && (
        <FormAlert variant="error" title="Error" className="w-full max-w-md py-2 text-xs">
          {error}
        </FormAlert>
      )}

      {/* 3. Cards Grid + 3D Shield Showcase */}
      {loading ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16">
          <Loader2 size={26} className="animate-spin text-indigo-600" aria-hidden="true" />
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Loading available plans…</p>
        </div>
      ) : plans.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center bg-white dark:bg-slate-900">
          <XCircle size={32} className="text-slate-400" />
          <p className="text-xs font-semibold text-slate-900 dark:text-white">No plans available at this time</p>
        </div>
      ) : (
        <div className="w-full flex items-center justify-center gap-8 lg:gap-12">
          {/* Plan Cards Container */}
          <div
            role="radiogroup"
            aria-label="Choose a plan"
            className={cn(
              'grid gap-5 sm:gap-6 items-stretch w-full',
              plans.length === 1
                ? 'max-w-md mx-auto grid-cols-1'
                : 'max-w-3xl grid-cols-1 md:grid-cols-2'
            )}
          >
            {plans.map((plan) => (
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

          {/* Right 3D Glassy Isometric Shield Showcase on Wide Screens */}
          <div className="hidden xl:flex shrink-0 items-center justify-center">
            <PlanShieldShowcase />
          </div>
        </div>
      )}

      {/* 4. Bottom Trust Indicators Footer */}
      <PlanTrustFooter />
    </div>
  );
}

export default PlanStep;
