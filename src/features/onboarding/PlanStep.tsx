'use client';

/**
 * src/features/onboarding/PlanStep.tsx
 *
 * FE-ONB-V2-1 (Part 2) — the "Choose your plan" step.
 *
 * UI-ONLY by design (per spec): presents STATIC/DUMMY plan cards
 * (FREE / PROFESSIONAL / ENTERPRISE). It never calls a billing API, never
 * persists a plan to the backend, creates no Entitlement records and no
 * subscriptions, and never charges the user. The temporary selection is kept
 * in local component state until the primary action fires
 * `onSelect(plan)` — the orchestrator (OnboardingGate) stores it in the
 * frontend-only onboarding store.
 *
 * Production UX despite the static data: existing auth design system
 * (AuthPanel / AuthSection / AuthActions / Button / FormAlert), a wider
 * (max-w-5xl) column than the shared 440px AuthContainer so the 3-card
 * grid has room, an Account→Consent→Workspace→Plan progress readout,
 * consistent typography and spacing, responsive 1→3 column card grid, a
 * clear selected state, a loading state for the future real API seam
 * (`loading` prop), and accessible radio-group semantics.
 *
 * The wording deliberately avoids implying these are active subscriptions:
 * "Choose your plan", and an info notice that plan activation and billing
 * are handled later.
 */

import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Loader2 } from 'lucide-react';

import { Button } from '@/features/auth/components/buttons';
import { FormAlert } from '@/features/auth/components/feedback';
import { AuthActions, AuthPanel, AuthSection } from '@/features/auth/layouts';
import { cn } from '@/lib/cn';

import type { OnboardingPlan } from './onboardingTypes';

export interface PlanStepProps {
  /** Plans to present — today fed by the static DUMMY_PLANS (plans.ts). */
  plans: OnboardingPlan[];
  /** Set while the (future) real plan catalog loads. */
  loading?: boolean;
  /** Called with the chosen plan. UI-only — the caller stores it in frontend
   *  onboarding state; nothing is charged or persisted to a billing backend. */
  onSelect: (plan: OnboardingPlan) => void;
  /** Optional back action, rendered as the secondary button below Continue. */
  onBack?: () => void;
}

