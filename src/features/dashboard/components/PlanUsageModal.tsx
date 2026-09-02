'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  X,
  Zap,
  ShieldCheck,
  Target,
  Clock,
  ArrowUpRight,
  Sparkles,
  Users,
  FileText,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import type { EffectiveOrganizationPolicy } from '@/types/entitlements.types';

interface PlanUsageModalProps {
  open: boolean;
  onClose: () => void;
  policy: EffectiveOrganizationPolicy | null | undefined;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
}

export function PlanUsageModal({ open, onClose, policy, triggerRef }: PlanUsageModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const { orgRole, isPlatformAdmin } = useAuth();
  const { isPersonalContext } = usePersonalContext();

  const canManageBilling = isPersonalContext || isPlatformAdmin || orgRole === 'owner' || orgRole === 'admin';

  // Focus management: move focus into modal on open, trap focus, return focus on close
  useEffect(() => {
    if (!open) return;

    const timer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      triggerRef?.current?.focus();
    };
  }, [open, onClose, triggerRef]);

  if (!open) return null;

  const isOrgWorkspace = policy?.scope === 'organization' || (!policy?.scope && Boolean(policy?.organization_id && !policy?.organization_id.startsWith('personal')));
  const planTier = (policy?.plan?.tier ?? 'FREE').toUpperCase();
  const planName = policy?.plan?.name ?? (planTier === 'FREE' ? (isOrgWorkspace ? 'Free Basic Plan' : 'Free Plan') : `${planTier} Plan`);
  const scopeLabel = isOrgWorkspace ? (policy?.organization_name || 'Organization Workspace') : 'Personal Workspace';

  // Quotas
  const dailyQuota = policy?.quotas?.scans_per_day;
  const monthlyQuota = policy?.quotas?.scans_per_month;
  const targetQuota = policy?.quotas?.targets;
  const memberQuota = policy?.quotas?.members;

  const dailyUsed = dailyQuota?.used ?? 0;
  const dailyLimit = dailyQuota?.limit ?? null;
  const dailyPct = dailyLimit && dailyLimit > 0 ? Math.min(100, Math.round((dailyUsed / dailyLimit) * 100)) : 0;

  const monthlyUsed = monthlyQuota?.used ?? 0;
  const monthlyLimit = monthlyQuota?.limit ?? null;
  const monthlyPct = monthlyLimit && monthlyLimit > 0 ? Math.min(100, Math.round((monthlyUsed / monthlyLimit) * 100)) : 0;

  const targetUsed = targetQuota?.used ?? 0;
  const targetLimit = targetQuota?.limit ?? null;
  const targetPct = targetLimit && targetLimit > 0 ? Math.min(100, Math.round((targetUsed / targetLimit) * 100)) : 0;

  const entitlements = policy?.entitlements;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-usage-modal-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/50 [backdrop-filter:blur(2px)] animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="relative flex flex-col w-full max-w-[760px] max-h-[85vh] rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-6 py-4 bg-[var(--bg-elevated)]/50 shrink-0">
          <div className="flex items-center gap-3">
            <span className="flex size-8 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] shadow-2xs">
              <Zap size={16} strokeWidth={2.2} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="plan-usage-modal-title" className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
                  Plan & Usage Breakdown
                </h2>
                <span className="rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-1.5 py-0.2 text-[10px] font-mono font-bold text-[var(--text-secondary)]">
                  {scopeLabel}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5">
                Authoritative capacity limits, active quotas, and workspace entitlements
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close plan & usage modal"
            className="flex size-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 text-sm text-[var(--text-primary)]">
          {/* Plan Status Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white shadow-2xs">
                <ShieldCheck size={20} strokeWidth={2.2} />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-base text-[var(--text-primary)]">
                    {planName}
                  </span>
                  <span className="rounded-full bg-[var(--status-success-bg)] border border-[color-mix(in_srgb,var(--status-success)_30%,transparent)] px-2 py-0.5 text-[10px] font-mono font-bold text-[var(--status-success)]">
                    ACTIVE
                  </span>
                </div>
                <span className="text-xs text-[var(--text-muted)] mt-0.5 block">
                  {isOrgWorkspace ? 'Organization capacity tier' : 'Personal analyst capacity tier'}
                </span>
              </div>
            </div>

            {canManageBilling && (
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard/billing"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-all shadow-2xs no-underline"
                >
                  <span>Billing Settings</span>
                  <ArrowUpRight size={13} strokeWidth={2.2} />
                </Link>
              </div>
            )}
          </div>

          {/* Quotas & Capacity Section */}
          <div className="flex flex-col gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Quota Consumption
            </span>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Daily */}
              <div className="flex flex-col justify-between p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
                    <Clock size={13} className="text-[var(--accent-primary)]" />
                    Daily Scans
                  </span>
                  <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                    {dailyLimit !== null ? `${dailyUsed} / ${dailyLimit}` : `${dailyUsed} (∞)`}
                  </span>
                </div>
                <div className="mt-3">
                  <div
                    className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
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
                  <span className="text-[10px] text-[var(--text-muted)] mt-1.5 block">Resets daily at 00:00 UTC</span>
                </div>
              </div>

              {/* Monthly */}
              <div className="flex flex-col justify-between p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
                    <Zap size={13} className="text-[var(--accent-primary)]" />
                    Monthly Scans
                  </span>
                  <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                    {monthlyLimit !== null ? `${monthlyUsed} / ${monthlyLimit}` : `${monthlyUsed} (∞)`}
                  </span>
                </div>
                <div className="mt-3">
                  <div
                    className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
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
                  <span className="text-[10px] text-[var(--text-muted)] mt-1.5 block">
                    {monthlyLimit ? `${Math.max(0, monthlyLimit - monthlyUsed)} remaining this cycle` : 'Unlimited monthly volume'}
                  </span>
                </div>
              </div>

              {/* Targets */}
              <div className="flex flex-col justify-between p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
                    <Target size={13} className="text-[var(--accent-primary)]" />
                    Target Assets
                  </span>
                  <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                    {targetLimit !== null ? `${targetUsed} / ${targetLimit}` : `${targetUsed} (∞)`}
                  </span>
                </div>
                <div className="mt-3">
                  <div
                    className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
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
                  <span className="text-[10px] text-[var(--text-muted)] mt-1.5 block">
                    {targetLimit ? `${Math.max(0, targetLimit - targetUsed)} target slots available` : 'Unlimited target monitoring'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Canonical Entitlements (if policy exposes them) */}
          {entitlements && (
            <div className="flex flex-col gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Active Entitlements
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex items-center gap-2.5 p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-xs">
                  <CheckCircle2 size={15} className="text-[var(--status-success)] shrink-0" />
                  <div>
                    <span className="font-bold text-[var(--text-primary)] block">Comprehensive Vulnerability Scanners</span>
                    <span className="text-[11px] text-[var(--text-muted)]">Full suite tool orchestration enabled</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-xs">
                  <CheckCircle2 size={15} className="text-[var(--status-success)] shrink-0" />
                  <div>
                    <span className="font-bold text-[var(--text-primary)] block">Executive Security Reports</span>
                    <span className="text-[11px] text-[var(--text-muted)]">Exportable PDF & compliance artifacts</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-xs">
                  <CheckCircle2 size={15} className="text-[var(--status-success)] shrink-0" />
                  <div>
                    <span className="font-bold text-[var(--text-primary)] block">AI Security Intelligence</span>
                    <span className="text-[11px] text-[var(--text-muted)]">Automated briefings & copilot investigation</span>
                  </div>
                </div>

                {isOrgWorkspace && memberQuota && (
                  <div className="flex items-center gap-2.5 p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-xs">
                    <Users size={15} className="text-[var(--accent-primary)] shrink-0" />
                    <div>
                      <span className="font-bold text-[var(--text-primary)] block">Team Collaboration</span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        {memberQuota.used} / {memberQuota.limit ?? '∞'} seats active
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-6 py-3 bg-[var(--bg-elevated)]/50 shrink-0 text-xs">
          <span className="text-[var(--text-muted)]">
            {canManageBilling ? 'Need additional capacity? Upgrades apply instantly.' : 'Workspace quotas and active subscription limits.'}
          </span>

          <div className="flex items-center gap-2">
            {canManageBilling && planTier !== 'ENTERPRISE' && (
              <Link
                href="/dashboard/billing"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-inverse)] shadow-2xs hover:bg-[var(--accent-primary-hover)] transition-all no-underline"
              >
                <Sparkles size={12} strokeWidth={2.2} />
                <span>Upgrade Plan</span>
              </Link>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
            >
              Close
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}