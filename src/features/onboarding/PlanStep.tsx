'use client';

/**
 * src/features/onboarding/PlanStep.tsx
 *
 * FE-ONB-V2-1 (Part 2) — "Choose your plan" step.
 * Hallmark-grade viewport-fitted design with refined Lucide iconography.
 */

import React, { useState, useEffect } from 'react';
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
} from '@phosphor-icons/react';
import { Button } from '@/features/auth/components/buttons';
import { FormAlert } from '@/features/auth/components/feedback';
import { AuthActions, AuthPanel, AuthSection } from '@/features/auth/layouts';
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
  onSelect: (plan: OnboardingPlan) => void;
  /** Optional back action. */
  onBack?: () => void;
}

function getPlanTierIcon(planId: string) {
  const id = planId.toLowerCase();
  if (id.includes('enterprise')) return Crown;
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
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Default selection to highlighted or first plan when plans load or change
  useEffect(() => {
    if (plans.length > 0) {
      const preferred = plans.find((p) => p.highlighted) || plans[0];
      setSelectedId(preferred.id);
    }
  }, [plans]);

  const selected = plans.find((p) => p.id === selectedId) ?? null;

  return (
    <div className="flex w-full flex-col items-center justify-center py-2 sm:py-4">
      <div className="mx-auto w-full max-w-5xl">
        <AuthPanel className="p-4 sm:p-6 shadow-xl border-[var(--border-default)]">
          <AuthSection className="gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-center sm:text-left">
              <div>
                <div className="flex items-center gap-1.5 justify-center sm:justify-start text-[var(--accent-primary)]">
                  <Sparkles size={16} />
                  <span className="text-[10px] font-bold uppercase tracking-wider">
                    Plan & Capacity
                  </span>
                </div>
                <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl mt-0.5">
                  Choose your plan
                </h1>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Select your workspace tier matching your team&apos;s security and scanning capacity.
                </p>
              </div>

              {/* Segmented audience switcher (only rendered when explicit change callback provided) */}
              {onAudienceChange && (
                <div className="inline-flex self-center sm:self-auto rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface-2)] p-1">
                  <button
                    type="button"
                    onClick={() => onAudienceChange('individual')}
                    className={cn(
                      'rounded-md px-3 py-1.5 text-xs font-semibold transition-all',
                      audience === 'individual'
                        ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    Individual
                  </button>
                  <button
                    type="button"
                    onClick={() => onAudienceChange('business')}
                    className={cn(
                      'rounded-md px-3 py-1.5 text-xs font-semibold transition-all',
                      audience === 'business'
                        ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    Teams & Business
                  </button>
                </div>
              )}
            </div>

            {error && (
              <FormAlert variant="error" title="Error" className="py-2 text-xs">
                {error}
              </FormAlert>
            )}

            <FormAlert variant="info" title="Workspace Subscription" className="py-2 text-xs">
              Your tier sets initial quotas and scan concurrency. You can adjust your plan at any time from Organization Settings.
            </FormAlert>

            {loading ? (
              <div className="flex items-center justify-center gap-3 py-8">
                <Loader2 size={20} className="animate-spin text-muted-foreground" aria-hidden="true" />
                <p className="text-sm text-muted-foreground">Loading plans…</p>
              </div>
            ) : (
              <div
                role="radiogroup"
                aria-label="Choose a plan"
                className="grid grid-cols-1 gap-3 md:grid-cols-3 md:items-stretch"
              >
                {plans.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    selected={plan.id === selectedId}
                    onSelect={() => setSelectedId(plan.id)}
                  />
                ))}
              </div>
            )}

            <AuthActions
              className="mt-1"
              primary={
                <Button
                  variant="primary"
                  size="md"
                  fullWidth
                  icon={submitting ? undefined : ArrowRight}
                  disabled={!selected || submitting}
                  onClick={() => selected && onSelect(selected)}
                >
                  {submitting ? (
                    <span className="flex items-center gap-2">
                      <Loader2 size={16} className="animate-spin" />
                      <span>Setting up plan…</span>
                    </span>
                  ) : selected ? (
                    `Continue with ${selected.name}`
                  ) : (
                    'Select a plan to continue'
                  )}
                </Button>
              }
            />
          </AuthSection>
        </AuthPanel>
      </div>
    </div>
  );
}

// ─── Plan card ───────────────────────────────────────────────────────────────

interface PlanCardProps {
  plan: OnboardingPlan;
  selected: boolean;
  onSelect: () => void;
}

function PlanCard({ plan, selected, onSelect }: PlanCardProps) {
  const Icon = getPlanTierIcon(plan.id);

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'relative flex h-full flex-col justify-between gap-3 rounded-xl border p-4 text-left transition-all duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
        selected
          ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] ring-1 ring-[var(--accent-primary)] shadow-sm'
          : plan.highlighted
            ? 'border-[var(--accent-border)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-hover)]'
            : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]',
      )}
    >
      {plan.highlighted ? (
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-[var(--accent-primary)] px-2.5 py-0.5 text-[9px] font-bold text-white shadow-sm uppercase tracking-wide">
          Recommended
        </span>
      ) : null}

      <div className="flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                selected || plan.highlighted
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)]'
                  : 'bg-[var(--bg-hover)] text-muted-foreground border-[var(--border-default)]'
              )}
            >
              <Icon size={16} strokeWidth={2} />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="text-sm font-semibold text-foreground">{plan.name}</p>
              <p className="text-[11px] text-muted-foreground line-clamp-1">{plan.tagline}</p>
            </div>
          </div>
          {selected ? (
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white mt-1">
              <Check size={10} strokeWidth={3} aria-hidden="true" />
            </span>
          ) : (
            <span className="h-4 w-4 shrink-0 rounded-full border border-[var(--border-strong)] mt-1" />
          )}
        </div>

        <div className="pt-0.5">
          <p className="text-xl font-bold tracking-tight text-foreground">{plan.priceLabel}</p>
          <p className="text-[11px] leading-snug text-muted-foreground mt-0.5 line-clamp-2">{plan.description}</p>
        </div>

        {/* Quotas matrix matching admin control plane template */}
        <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface-2)]/70 p-2 text-[11px]">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Users size={13} className="shrink-0 text-[var(--accent-primary)]" />
            <span>Seats: <strong className="text-foreground font-semibold">{plan.seatLimit ?? 'Unlimited'}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Target size={13} className="shrink-0 text-[var(--accent-primary)]" />
            <span>Targets: <strong className="text-foreground font-semibold">{plan.maxTargets ?? 'Unlimited'}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Clock size={13} className="shrink-0 text-amber-500" />
            <span>Daily: <strong className="text-foreground font-semibold">{plan.maxScansPerDay ?? 'Unlimited'}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <ChartLineUp size={13} className="shrink-0 text-emerald-500" />
            <span>Monthly: <strong className="text-foreground font-semibold">{plan.maxScansPerMonth ? plan.maxScansPerMonth.toLocaleString() : 'Unlimited'}</strong></span>
          </div>
        </div>
      </div>

      <ul className="flex flex-col gap-1.5 border-t border-[var(--border-default)] pt-2.5">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-1.5 text-[11px] leading-tight text-muted-foreground">
            <CheckCircle2
              size={12}
              strokeWidth={2.25}
              className="mt-0.5 shrink-0 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
    </button>
  );
}

export default PlanStep;
