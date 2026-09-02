'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  WarningCircle,
  Lightning,
  Sparkle,
  Check,
  ArrowRight,
  SpinnerGap,
  X,
  Clock,
  Crosshair,
} from '@phosphor-icons/react';
import { initiateRazorpayCheckout } from '@/lib/razorpay';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { useToast } from '@/contexts/toast-context';
import { useCurrency } from '@/contexts/currency-context';

export interface QuotaExhaustedModalProps {
  isOpen: boolean;
  onClose: () => void;
  quotaType?: 'daily_scans' | 'monthly_scans' | 'targets_limit' | 'tool_locked';
  toolName?: string;
  onSuccess?: () => void;
}

export function QuotaExhaustedModal({
  isOpen,
  onClose,
  quotaType = 'daily_scans',
  toolName,
  onSuccess,
}: QuotaExhaustedModalProps) {
  const { data: policy, refetch: refetchPolicy } = useOrganizationPolicy();
  const { success: toastSuccess, error: toastError } = useToast();
  const { currency, formatAmount } = useCurrency();
  const [upgrading, setUpgrading] = useState(false);

  if (!isOpen) return null;

  const isOrg = policy?.scope === 'organization';
  const targetPlanId = isOrg ? 'plan_business_smb' : 'plan_pro_researcher';
  const targetPlanName = isOrg ? 'Pentoolkit SMB' : 'Pentoolkit Pro';
  const targetPrice = isOrg ? `${formatAmount(9999)} / mo` : `${formatAmount(4999)} / mo`;

  const getTitle = () => {
    switch (quotaType) {
      case 'daily_scans':
        return 'Daily Scan Allowance Reached';
      case 'monthly_scans':
        return 'Monthly Quota Exhausted';
      case 'targets_limit':
        return 'Target Capacity Full';
      case 'tool_locked':
        return `Scanner Tool '${toolName || 'Tool'}' Requires Pro`;
      default:
        return 'Upgrade Plan Capacity';
    }
  };

  const getMessage = () => {
    switch (quotaType) {
      case 'daily_scans':
        return 'You have used all daily scans allocated to your free tier. Your daily quota automatically resets every 24 hours at 00:00 UTC, or upgrade to Pro to unlock 20 scans per day instantly.';
      case 'monthly_scans':
        return 'You have reached your workspace monthly execution limit. Upgrade to Pro for high-capacity monthly execution allowances.';
      case 'targets_limit':
        return 'You have filled all active target inventory slots. Upgrade to Pro to expand your workspace capacity to 25+ targets.';
      case 'tool_locked':
        return `The scanner tool '${toolName}' is part of our advanced suite. Upgrade to Pro to unlock the complete scanner toolsuite immediately.`;
      default:
        return 'Upgrade your workspace subscription to unlock more scans, active targets, and automated schedule pipelines.';
    }
  };

  const handleQuickUpgrade = async () => {
    setUpgrading(true);
    await initiateRazorpayCheckout({
      planId: targetPlanId,
      planName: targetPlanName,
      organizationId: isOrg ? policy?.organization_id : undefined,
      currency: currency,
      onSuccess: async () => {
        toastSuccess(`Plan successfully upgraded to ${targetPlanName}! Your updated capacity is now active.`);
        await refetchPolicy();
        setUpgrading(false);
        onClose();
        if (onSuccess) onSuccess();
      },
      onError: (err) => {
        toastError(err);
        setUpgrading(false);
      },
      onDismiss: () => {
        setUpgrading(false);
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeUp">
      <div className="w-full max-w-lg rounded-3xl bg-[var(--bg-card)] border-2 border-[var(--border-strong)] shadow-2xl p-6 sm:p-7 relative space-y-5">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
          aria-label="Close dialog"
        >
          <X size={18} />
        </button>

        {/* Icon & Heading */}
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-500 flex items-center justify-center shrink-0 shadow-sm">
            <Lightning size={24} weight="fill" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-500 block mb-1">
              Capacity Limit Encountered
            </span>
            <h3 className="text-xl font-black text-[var(--text-primary)] m-0 leading-snug">
              {getTitle()}
            </h3>
          </div>
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0">
          {getMessage()}
        </p>

        {/* Pro Plan Feature Card */}
        <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-[var(--text-primary)]">{targetPlanName}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--accent-primary-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
                RECOMMENDED
              </span>
            </div>
            <span className="text-sm font-black font-mono text-[var(--text-primary)]">
              {targetPrice} <span className="text-xs font-normal text-text-muted">/ mo</span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px] text-[var(--text-secondary)]">
            <div className="flex items-center gap-1.5">
              <Check size={13} className="text-emerald-500" weight="bold" />
              <span>20 scans / day (500/mo)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check size={13} className="text-emerald-500" weight="bold" />
              <span>25 active targets</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check size={13} className="text-emerald-500" weight="bold" />
              <span>All scanners unlocked</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check size={13} className="text-emerald-500" weight="bold" />
              <span>AI analysis & PDF export</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleQuickUpgrade}
            disabled={upgrading}
            className="w-full sm:flex-1 py-3 px-4 rounded-xl text-xs font-bold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
          >
            {upgrading ? (
              <>
                <SpinnerGap size={16} className="animate-spin" />
                <span>Opening Checkout...</span>
              </>
            ) : (
              <>
                <Sparkle size={15} weight="fill" />
                <span>Upgrade to {targetPlanName}</span>
                <ArrowRight size={14} weight="bold" />
              </>
            )}
          </button>

          <Link
            href="/dashboard/billing"
            onClick={onClose}
            className="w-full sm:w-auto py-3 px-4 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:bg-[var(--bg-hover)] transition-colors text-center no-underline"
          >
            View All Plans
          </Link>
        </div>
      </div>
    </div>
  );
}
