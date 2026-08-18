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
    <div className="space-y-5">
      {/* Primary & Secondary Action Block */}
      <div className="p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] space-y-4 shadow-xs">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">
          Security Operations
        </span>

        {/* Primary Action Button */}
        <Link
          href="/dashboard/scans/new"
          className="w-full flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] text-xs sm:text-sm font-bold transition-all shadow-xs no-underline"
        >
          <ScanSearch size={16} /> <span>Launch Security Scan</span>
        </Link>

        {/* Action Grid */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border-subtle)]">
          <Link
            href="/dashboard/targets"
            className="flex items-center gap-2 p-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors no-underline"
          >
            <Target size={15} className="text-[var(--sev-low-text)]" />
            <span>Add Target</span>
          </Link>

          <Link
            href="/dashboard/findings"
            className="flex items-center gap-2 p-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors no-underline"
          >
            <AlertTriangle size={15} className="text-[var(--sev-critical-text)]" />
            <span>Findings</span>
          </Link>

          <Link
            href="/dashboard/reports"
            className="flex items-center gap-2 p-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors no-underline"
          >
            <FileText size={15} className="text-[var(--accent-primary-text)]" />
            <span>Reports</span>
          </Link>

          <button
            type="button"
            onClick={() => onTabChange?.('members')}
            className="flex items-center gap-2 p-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors text-left cursor-pointer"
          >
            <UserPlus size={15} className="text-[var(--status-success)]" />
            <span>Invite Team</span>
          </button>
        </div>
      </div>

      {/* Subtle Plan / Resource Indicator */}
      <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] flex flex-col gap-3 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
            Subscription
          </span>
          <span className="text-xs font-bold text-[var(--text-primary)] font-mono px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)]">
            {planName}
          </span>
        </div>

        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-subtle)]">
          <span className="font-medium">Usage Summary</span>
          <span className="font-mono text-[var(--text-muted)] font-bold">
            {membersCount}/{membersLimit} members · {targetsCount}/{targetsLimit} targets
          </span>
        </div>

        <button
          type="button"
          onClick={() => onTabChange?.('billing')}
          className="inline-flex items-center justify-between text-xs font-bold text-[var(--accent-primary-text)] hover:underline pt-1 cursor-pointer"
        >
          <span>Manage quotas &amp; billing</span>
          <ArrowRight size={13} />
        </button>
      </div>
    </div>
  );
}
