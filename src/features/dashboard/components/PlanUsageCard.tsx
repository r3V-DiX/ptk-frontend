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
  AlertTriangle,
  type LucideIcon,
} from 'lucide-react';

import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { useState, useRef } from 'react';
import { PlanUsageModal } from './PlanUsageModal';
import { Odometer } from './Odometer';
import { stagger } from './dashboard-motion';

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
      <section className="db-card db-rv px-4 py-3 sm:px-[22px]">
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

  const meters: QuotaMeterProps[] = [
    {
      key: 'daily',
      label: 'Daily scans',
      icon: Clock,
      used: dailyUsed,
      limit: dailyLimit,
      pct: dailyPct,
      unit: 'scans',
      hint: dailyLimit !== null && dailyUsed >= dailyLimit ? 'Daily quota reached · resets at 00:00 UTC' : 'Resets daily at 00:00 UTC',
    },
    {
      key: 'monthly',
      label: 'Monthly scans',
      icon: Zap,
      used: monthlyUsed,
      limit: monthlyLimit,
      pct: monthlyPct,
      unit: 'scans',
      hint: monthlyLimit !== null ? `${Math.max(0, monthlyLimit - monthlyUsed)} remaining this month` : 'Unlimited monthly scans',
    },
    {
      key: 'targets',
      label: 'Target assets',
      icon: Target,
      used: targetUsed,
      limit: targetLimit,
      pct: targetPct,
      unit: 'targets',
      hint: targetLimit !== null ? `${Math.max(0, targetLimit - targetUsed)} target slots remaining` : 'Unlimited target monitoring',
    },
  ];

  const exhausted = meters.filter((m) => m.limit !== null && m.used >= m.limit);

  return (
    <>
      <section aria-labelledby="plan-usage-title" className="db-card db-rv flex flex-col p-5 sm:p-[22px]">
        {/* Header */}
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="relative flex size-9 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary)] shadow-2xs">
              <Zap size={17} strokeWidth={2.2} />
              {exhausted.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex size-2.5">
                  <span className="plan-ping absolute inline-flex size-full rounded-full bg-[var(--status-error)]" />
                  <span className="relative inline-flex size-2.5 rounded-full border-2 border-[var(--bg-card)] bg-[var(--status-error)]" />
                </span>
              )}
            </span>
            <div className="min-w-0">
              <h2 id="plan-usage-title" className="m-0 truncate text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                Plan &amp; Usage
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                <span className="max-w-[200px] truncate" title={scopeLabel}>{scopeLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[var(--text-secondary)]">{planName}</span>
                <span className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-1.5 py-px font-mono text-[10px] font-bold text-[var(--accent-primary)]">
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
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] shadow-2xs transition-all hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
            >
              View details
            </button>
            {canManageBilling && (
              <Link
                href="/dashboard/billing"
                className="db-lnk inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white no-underline shadow-2xs transition-all hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
              >
                {exhausted.length > 0 ? 'Upgrade' : 'Manage'}
                <ArrowUpRight size={12} strokeWidth={2.4} className="db-arr" />
              </Link>
            )}
          </div>
        </div>

        {/* Limit-reached callout */}
        {exhausted.length > 0 && (
          <div
            role="status"
            style={stagger(0)}
            className="db-in mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--warning-border)] bg-[var(--warning-surface)] px-3.5 py-2.5 text-xs"
          >
            <div className="flex min-w-0 items-start gap-2.5 font-medium text-[var(--warning-text)]">
              <AlertTriangle size={15} className="mt-px shrink-0 text-[var(--status-warning)]" />
              <span>
                <strong>Limit reached: </strong>
                {exhausted.map((m) => m.label.toLowerCase()).join(', ')}.{' '}
                {canManageBilling ? 'Upgrade your plan to keep scanning and adding targets.' : 'Contact a workspace admin to raise your limits.'}
              </span>
            </div>
          </div>
        )}

        {/* Quota meters */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[var(--border-subtle)]">
          {meters.map((m, i) => (
            <QuotaMeter key={m.key} {...m} index={i} />
          ))}
        </div>
      </section>

      <PlanUsageModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        policy={policy}
        triggerRef={detailsBtnRef}
      />
    </>
  );
}

interface QuotaMeterProps {
  key?: string;
  label: string;
  icon: LucideIcon;
  used: number;
  limit: number | null;
  pct: number;
  unit: string;
  hint: string;
}

function QuotaMeter({ label, icon: Icon, used, limit, pct, hint, index }: QuotaMeterProps & { index: number }) {
  const unlimited = limit === null;
  const full = !unlimited && pct >= 100;
  const warn = !unlimited && !full && pct >= 75;
  const color = full ? 'var(--status-error)' : warn ? 'var(--status-warning)' : 'var(--accent-primary)';
  const status = unlimited ? 'Unlimited' : full ? 'Limit reached' : warn ? 'Near limit' : `${pct}% used`;

  return (
    <div style={stagger(index + 1)} className="db-in flex min-w-0 flex-col gap-2.5 md:px-5 md:first:pl-0 md:last:pr-0">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
          <span
            className="flex size-6 items-center justify-center rounded-md"
            style={{ background: `color-mix(in srgb, ${color} 12%, transparent)`, color }}
          >
            <Icon size={13} strokeWidth={2.3} />
          </span>
          {label}
        </span>
        <span className="font-mono text-xs font-bold tabular-nums text-[var(--text-primary)]">
          <Odometer value={used} />
          <span className="text-[var(--text-muted)]"> / {unlimited ? '∞' : limit}</span>
        </span>
      </div>

      <div
        className="db-track"
        role="progressbar"
        aria-label={`${label} usage`}
        aria-valuenow={used}
        aria-valuemin={0}
        aria-valuemax={limit ?? undefined}
        aria-valuetext={unlimited ? `${used} used, unlimited` : `${used} of ${limit} used`}
      >
        <div
          className="db-fill"
          style={{
            ...stagger(index),
            width: unlimited ? '100%' : `${Math.max(pct, used > 0 ? 3 : 0)}%`,
            background: unlimited
              ? 'repeating-linear-gradient(90deg, var(--accent-primary) 0 6px, transparent 6px 10px)'
              : color,
            opacity: unlimited ? 0.35 : 1,
          }}
        />
      </div>

      <div className="flex items-center justify-between gap-2 text-[10.5px]">
        <span className="truncate text-[var(--text-muted)]">{hint}</span>
        <span className="shrink-0 font-mono font-semibold" style={{ color: full || warn ? color : 'var(--text-muted)' }}>
          {status}
        </span>
      </div>
    </div>
  );
}
