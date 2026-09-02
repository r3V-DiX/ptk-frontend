'use client';

/**
 * src/features/onboarding/PlanStep.tsx
 *
 * "Choose your plan" onboarding step.
 * Premium responsive SaaS pricing tier selector with interactive filters:
 * - Track/Audience filter (Individual vs Business)
 * - Billing cycle toggle (Monthly vs Annual with 20% savings)
 * - Tier category filter (All, Free, Pro, Enterprise)
 * - Crystal-clear quotas, accessible keyboard navigation, and dark/light token system.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle as CheckCircle2,
  Crown,
  SpinnerGap as Loader2,
  ShieldCheck,
  Sparkle as Sparkles,
  Lightning as Zap,
  Users,
  Target,
  Clock,
  ChartLineUp,
  Info,
  LockKey,
  User,
  Buildings as Building2,
  SlidersHorizontal,
  XCircle,
} from '@phosphor-icons/react';
import { Button } from '@/features/auth/components/buttons';
import { FormAlert } from '@/features/auth/components/feedback';
import { useCurrency } from '@/contexts/currency-context';
import { CurrencySelector } from '@/components/ui/CurrencySelector';
import { cn } from '@/lib/cn';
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

type TierFilterKey = 'all' | 'free' | 'pro' | 'enterprise';

function getPlanTierIcon(planId: string) {
  const id = planId.toLowerCase();
  if (id.includes('enterprise') || id.includes('vip') || id.includes('dedicated')) return Crown;
  if (id.includes('pro') || id.includes('professional') || id.includes('researcher')) return ShieldCheck;
  return Zap;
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
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)]/95 backdrop-blur-xl p-5 sm:p-8 lg:p-10 shadow-2xl transition-all flex flex-col gap-6">
        {/* Header section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col gap-1 text-center sm:text-left">
            <div className="flex items-center gap-1.5 justify-center sm:justify-start text-[var(--accent-primary)]">
              <Sparkles size={16} weight="bold" />
              <span className="text-[10px] font-bold uppercase tracking-wider">
                Plan & Capacity
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Choose your plan
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
              Select your workspace tier matching your team&apos;s security assessment and scanning capacity.
            </p>
          </div>

          {/* Segmented audience switcher (Track filter) */}
          {onAudienceChange && (
            <div className="inline-flex self-center sm:self-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-2)] p-1 shrink-0 shadow-xs">
              <button
                type="button"
                onClick={() => onAudienceChange('individual')}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                  audience === 'individual'
                    ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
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
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Building2 size={14} weight="bold" />
                <span>Teams & Business</span>
              </button>
            </div>
          )}
        </div>

        {/* ── Interactive Filters Strip (Tier Category + Billing Interval) ── */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3.5 rounded-xl border border-[var(--border-default)]/80 bg-[var(--bg-surface-2)]/60 dark:bg-slate-900/40 p-2.5 sm:p-3">
          {/* Tier quick filter tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span className="hidden md:flex items-center gap-1 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider pl-1 pr-2">
              <SlidersHorizontal size={13} />
              Filter:
            </span>
            <button
              type="button"
              onClick={() => setTierFilter('all')}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-medium transition-all whitespace-nowrap cursor-pointer',
                tierFilter === 'all'
                  ? 'bg-[var(--accent-primary)] text-white font-semibold shadow-xs'
                  : 'bg-[var(--bg-card)] border border-[var(--border-default)] text-muted-foreground hover:text-foreground hover:border-[var(--border-strong)]'
              )}
            >
              All Tiers ({plans.length})
            </button>
            <button
              type="button"
              onClick={() => setTierFilter('free')}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-medium transition-all whitespace-nowrap cursor-pointer',
                tierFilter === 'free'
                  ? 'bg-[var(--accent-primary)] text-white font-semibold shadow-xs'
                  : 'bg-[var(--bg-card)] border border-[var(--border-default)] text-muted-foreground hover:text-foreground hover:border-[var(--border-strong)]'
              )}
            >
              Free
            </button>
            <button
              type="button"
              onClick={() => setTierFilter('pro')}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-medium transition-all whitespace-nowrap cursor-pointer',
                tierFilter === 'pro'
                  ? 'bg-[var(--accent-primary)] text-white font-semibold shadow-xs'
                  : 'bg-[var(--bg-card)] border border-[var(--border-default)] text-muted-foreground hover:text-foreground hover:border-[var(--border-strong)]'
              )}
            >
              Pro (Popular)
            </button>
            <button
              type="button"
              onClick={() => setTierFilter('enterprise')}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-medium transition-all whitespace-nowrap cursor-pointer',
                tierFilter === 'enterprise'
                  ? 'bg-[var(--accent-primary)] text-white font-semibold shadow-xs'
                  : 'bg-[var(--bg-card)] border border-[var(--border-default)] text-muted-foreground hover:text-foreground hover:border-[var(--border-strong)]'
              )}
            >
              Enterprise / VIP
            </button>
          </div>

          {/* Billing Cycle Toggle (Monthly vs Annual - Save 20%) & Currency Selector */}
          <div className="flex items-center justify-end flex-wrap gap-3 shrink-0 pl-1">
            <div className="flex items-center gap-2">
              <span
                onClick={() => setAnnualBilling(false)}
                className={cn(
                  'text-xs font-medium cursor-pointer transition-colors',
                  !annualBilling ? 'text-foreground font-bold' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                Monthly
              </span>

              {/* Toggle Switch */}
              <button
                type="button"
                role="switch"
                aria-checked={annualBilling}
                aria-label="Toggle annual billing for 20% discount"
                onClick={() => setAnnualBilling((v) => !v)}
                className={cn(
                  'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
                  annualBilling ? 'bg-[var(--accent-primary)]' : 'bg-[var(--border-strong)]'
                )}
              >
                <span
                  className={cn(
                    'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out',
                    annualBilling ? 'translate-x-5' : 'translate-x-0'
                  )}
                />
              </button>

              <span
                onClick={() => setAnnualBilling(true)}
                className={cn(
                  'flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors',
                  annualBilling ? 'text-foreground font-bold' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <span>Annual</span>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400">
                  Save 20%
                </span>
              </span>
            </div>

            <div className="hidden sm:block w-px h-5 bg-[var(--border-default)]" />

            <CurrencySelector variant="dropdown" align="right" />
          </div>
        </div>

        {/* Informative helper banner */}
        <div className="flex items-start sm:items-center gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 px-4 py-2.5 text-xs text-muted-foreground">
          <Info size={17} className="mt-0.5 sm:mt-0 shrink-0 text-blue-500" />
          <span>
            <strong className="font-semibold text-foreground">Workspace Subscription:</strong> Your tier sets initial quotas and scan concurrency. You can upgrade, switch, or adjust your plan at any time from Organization Settings.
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
            <p className="text-sm text-muted-foreground">Loading available plans…</p>
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 rounded-2xl border border-dashed border-[var(--border-default)] p-8 text-center">
            <XCircle size={32} className="text-muted-foreground" />
            <p className="text-sm font-semibold text-foreground">No plans match the active filter</p>
            <p className="text-xs text-muted-foreground">Try resetting your filter to view all available tiers.</p>
            <button
              type="button"
              onClick={() => setTierFilter('all')}
              className="mt-2 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white shadow-xs"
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
            className="py-3.5 text-sm font-semibold shadow-lg shadow-[var(--accent-primary)]/20"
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

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-[11px] text-muted-foreground pt-1">
            <span className="flex items-center gap-1.5">
              <LockKey size={14} className="text-emerald-500 shrink-0" />
              <span>Secure checkout & instant provisioning</span>
            </span>
            <span className="hidden sm:inline text-[var(--border-strong)]">•</span>
            <span>Switch or cancel anytime</span>
            <span className="hidden sm:inline text-[var(--border-strong)]">•</span>
            <span>24/7 scanner infrastructure</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Plan card ───────────────────────────────────────────────────────────────

interface PlanCardProps {
  plan: OnboardingPlan;
  annualBilling: boolean;
  selected: boolean;
  onSelect: () => void;
}

function PlanCard({ plan, annualBilling, selected, onSelect }: PlanCardProps) {
  const { formatAmount } = useCurrency();
  const Icon = getPlanTierIcon(plan.id);
  const isEnterprise = plan.id.toLowerCase().includes('enterprise') || plan.id.toLowerCase().includes('vip') || plan.id.toLowerCase().includes('dedicated');
  const isPro = !isEnterprise && (plan.highlighted || plan.tier === 'PRO' || plan.id.toLowerCase().includes('pro'));

  const basePrice = plan.priceMonthly ?? 0;
  const isPaid = basePrice > 0 || (plan.tier && plan.tier !== 'FREE');
  const finalPriceMonthly = annualBilling && isPaid ? Math.round(basePrice * 0.8) : basePrice;

  let displayPriceStr = '';
  let displayPeriodStr = '/ mo';

  if (!isPaid || basePrice === 0) {
    displayPriceStr = formatAmount(0);
    displayPeriodStr = '/ forever';
  } else {
    displayPriceStr = formatAmount(finalPriceMonthly);
    displayPeriodStr = '/ month';
  }

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'group relative flex h-full flex-col justify-between rounded-2xl border p-5 sm:p-6 text-left transition-all duration-200 cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
        selected
          ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]/40 ring-2 ring-[var(--accent-primary)]/40 shadow-xl shadow-[var(--accent-primary)]/5'
          : plan.highlighted
            ? 'border-indigo-500/50 bg-[var(--bg-card)] hover:border-indigo-500 hover:shadow-lg shadow-md shadow-indigo-500/5 hover:-translate-y-1'
            : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] hover:shadow-md hover:bg-[var(--bg-hover)]/40 hover:-translate-y-1',
      )}
    >
      {plan.highlighted ? (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-0.5 text-[10px] font-bold text-white shadow-md uppercase tracking-wider">
          Recommended
        </span>
      ) : null}

      <div className="flex flex-col gap-4">
        {/* Top Header: Icon, Name, Radio */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors',
                isEnterprise
                  ? 'bg-purple-500/10 text-purple-500 dark:text-purple-400 border-purple-500/30'
                  : isPro
                    ? 'bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 border-indigo-500/30'
                    : 'bg-blue-500/10 text-blue-500 dark:text-blue-400 border-blue-500/20'
              )}
            >
              <Icon size={20} weight="bold" />
            </span>
            <div className="flex min-w-0 flex-col">
              <p className="text-base font-bold text-foreground leading-tight">{plan.name}</p>
              <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">{plan.tagline}</p>
            </div>
          </div>

          {/* Radio Indicator */}
          {selected ? (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white shadow-xs mt-0.5">
              <Check size={12} weight="bold" aria-hidden="true" />
            </span>
          ) : (
            <span className="h-5 w-5 shrink-0 rounded-full border-2 border-[var(--border-strong)] bg-[var(--bg-app)]/50 group-hover:border-[var(--border-focus)] mt-0.5" />
          )}
        </div>

        {/* Pricing Block */}
        <div className="pt-1">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-2xl sm:text-3xl font-extrabold text-foreground font-mono tracking-tight">
              {displayPriceStr}
            </span>
            <span className="text-xs font-semibold text-muted-foreground">
              {displayPeriodStr}
            </span>
            {annualBilling && isPaid && basePrice > 0 && (
              <span className="text-xs text-muted-foreground line-through ml-1 font-mono">
                {formatAmount(basePrice)}
              </span>
            )}
          </div>
          {annualBilling && isPaid && basePrice > 0 ? (
            <p className="text-[11px] font-medium text-emerald-400 mt-1">
              Billed annually ({formatAmount(finalPriceMonthly * 12)}/yr) · Save 20%
            </p>
          ) : null}
          <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed line-clamp-2">
            {plan.description}
          </p>
        </div>

        {/* Quotas matrix with clear labels & icons */}
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border-default)]/80 bg-[var(--bg-surface-2)]/60 dark:bg-slate-900/40 p-3 text-xs">
          <div className="flex flex-col">
            <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <Users size={13} className="shrink-0 text-indigo-400" />
              Seats
            </span>
            <strong className="text-xs font-semibold text-foreground mt-0.5">
              {plan.seatLimit ?? 'Unlimited'}
            </strong>
          </div>

          <div className="flex flex-col">
            <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <Target size={13} className="shrink-0 text-blue-400" />
              Targets
            </span>
            <strong className="text-xs font-semibold text-foreground mt-0.5">
              {plan.maxTargets ? `${plan.maxTargets} active` : 'Unlimited'}
            </strong>
          </div>

          <div className="flex flex-col">
            <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <Clock size={13} className="shrink-0 text-amber-500" />
              Daily Limit
            </span>
            <strong className="text-xs font-semibold text-foreground mt-0.5">
              {plan.maxScansPerDay ? `${plan.maxScansPerDay} / day` : 'Unlimited'}
            </strong>
          </div>

          <div className="flex flex-col">
            <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <ChartLineUp size={13} className="shrink-0 text-emerald-500" />
              Monthly
            </span>
            <strong className="text-xs font-semibold text-foreground mt-0.5">
              {plan.maxScansPerMonth ? `${plan.maxScansPerMonth.toLocaleString()} / mo` : 'Unlimited'}
            </strong>
          </div>
        </div>
      </div>

      {/* Feature checklist */}
      <div className="mt-4 border-t border-[var(--border-default)] pt-3.5">
        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2.5">
          Included Features
        </p>
        <ul className="flex flex-col gap-2">
          {plan.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2 text-xs text-foreground/90 leading-snug">
              <CheckCircle2
                size={15}
                weight="bold"
                className="mt-0.5 shrink-0 text-emerald-500"
                aria-hidden="true"
              />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>
    </button>
  );
}

export default PlanStep;
