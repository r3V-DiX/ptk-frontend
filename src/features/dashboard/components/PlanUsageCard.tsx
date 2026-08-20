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

export function PlanUsageCard() {
  const { isPlatformAdmin } = useAuth();
  const { data: policy } = useOrganizationPolicy();

  const planTier = (policy?.plan?.tier ?? 'FREE').toUpperCase();
  const planName = policy?.plan?.name ?? (planTier === 'FREE' ? 'Community Free' : `${planTier} Plan`);

  const isOrgWorkspace = policy?.scope === 'organization' || (!policy?.scope && Boolean(policy?.organization_id && !policy?.organization_id.startsWith('personal')));

  // Quotas from server
  const dailyQuota = policy?.quotas?.scans_per_day;
  const monthlyQuota = policy?.quotas?.scans_per_month;
  const targetQuota = policy?.quotas?.targets;

  const dailyUsed = dailyQuota?.used ?? 0;
  const dailyLimit = dailyQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 20 : 4) : planTier === 'PRO' ? (isOrgWorkspace ? 50 : 20) : null);
  const dailyPct = dailyLimit ? Math.min(100, Math.round((dailyUsed / dailyLimit) * 100)) : 0;

  const monthlyUsed = monthlyQuota?.used ?? 0;
  const monthlyLimit = monthlyQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 50 : 20) : planTier === 'PRO' ? (isOrgWorkspace ? 1000 : 500) : null);
  const monthlyPct = monthlyLimit ? Math.min(100, Math.round((monthlyUsed / monthlyLimit) * 100)) : 0;

  const targetUsed = targetQuota?.used ?? 0;
  const targetLimit = targetQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 5 : 2) : planTier === 'PRO' ? (isOrgWorkspace ? 50 : 25) : null);
  const targetPct = targetLimit ? Math.min(100, Math.round((targetUsed / targetLimit) * 100)) : 0;

  if (isPlatformAdmin) {
    return (
      <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-2xs">
              <ShieldCheck size={20} strokeWidth={2.2} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Platform Control Plane</h3>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-mono font-bold text-emerald-400">
                  UNCONSTRAINED
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5">
                You have unrestricted platform administration privileges across all scanner tools, reports, and quota limits.
              </p>
            </div>
          </div>
          <Link
            href="/admin/plans"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] transition-all hover:bg-[var(--bg-hover)] shadow-2xs no-underline"
          >
            <span>Manage Plans</span>
            <ArrowUpRight size={13} strokeWidth={2.2} />
          </Link>
        </div>
      </section>
    );
  }

  const scopeLabel = isOrgWorkspace ? (policy?.organization_name || 'Organization Workspace') : 'Personal Account';
  const planAudience = isOrgWorkspace ? 'Team / Organization' : 'Individual';

  return (
    <section aria-labelledby="plan-usage-title" className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5 bg-[var(--bg-elevated)]/40">
        <div className="flex items-center gap-3">
          <span className="flex size-8 items-center justify-center rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] shadow-2xs">
            <Zap size={16} strokeWidth={2.2} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 id="plan-usage-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
                {isOrgWorkspace ? 'Organization Subscription & Pooled Usage' : 'Personal Account Plan & Usage'}
              </h2>
              <span className="rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] font-mono font-bold text-[var(--text-secondary)]">
                {scopeLabel}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-sm font-bold text-[var(--text-primary)]">{planName}</span>
              <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-mono font-bold ${
                planTier === 'ENTERPRISE'
                  ? 'bg-purple-500/15 text-purple-400 border border-purple-500/30'
                  : planTier === 'PRO'
                  ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition-all hover:opacity-90 no-underline"
            >
              <Sparkles size={13} strokeWidth={2.2} /> Upgrade Plan
            </Link>
          )}
          <Link
            href="/dashboard/settings?tab=plan"
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] shadow-2xs no-underline"
          >
            Details
          </Link>
        </div>
      </div>

      {/* Quota Exceeded Callout */}
      {dailyLimit !== null && dailyUsed >= dailyLimit && (
        <div className="mx-5 mt-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-400 font-medium">
            <AlertTriangle size={15} className="shrink-0 text-amber-400" />
            <span>
              <strong>Daily Scan Quota Exhausted ({dailyUsed}/{dailyLimit}):</strong> You have reached your limit for today. Please come back tomorrow (resets at 00:00 UTC) or upgrade to Pro for higher limits.
            </span>
          </div>
          <Link
            href="/dashboard/settings?tab=plan"
            className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[11px] font-bold no-underline transition-all"
          >
            Upgrade
          </Link>
        </div>
      )}

      {/* Quota Progress Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)] p-4 sm:p-5 gap-4 md:gap-0">
        {/* Daily Scans */}
        <div className="flex flex-col justify-between md:px-4 first:pl-0 last:pr-0">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
              <Clock size={14} strokeWidth={2.2} className="text-[var(--accent-primary)]" />
              {isOrgWorkspace ? 'Org Daily Scans' : 'Personal Daily Scans'}
            </span>
            <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
              {dailyLimit !== null ? `${dailyUsed} / ${dailyLimit}` : `${dailyUsed} (Unlimited)`}
            </span>
          </div>
          <div className="mt-2.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <div
                className={`h-full transition-all duration-300 ${
                  dailyPct >= 100 ? 'bg-rose-500' : dailyPct >= 75 ? 'bg-amber-500' : 'bg-[var(--accent-primary)]'
                }`}
                style={{ width: `${dailyLimit ? dailyPct : 10}%` }}
              />
            </div>
            <p className="mt-1.5 text-[10px] text-[var(--text-muted)] m-0">
              {dailyLimit && dailyUsed >= dailyLimit
                ? `${isOrgWorkspace ? 'Team daily quota' : 'Personal daily quota'} reached • Resets at 00:00 UTC`
                : 'Quota resets daily at 00:00 UTC'}
            </p>
          </div>
        </div>

        {/* Monthly Scans */}
        <div className="flex flex-col justify-between md:px-4 first:pl-0 last:pr-0">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
              <Zap size={14} strokeWidth={2.2} className="text-[var(--accent-primary)]" />
              {isOrgWorkspace ? 'Org Monthly Scans' : 'Personal Monthly Scans'}
            </span>
            <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
              {monthlyLimit !== null ? `${monthlyUsed} / ${monthlyLimit}` : `${monthlyUsed} (Unlimited)`}
            </span>
          </div>
          <div className="mt-2.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <div
                className={`h-full transition-all duration-300 ${
                  monthlyPct >= 100 ? 'bg-rose-500' : monthlyPct >= 75 ? 'bg-amber-500' : 'bg-[var(--accent-primary)]'
                }`}
                style={{ width: `${monthlyLimit ? monthlyPct : 10}%` }}
              />
            </div>
            <p className="mt-1.5 text-[10px] text-[var(--text-muted)] m-0">
              {monthlyLimit ? `${monthlyLimit - monthlyUsed} scans remaining this month` : 'Unlimited monthly scans'}
            </p>
          </div>
        </div>

        {/* Active Targets */}
        <div className="flex flex-col justify-between md:px-4 first:pl-0 last:pr-0">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
              <Target size={14} strokeWidth={2.2} className="text-[var(--accent-primary)]" />
              {isOrgWorkspace ? 'Org Target Assets' : 'Personal Target Assets'}
            </span>
            <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
              {targetLimit !== null ? `${targetUsed} / ${targetLimit}` : `${targetUsed} (Unlimited)`}
            </span>
          </div>
          <div className="mt-2.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <div
                className={`h-full transition-all duration-300 ${
                  targetPct >= 100 ? 'bg-rose-500' : targetPct >= 75 ? 'bg-amber-500' : 'bg-[var(--accent-primary)]'
                }`}
                style={{ width: `${targetLimit ? targetPct : 10}%` }}
              />
            </div>
            <p className="mt-1.5 text-[10px] text-[var(--text-muted)] m-0">
              {targetLimit ? `${targetLimit - targetUsed} target slots remaining` : 'Unlimited target monitoring'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