export function PlanStep({ plans, loading = false, onSelect, onBack }: PlanStepProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = plans.find((p) => p.id === selectedId) ?? null;

  return (
    // Wider than the shared 440px AuthContainer column (AuthContent/
    // AuthContainer) — three plan cards need real room to breathe. Same
    // `auth-layout` chrome (focus-ring scoping) and `auth-slide-up` entrance
    // as CenteredAuthenticationShell, just a wider inner column, kept local
    // to this one step rather than widening the shared auth layout.
    <main className="auth-layout min-h-screen w-full">
      <div className="auth-slide-up flex min-w-0 w-full flex-col items-center px-4 py-10 sm:py-14">
        <div className="mx-auto w-full max-w-5xl">
          <OnboardingStepper />

          <AuthPanel className="mt-6 p-6 sm:p-8">
            <AuthSection>
              <div className="flex flex-col gap-1.5 text-center sm:text-left">
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  Choose your plan
                </h1>
                <p className="text-sm text-muted-foreground">
                  Your workspace is ready. Choose a plan to shape your experience — plan activation
                  and billing are handled later.
                </p>
              </div>

              <FormAlert variant="info" title="No billing yet" className="py-2.5">
                Your selection is a temporary starting choice. No payment is taken today.
              </FormAlert>

              {loading ? (
                <div className="flex items-center gap-3 py-6">
                  <Loader2 size={20} className="animate-spin text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">Loading plans…</p>
                </div>
              ) : (
                <div
                  role="radiogroup"
                  aria-label="Choose a plan"
                  className="grid grid-cols-1 gap-4 md:grid-cols-3 md:items-stretch"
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
                primary={
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    icon={ArrowRight}
                    disabled={!selected}
                    onClick={() => selected && onSelect(selected)}
                  >
                    {selected ? `Continue with ${selected.name}` : 'Select a plan to continue'}
                  </Button>
                }
                secondary={
                  onBack ? (
                    <Button variant="secondary" size="lg" fullWidth icon={ArrowLeft} onClick={onBack}>
                      Back
                    </Button>
                  ) : undefined
                }
              />
            </AuthSection>
          </AuthPanel>
        </div>
      </div>
    </main>
  );
}

// ─── Progress stepper — Account → Consent → Workspace → Plan ─────────────────
// No onboarding-wide step-indicator component exists yet (each stage is its
// own screen with no shared progress state), so this is a small, local,
// presentational readout: every step up to and including the current one is
// complete/active by construction (a user only ever reaches PlanStep after
// finishing the ones before it), so no step-tracking state is needed.

const ONBOARDING_STEPS = ['Account', 'Consent', 'Workspace', 'Plan'] as const;

function OnboardingStepper() {
  const currentIndex = ONBOARDING_STEPS.indexOf('Plan');

  return (
    <ol className="flex items-center justify-center gap-2 sm:gap-3" aria-label="Onboarding progress">
      {ONBOARDING_STEPS.map((step, i) => {
        const done = i < currentIndex;
        const active = i === currentIndex;
        return (
          <li key={step} className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold',
                  done && 'bg-[var(--accent-primary)] text-primary-foreground',
                  active && 'border-2 border-[var(--accent-primary)] text-[var(--accent-primary)]',
                  !done && !active && 'border border-[var(--border-default)] text-muted-foreground',
                )}
                aria-hidden="true"
              >
                {done ? <Check size={11} strokeWidth={3} /> : i + 1}
              </span>
              <span
                className={cn(
                  'text-xs font-medium',
                  active ? 'text-foreground' : done ? 'text-secondary-foreground' : 'text-muted-foreground',
                )}
                aria-current={active ? 'step' : undefined}
              >
                {step}
              </span>
            </div>
            {i < ONBOARDING_STEPS.length - 1 && (
              <span className="h-px w-4 shrink-0 bg-[var(--border-default)] sm:w-8" aria-hidden="true" />
            )}
          </li>
        );
      })}
    </ol>
  );
}

// ─── Plan card ───────────────────────────────────────────────────────────────
// Accessible radio semantics: each card is a real <button role="radio"> with
// aria-checked, wrapped in a radiogroup — Tab moves between cards, Space/Enter
// selects. The selected state is unmistakable (indigo border + ring + check).

interface PlanCardProps {
  plan: OnboardingPlan;
  selected: boolean;
  onSelect: () => void;
}

function PlanCard({ plan, selected, onSelect }: PlanCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'relative flex h-full flex-col gap-4 rounded-xl border p-6 text-left transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
        selected
          ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] ring-1 ring-[var(--accent-primary)]'
          : plan.highlighted
            ? 'border-[var(--accent-border)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-hover)]'
            : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]',
      )}
    >
      {plan.highlighted ? (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-semibold text-primary-foreground shadow-sm">
          Most popular
        </span>
      ) : null}

      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-sm font-semibold text-foreground">{plan.name}</p>
          <p className="text-xs text-muted-foreground">{plan.tagline}</p>
        </div>
        {selected ? (
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check size={12} strokeWidth={3} aria-hidden="true" />
          </span>
        ) : (
          <span className="h-5 w-5 shrink-0 rounded-full border-2 border-[var(--border-strong)]" aria-hidden="true" />
        )}
      </div>

      <p className="text-xl font-semibold tracking-tight text-foreground">{plan.priceLabel}</p>
      <p className="text-xs leading-relaxed text-muted-foreground">{plan.description}</p>

      <ul className="flex flex-col gap-2 border-t border-[var(--border-default)] pt-4">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <Check
              size={12}
              strokeWidth={2.5}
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
