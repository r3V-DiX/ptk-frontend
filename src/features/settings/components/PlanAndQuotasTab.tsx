'use client';

import React from 'react';
import Link from 'next/link';
import { Lightning, Shield, WarningCircle } from '@phosphor-icons/react';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { Card } from './SettingsUiPrimitives';

export function PlanAndQuotasTab() {
    const { data: policy } = useOrganizationPolicy();

    const isOrgWorkspace = policy?.scope === 'organization' || (!policy?.scope && Boolean(policy?.organization_id && !policy?.organization_id.startsWith('personal')));
    const planTier = (policy?.plan?.tier ?? 'FREE').toUpperCase();
    const planName = policy?.plan?.name ?? (planTier === 'FREE' ? (isOrgWorkspace ? 'Team Starter' : 'Community Free') : `${planTier} Plan`);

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

    const entitlements = policy?.entitlements ?? {};

    return (
        <div className="space-y-6">
            <Card
                icon={<Lightning size={16} />}
                title="Current Plan & Capacity Quotas"
                subtitle="Live server-authoritative entitlement and consumption metrics"
                action={
                    <Link
                        href="/pricing"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-bold transition-all hover:opacity-90 no-underline shadow-2xs"
                    >
                        <span>Manage Subscription</span>
                    </Link>
                }
            >
                <div className="space-y-5">
                    {dailyLimit !== null && dailyUsed >= dailyLimit && (
                        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2.5 text-amber-400 font-medium">
                                <WarningCircle size={18} weight="bold" className="shrink-0 text-amber-400" />
                                <span>
                                    <strong>Daily Scan Quota Exhausted ({dailyUsed}/{dailyLimit}):</strong> You have reached your scan limit for today. Please come back tomorrow (quotas reset daily at 00:00 UTC) or upgrade to Pro for higher limits.
                                </span>
                            </div>
                            <Link
                                href="/pricing"
                                className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[11px] font-bold no-underline transition-all"
                            >
                                Upgrade
                            </Link>
                        </div>
                    )}

                    <div className="flex items-center justify-between p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                        <div>
                            <div className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-wider">Active Plan</div>
                            <div className="text-base sm:text-lg font-black text-[var(--text-primary)] mt-0.5">{planName}</div>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-xs font-mono font-bold text-[var(--accent-primary-text)]">
                            {planTier} TIER
                        </span>
                    </div>

                    <div className="space-y-4">
                        {/* Daily Scans Meter */}
                        <div className="space-y-1.5">
                            <div className="flex justify-between text-xs sm:text-sm font-semibold">
                                <span className="text-[var(--text-primary)]">Daily Scans</span>
                                <span className="font-mono text-[var(--text-secondary)]">
                                    {dailyLimit !== null ? `${dailyUsed} / ${dailyLimit} used` : `${dailyUsed} (Unlimited)`}
                                </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                                <div
                                    className={`h-full transition-all duration-300 ${
                                        dailyPct >= 100 ? 'bg-[var(--sev-critical-text)]' : dailyPct >= 75 ? 'bg-[var(--status-warning)]' : 'bg-[var(--accent-primary)]'
                                    }`}
                                    style={{ width: `${dailyLimit ? dailyPct : 10}%` }}
                                />
                            </div>
                        </div>

                        {/* Monthly Scans Meter */}
                        <div className="space-y-1.5">
                            <div className="flex justify-between text-xs sm:text-sm font-semibold">
                                <span className="text-[var(--text-primary)]">Monthly Scans</span>
                                <span className="font-mono text-[var(--text-secondary)]">
                                    {monthlyLimit !== null ? `${monthlyUsed} / ${monthlyLimit} used` : `${monthlyUsed} (Unlimited)`}
                                </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                                <div
                                    className={`h-full transition-all duration-300 ${
                                        monthlyPct >= 100 ? 'bg-[var(--sev-critical-text)]' : monthlyPct >= 75 ? 'bg-[var(--status-warning)]' : 'bg-[var(--status-info)]'
                                    }`}
                                    style={{ width: `${monthlyLimit ? monthlyPct : 10}%` }}
                                />
                            </div>
                        </div>

                        {/* Targets Meter */}
                        <div className="space-y-1.5">
                            <div className="flex justify-between text-xs sm:text-sm font-semibold">
                                <span className="text-[var(--text-primary)]">Inventory Targets</span>
                                <span className="font-mono text-[var(--text-secondary)]">
                                    {targetLimit !== null ? `${targetUsed} / ${targetLimit} targets` : `${targetUsed} (Unlimited)`}
                                </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                                <div
                                    className={`h-full transition-all duration-300 ${
                                        targetPct >= 100 ? 'bg-[var(--sev-critical-text)]' : targetPct >= 75 ? 'bg-[var(--status-warning)]' : 'bg-[var(--status-success)]'
                                    }`}
                                    style={{ width: `${targetLimit ? targetPct : 10}%` }}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </Card>

            <Card icon={<Shield size={16} />} title="Feature Entitlements" subtitle="Capabilities activated for your account">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                        { name: 'Core Scanning Tools', enabled: true },
                        { name: 'Live HTML Reports', enabled: true },
                        { name: 'PDF Report Export', enabled: Boolean(entitlements['reports.export_pdf'] || entitlements['export_reports'] || planTier !== 'FREE') },
                        { name: 'CSV Data Export', enabled: true },
                        { name: 'AI Findings Remediation', enabled: Boolean(entitlements['ai_features'] || planTier !== 'FREE') },
                        { name: 'Scheduled Automated Scans', enabled: Boolean(entitlements['scheduled_scans'] || planTier !== 'FREE') },
                        { name: 'Bulk Multi-Target Scans', enabled: Boolean(entitlements['bulk_scans'] || planTier === 'ENTERPRISE') },
                    ].map((feat) => (
                        <div
                            key={feat.name}
                            className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs"
                        >
                            <span className={`text-xs font-bold ${feat.enabled ? 'text-[var(--status-success)]' : 'text-[var(--text-muted)]'}`}>
                                {feat.enabled ? '✓' : '✕'}
                            </span>
                            <span className={`text-xs sm:text-sm font-medium ${feat.enabled ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}>
                                {feat.name}
                            </span>
                        </div>
                    ))}
                </div>
            </Card>
        </div>
    );
}
