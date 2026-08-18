'use client';

import Link from 'next/link';
import { ScanSearch, Target, AlertTriangle, FileText, UserPlus, ArrowRight } from 'lucide-react';
import type { Org, OrgStats } from '../services/org.service';
import type { EffectiveOrganizationPolicy } from '@/types/entitlements.types';

interface OrgQuickActionsProps {
  org: Org;
  stats: OrgStats | null;
  policy: EffectiveOrganizationPolicy | undefined;
  onTabChange?: (tab: string) => void;
}

export function OrgQuickActions({ org, stats, policy, onTabChange }: OrgQuickActionsProps) {
  const quotas = policy?.quotas;
  const planName = policy?.plan?.name || (org.plan ? org.plan.toUpperCase() : 'FREE');

  const membersCount = quotas?.members?.used ?? stats?.members ?? 1;
  const membersLimit = quotas?.members?.unlimited ? '∞' : (quotas?.members?.limit ?? org.limits?.max_members ?? '—');

  const targetsCount = quotas?.targets?.used ?? stats?.targets ?? 0;
  const targetsLimit = quotas?.targets?.unlimited ? '∞' : (quotas?.targets?.limit ?? org.limits?.max_targets ?? '—');

  return (
    <div className="space-y-4">
      {/* Primary & Secondary Action Block */}
      <div className="p-5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] space-y-4">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
          Security Operations
        </span>

        {/* Primary Action Button */}
        <Link
          href="/dashboard/scans/new"
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] text-xs font-semibold transition-colors shadow-sm"
        >
          <ScanSearch size={15} /> Launch Security Scan
        </Link>

        {/* Action Grid */}
        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[var(--border-subtle)]">
          <Link
            href="/dashboard/targets"
            className="flex items-center gap-2 p-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
          >
            <Target size={14} className="text-[var(--sev-low-text)]" />
            <span>Add Target</span>
          </Link>

          <Link
            href="/dashboard/findings"
            className="flex items-center gap-2 p-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
          >
            <AlertTriangle size={14} className="text-[var(--sev-critical-text)]" />
            <span>Findings</span>
          </Link>

          <Link
            href="/dashboard/reports"
            className="flex items-center gap-2 p-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
          >
            <FileText size={14} className="text-[var(--accent-primary-text)]" />
            <span>Reports</span>
          </Link>

          <button
            type="button"
            onClick={() => onTabChange?.('members')}
            className="flex items-center gap-2 p-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors text-left"
          >
            <UserPlus size={14} className="text-[var(--status-success)]" />
            <span>Invite Team</span>
          </button>
        </div>
      </div>

      {/* Subtle Plan / Resource Indicator (De-emphasized from main hierarchy) */}
      <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider">
            Subscription
          </span>
          <span className="text-xs font-semibold text-[var(--text-primary)] font-mono">
            {planName}
          </span>
        </div>

        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] pt-1 border-t border-[var(--border-subtle)]">
          <span>Usage Summary</span>
          <span className="font-mono text-[var(--text-muted)]">
            {membersCount}/{membersLimit} members · {targetsCount}/{targetsLimit} targets
          </span>
        </div>

        <button
          type="button"
          onClick={() => onTabChange?.('billing')}
          className="inline-flex items-center justify-between text-xs font-medium text-[var(--accent-primary-text)] hover:underline pt-1"
        >
          <span>Manage quotas &amp; billing</span>
          <ArrowRight size={12} />
        </button>
      </div>
    </div>
  );
}
