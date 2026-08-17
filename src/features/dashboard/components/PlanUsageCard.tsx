'use client';

import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import {
  Lightning,
  ShieldCheck,
  Target,
  Clock,
  ArrowUpRight,
  Sparkle,
} from '@phosphor-icons/react';

export function PlanUsageCard() {
  const { isPlatformAdmin } = useAuth();
  const { data: policy } = useOrganizationPolicy();

  const planTier = (policy?.plan?.tier ?? 'FREE').toUpperCase();
  const planName = policy?.plan?.name ?? (planTier === 'FREE' ? 'Community Free' : `${planTier} Plan`);

  // Quotas from server
  const dailyQuota = policy?.quotas?.scans_per_day;
  const monthlyQuota = policy?.quotas?.scans_per_month;
  const targetQuota = policy?.quotas?.targets;

  const dailyUsed = dailyQuota?.used ?? 0;
  const dailyLimit = dailyQuota?.limit ?? (planTier === 'FREE' ? 4 : planTier === 'PRO' ? 50 : null);
  const dailyPct = dailyLimit ? Math.min(100, Math.round((dailyUsed / dailyLimit) * 100)) : 0;

  const monthlyUsed = monthlyQuota?.used ?? 0;
  const monthlyLimit = monthlyQuota?.limit ?? (planTier === 'FREE' ? 50 : planTier === 'PRO' ? 500 : null);
  const monthlyPct = monthlyLimit ? Math.min(100, Math.round((monthlyUsed / monthlyLimit) * 100)) : 0;

  const targetUsed = targetQuota?.used ?? 0;
  const targetLimit = targetQuota?.limit ?? (planTier === 'FREE' ? 10 : planTier === 'PRO' ? 50 : null);
  const targetPct = targetLimit ? Math.min(100, Math.round((targetUsed / targetLimit) * 100)) : 0;

  if (isPlatformAdmin) {
    return (
      <section className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface-1)] p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-400">
              <ShieldCheck size={20} weight="fill" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">Platform Control Plane</h3>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                  UNCONSTRAINED
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                You have unrestricted platform administration privileges across all scanner tools, reports, and quota limits.
              </p>
            </div>
          </div>
          <Link
            href="/admin/plans"
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface-2)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
          >
            Manage Plans <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>
    );
  }

  const isOrgWorkspace = policy?.scope === 'organization' || (!policy?.scope && Boolean(policy?.organization_id && !policy?.organization_id.startsWith('personal')));
  const scopeLabel = isOrgWorkspace ? (policy?.organization_name || 'Organization Workspace') : 'Personal Account';
  const planAudience = isOrgWorkspace ? 'Team / Organization' : 'Individual';

  return (
    <section aria-labelledby="plan-usage-title" className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface-1)] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] px-5 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-7 items-center justify-center rounded bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
            <Lightning size={16} weight="fill" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 id="plan-usage-title" className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {isOrgWorkspace ? 'Organization Subscription & Pooled Usage' : 'Personal Account Plan & Usage'}
              </h2>
              <span className="rounded bg-[var(--bg-surface-3)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                {scopeLabel}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-sm font-bold text-[var(--text-primary)]">{planName}</span>
              <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                planTier === 'ENTERPRISE'
                  ? 'bg-purple-500/20 text-purple-300'
                  : planTier === 'PRO'
                  ? 'bg-blue-500/20 text-blue-300'
                  : 'bg-[var(--bg-surface-3)] text-[var(--text-secondary)]'
              }`}>
                {planTier} ({planAudience})
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {planTier !== 'ENTERPRISE' && (
            <Link
              href="/pricing"
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-opacity hover:opacity-90"
            >
              <Sparkle size={13} weight="fill" /> Upgrade Plan
            </Link>
          )}
          <Link
            href="/dashboard/settings?tab=plan"
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface-2)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            Details
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-3">
        {/* Daily Scans */}
        <div className="flex flex-col justify-between rounded-md border border-[var(--border-default)] bg-[var(--bg-surface-2)] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <Clock size={14} /> {isOrgWorkspace ? 'Org Daily Scans' : 'Personal Daily Scans'}
            </span>
            <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
              {dailyLimit !== null ? `${dailyUsed} / ${dailyLimit}` : `${dailyUsed} (Unlimited)`}
            </span>
          </div>
          <div className="mt-2.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-3)]">
              <div
                className={`h-full transition-all duration-300 ${
                  dailyPct >= 100 ? 'bg-rose-500' : dailyPct >= 75 ? 'bg-amber-500' : 'bg-[var(--accent-primary)]'
                }`}
                style={{ width: `${dailyLimit ? dailyPct : 10}%` }}
              />
            </div>
            <p className="mt-1.5 text-[10px] text-[var(--text-muted)]">
              {dailyLimit && dailyUsed >= dailyLimit
                ? `${isOrgWorkspace ? 'Team daily quota' : 'Personal daily quota'} reached • Resets at 00:00 UTC`
                : 'Quota resets daily at 00:00 UTC'}
            </p>
          </div>
        </div>

        {/* Monthly Scans */}
        <div className="flex flex-col justify-between rounded-md border border-[var(--border-default)] bg-[var(--bg-surface-2)] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <Lightning size={14} /> {isOrgWorkspace ? 'Org Monthly Scans' : 'Personal Monthly Scans'}
            </span>
            <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
              {monthlyLimit !== null ? `${monthlyUsed} / ${monthlyLimit}` : `${monthlyUsed} (Unlimited)`}
            </span>
          </div>
          <div className="mt-2.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-3)]">
              <div
                className={`h-full transition-all duration-300 ${
                  monthlyPct >= 100 ? 'bg-rose-500' : monthlyPct >= 75 ? 'bg-amber-500' : 'bg-blue-500'
                }`}
                style={{ width: `${monthlyLimit ? monthlyPct : 10}%` }}
              />
            </div>
            <p className="mt-1.5 text-[10px] text-[var(--text-muted)]">
              {monthlyLimit ? `${monthlyLimit - monthlyUsed} scans remaining this month` : 'Unlimited monthly scans'}
            </p>
          </div>
        </div>

        {/* Active Targets */}
        <div className="flex flex-col justify-between rounded-md border border-[var(--border-default)] bg-[var(--bg-surface-2)] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <Target size={14} /> {isOrgWorkspace ? 'Org Target Assets' : 'Personal Target Assets'}
            </span>
            <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
              {targetLimit !== null ? `${targetUsed} / ${targetLimit}` : `${targetUsed} (Unlimited)`}
            </span>
          </div>
          <div className="mt-2.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-3)]">
              <div
                className={`h-full transition-all duration-300 ${
                  targetPct >= 100 ? 'bg-rose-500' : targetPct >= 75 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${targetLimit ? targetPct : 10}%` }}
              />
            </div>
            <p className="mt-1.5 text-[10px] text-[var(--text-muted)]">
              {targetLimit ? `${targetLimit - targetUsed} target slots available` : 'Unlimited asset targets'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
