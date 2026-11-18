'use client';

import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import {
  Zap,
  ShieldCheck,
  Target,
  Clock,
  ArrowUpRight,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';

import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { useState, useRef } from 'react';
import { PlanUsageModal } from './PlanUsageModal';

export function PlanUsageCard() {
  const { isPlatformAdmin, orgRole } = useAuth();
  const { isPersonalContext } = usePersonalContext();
  const { data: policy } = useOrganizationPolicy();
  const [modalOpen, setModalOpen] = useState(false);
  const detailsBtnRef = useRef<HTMLButtonElement>(null);

  const canManageBilling = isPersonalContext || isPlatformAdmin || orgRole === 'owner' || orgRole === 'admin';

  const isOrgWorkspace = policy?.scope === 'organization' || (!policy?.scope && Boolean(policy?.organization_id && !policy?.organization_id.startsWith('personal')));
  const planTier = (policy?.plan?.tier ?? 'FREE').toUpperCase();
  const planName = policy?.plan?.name ?? (planTier === 'FREE' ? (isOrgWorkspace ? 'Free Basic Plan' : 'Free Plan') : `${planTier} Plan`);

  // Quotas authoritatively resolved from server policy
  const dailyQuota = policy?.quotas?.scans_per_day;
  const monthlyQuota = policy?.quotas?.scans_per_month;
  const targetQuota = policy?.quotas?.targets;

  const dailyUsed = dailyQuota?.used ?? 0;
  const dailyLimit = dailyQuota?.limit ?? null;
  const dailyPct = dailyLimit && dailyLimit > 0 ? Math.min(100, Math.round((dailyUsed / dailyLimit) * 100)) : 0;

  const monthlyUsed = monthlyQuota?.used ?? 0;
  const monthlyLimit = monthlyQuota?.limit ?? null;
  const monthlyPct = monthlyLimit && monthlyLimit > 0 ? Math.min(100, Math.round((monthlyUsed / monthlyLimit) * 100)) : 0;

  const targetUsed = targetQuota?.used ?? 0;
  const targetLimit = targetQuota?.limit ?? null;
  const targetPct = targetLimit && targetLimit > 0 ? Math.min(100, Math.round((targetUsed / targetLimit) * 100)) : 0;

  if (isPlatformAdmin) {
    return (
      <section className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-4 py-2.5 sm:py-3 shadow-xs">
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
          {/* Identity & Scope Info */}
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--status-success)] text-white shadow-2xs">
              <ShieldCheck size={15} strokeWidth={2.5} className="text-white" />
            </span>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              <span className="font-mono text-xs font-bold text-[var(--text-primary)] whitespace-nowrap">
                Platform Control Plane
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-success)] px-2 py-0.2 text-[9.5px] font-mono font-bold text-white shadow-xs">
                UNCONSTRAINED
              </span>
              <span className="hidden xl:inline text-[var(--border-default)]">·</span>
              <span className="hidden xl:inline text-xs text-[var(--text-muted)] truncate max-w-md">
                Unrestricted platform privileges active across all scanner engines and quota allocations.
              </span>
            </div>
          </div>

          {/* Telemetry Indicator & Actions */}
          <div className="flex items-center gap-3 shrink-0 ml-auto sm:ml-0">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-mono text-[var(--text-secondary)]">
              <span className="size-1.5 rounded-full bg-[var(--status-success)] animate-pulse" />
              <span>All Quotas Bypassed</span>
            </span>

            <Link
              href="/admin/plans"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)] transition-all hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] shadow-2xs no-underline"
            >
              <span>Manage Plans</span>
              <ArrowUpRight size={12} strokeWidth={2.2} />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const scopeLabel = isOrgWorkspace ? (policy?.organization_name || 'Organization Workspace') : 'Personal Workspace';

  return (
    <>
      <section aria-labelledby="plan-usage-title" className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-2.5 bg-[var(--bg-elevated)]/40">
          <div className="flex items-center gap-3">
            <span className="flex size-8 items-center justify-center rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] shadow-2xs">
              <Zap size={16} strokeWidth={2.2} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="plan-usage-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
                  Plan & Usage
                </h2>
                <span className="rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] font-mono font-bold text-[var(--text-secondary)]">
                  {scopeLabel}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-sm font-bold text-[var(--text-primary)]">{planName}</span>
                <span className="rounded-md bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] px-1.5 py-0.2 text-[10px] font-mono font-bold">
                  {planTier}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              ref={detailsBtnRef}
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] shadow-2xs cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <span>View details</span>
            </button>
            {canManageBilling && (
              <Link
                href="/dashboard/billing"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] shadow-2xs no-underline transition-all"
              >
                Manage
              </Link>
            )}
          </div>
        </div>

      {/* Quota Exceeded Callout */}
      {dailyLimit !== null && dailyUsed >= dailyLimit && (
        <div className="mx-5 mt-4 p-3 rounded-xl bg-[var(--warning-surface)] border border-[var(--warning-border)] flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-[var(--warning-text)] font-medium">
            <AlertTriangle size={15} className="shrink-0 text-[var(--status-warning)]" />
            <span>
              <strong>Daily Scan Quota Exhausted ({dailyUsed}/{dailyLimit}):</strong> Limit reached for today (resets at 00:00 UTC).
            </span>
          </div>
          <Link
            href="/dashboard/billing"
            className="shrink-0 px-2.5 py-1 rounded-lg bg-[color-mix(in_srgb,var(--status-warning)_20%,transparent)] hover:bg-[color-mix(in_srgb,var(--status-warning)_30%,transparent)] text-[var(--warning-text)] text-[11px] font-bold no-underline transition-all"
          >
            Upgrade
          </Link>
        </div>
      )}

      {/* Quota Progress Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)] p-3.5 sm:p-4 gap-3.5 md:gap-0">
        {/* Daily Scans */}
        <div className="flex flex-col justify-between md:px-4 first:pl-0 last:pr-0">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
              <Clock size={13} strokeWidth={2.2} className="text-[var(--accent-primary)]" />
              Daily scans
            </span>
            <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
              {dailyLimit !== null ? `${dailyUsed} / ${dailyLimit}` : `${dailyUsed} (Unlimited)`}
            </span>
          </div>
          <div className="mt-2.5">
            <div
              className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
              role="progressbar"
              aria-valuenow={dailyUsed}
              aria-valuemin={0}
              aria-valuemax={dailyLimit ?? 100}
              aria-label="Daily scan quota usage"
            >
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${dailyLimit ? dailyPct : 10}%`,
                  backgroundColor: dailyPct >= 100 ? 'var(--status-error)' : dailyPct >= 75 ? 'var(--status-warning)' : 'var(--accent-primary)',
                }}
              />
            </div>
            <p className="mt-1.5 text-[10px] text-[var(--text-muted)] m-0">
              {dailyLimit && dailyUsed >= dailyLimit
                ? 'Daily quota reached • Resets at 00:00 UTC'
                : 'Resets daily at 00:00 UTC'}
            </p>
          </div>
        </div>

        {/* Monthly Scans */}
        <div className="flex flex-col justify-between md:px-4 first:pl-0 last:pr-0">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
              <Zap size={13} strokeWidth={2.2} className="text-[var(--accent-primary)]" />
              Monthly scans
            </span>
            <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
              {monthlyLimit !== null ? `${monthlyUsed} / ${monthlyLimit}` : `${monthlyUsed} (Unlimited)`}
            </span>
          </div>
          <div className="mt-2.5">
            <div
              className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
              role="progressbar"
              aria-valuenow={monthlyUsed}
              aria-valuemin={0}
              aria-valuemax={monthlyLimit ?? 100}
              aria-label="Monthly scan quota usage"
            >
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${monthlyLimit ? monthlyPct : 10}%`,
                  backgroundColor: monthlyPct >= 100 ? 'var(--status-error)' : monthlyPct >= 75 ? 'var(--status-warning)' : 'var(--accent-primary)',
                }}
              />
            </div>
            <p className="mt-1.5 text-[10px] text-[var(--text-muted)] m-0">
              {monthlyLimit ? `${Math.max(0, monthlyLimit - monthlyUsed)} remaining this month` : 'Unlimited monthly scans'}
            </p>
          </div>
        </div>

        {/* Active Targets */}
        <div className="flex flex-col justify-between md:px-4 first:pl-0 last:pr-0">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
              <Target size={13} strokeWidth={2.2} className="text-[var(--accent-primary)]" />
              Target assets
            </span>
            <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
              {targetLimit !== null ? `${targetUsed} / ${targetLimit}` : `${targetUsed} (Unlimited)`}
            </span>
          </div>
          <div className="mt-2.5">
            <div
              className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
              role="progressbar"
              aria-valuenow={targetUsed}
              aria-valuemin={0}
              aria-valuemax={targetLimit ?? 100}
              aria-label="Target assets quota usage"
            >
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${targetLimit ? targetPct : 10}%`,
                  backgroundColor: targetPct >= 100 ? 'var(--status-error)' : targetPct >= 75 ? 'var(--status-warning)' : 'var(--accent-primary)',
                }}
              />
            </div>
            <p className="mt-1.5 text-[10px] text-[var(--text-muted)] m-0">
              {targetLimit ? `${Math.max(0, targetLimit - targetUsed)} target slots remaining` : 'Unlimited target monitoring'}
            </p>
          </div>
        </div>
      </div>
    </section>

    {/* Plan & Usage Center Modal */}
    <PlanUsageModal
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      policy={policy}
      triggerRef={detailsBtnRef}
    />
  </>
  );
}
