'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
    Lightning,
    Shield,
    WarningCircle,
    Sparkle,
    Check,
    ArrowRight,
    SpinnerGap,
    ShieldCheck,
    Receipt,
    CreditCard,
    ArrowClockwise,
} from '@phosphor-icons/react';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/contexts/auth-context';
import { ptkClient } from '@/lib/api/client';
import { initiateRazorpayCheckout } from '@/lib/razorpay';
import { Card } from './SettingsUiPrimitives';




const INDIVIDUAL_PLANS = [
    {
        id: 'plan_individual_free',
        name: 'Community Free',
        tier: 'FREE',
        price: '$0 / mo',
        tagline: 'Essential security auditing for solo researchers',
        scansDaily: '4 scans / day',
        scansMonthly: '20 scans / mo',
        targets: '2 targets',
        seats: '1 seat',
        features: [
            '4 scans / day (resets daily at 00:00 UTC)',
            '2 active target inventory slots',
            'Core tools (Nmap, Nuclei, SSLScan, Nikto, Trivy)',
            'Live HTML reports & downloads',
        ],
    },
    {
        id: 'plan_pro_researcher',
        name: 'Pro Researcher',
        tier: 'PRO',
        price: '$29 / mo',
        tagline: 'High-capacity scanning with AI analysis for pentesters',
        scansDaily: '20 scans / day',
        scansMonthly: '500 scans / mo',
        targets: '25 targets',
        seats: '1 seat',
        features: [
            '20 scans / day & 500 scans / month',
            '25 active targets capacity',
            'AI findings remediation & risk summaries',
            'Automated recurring scan schedules',
            'Executive PDF & CSV report exports',
            'Full advanced scanner toolsuite',
        ],
        highlighted: true,
    },
];

const BUSINESS_PLANS = [
    {
        id: 'plan_business_starter',
        name: 'Team Starter',
        tier: 'FREE',
        price: '$0 / mo',
        tagline: 'Free collaborative workspace for small teams',
        scansDaily: '4 scans / day',
        scansMonthly: '50 scans / mo',
        targets: '5 targets',
        seats: 'Up to 3 seats',
        features: [
            '4 scans / day & 50 scans / month',
            'Up to 3 team members with RBAC',
            '5 active target slots',
            'Shared team workspace & audit logs',
        ],
    },
    {
        id: 'plan_business_pro',
        name: 'Business Pro',
        tier: 'PRO',
        price: '$99 / mo',
        tagline: 'Full team vulnerability management platform',
        scansDaily: '50 scans / day',
        scansMonthly: '1,000 scans / mo',
        targets: '50 targets',
        seats: 'Up to 10 seats',
        features: [
            '50 scans / day & 1,000 scans / month',
            'Up to 10 team seats with custom roles',
            '50 active target inventory slots',
            'Bulk multi-target subdomain discovery',
            'Automated scan scheduling & notifications',
            'Executive PDF, CSV & API report exports',
        ],
        highlighted: true,
    },
];

export function PlanAndQuotasTab() {
    const { data: policy, refetch } = useOrganizationPolicy();
    const { isPlatformAdmin } = useAuth();
    const { success: toastSuccess, error: toastError } = useToast();
    const [upgradingId, setUpgradingId] = useState<string | null>(null);

    const isOrgWorkspace = policy?.scope === 'organization' || (!policy?.scope && Boolean(policy?.organization_id && !policy?.organization_id.startsWith('personal')));
    const planTier = (policy?.plan?.tier ?? 'FREE').toUpperCase();
    const planName = isPlatformAdmin ? 'Platform Admin (Universal)' : (policy?.plan?.name ?? (planTier === 'FREE' ? (isOrgWorkspace ? 'Team Starter' : 'Community Free') : `${planTier} Plan`));

    const dailyQuota = policy?.quotas?.scans_per_day;
    const monthlyQuota = policy?.quotas?.scans_per_month;
    const targetQuota = policy?.quotas?.targets;

    const dailyUsed = dailyQuota?.used ?? 0;
    const dailyLimit = isPlatformAdmin ? null : (dailyQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 20 : 4) : planTier === 'PRO' ? (isOrgWorkspace ? 50 : 20) : null));
    const dailyPct = dailyLimit ? Math.min(100, Math.round((dailyUsed / dailyLimit) * 100)) : 0;

    const monthlyUsed = monthlyQuota?.used ?? 0;
    const monthlyLimit = isPlatformAdmin ? null : (monthlyQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 50 : 20) : planTier === 'PRO' ? (isOrgWorkspace ? 1000 : 500) : null));
    const monthlyPct = monthlyLimit ? Math.min(100, Math.round((monthlyUsed / monthlyLimit) * 100)) : 0;

    const targetUsed = targetQuota?.used ?? 0;
    const targetLimit = isPlatformAdmin ? null : (targetQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 5 : 2) : planTier === 'PRO' ? (isOrgWorkspace ? 50 : 25) : null));
    const targetPct = targetLimit ? Math.min(100, Math.round((targetUsed / targetLimit) * 100)) : 0;

    const entitlements = policy?.entitlements ?? {};

    const availablePlans = isOrgWorkspace ? BUSINESS_PLANS : INDIVIDUAL_PLANS;

    const [invoices, setInvoices] = useState<any[]>([]);
    const [loadingInvoices, setLoadingInvoices] = useState(false);

    const fetchInvoices = useCallback(async () => {
        setLoadingInvoices(true);
        try {
            const orgId = isOrgWorkspace ? policy?.organization_id : undefined;
            const res = await ptkClient.get('/api/v2/billing/invoices', {
                params: orgId ? { organization_id: orgId } : undefined,
            });
            setInvoices(res.data?.data?.items || []);
        } catch {
            setInvoices([]);
        } finally {
            setLoadingInvoices(false);
        }
    }, [isOrgWorkspace, policy?.organization_id]);

    useEffect(() => {
        fetchInvoices();
    }, [fetchInvoices]);

    const handleSwitchPlan = async (planId: string, planDisplayName: string) => {
        setUpgradingId(planId);
        await initiateRazorpayCheckout({
            planId,
            planName: planDisplayName,
            organizationId: isOrgWorkspace ? policy?.organization_id : undefined,
            onSuccess: async () => {
                toastSuccess(`Plan successfully upgraded to ${planDisplayName}! Your updated quotas are now active.`);
                await refetch();
                await fetchInvoices();
                setUpgradingId(null);
            },
            onError: (errorMsg) => {
                toastError(errorMsg);
                setUpgradingId(null);
            },
            onDismiss: () => {
                setUpgradingId(null);
            },
        });
    };



    return (
        <div className="space-y-6">
            <Card
                icon={<Lightning size={16} />}
                title="Current Plan & Capacity Quotas"
                subtitle="Live server-authoritative entitlement and consumption metrics"
                action={
                    !isPlatformAdmin ? (
                        <Link
                            href="/dashboard/billing"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-bold transition-all hover:opacity-90 no-underline shadow-2xs"
                        >
                            <span>Compare All Plans</span>
                        </Link>
                    ) : undefined
                }
            >
                <div className="space-y-5">
                    {!isPlatformAdmin && dailyLimit !== null && dailyUsed >= dailyLimit && (
                        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2.5 text-amber-400 font-medium">
                                <WarningCircle size={18} weight="bold" className="shrink-0 text-amber-400" />
                                <span>
                                    <strong>Daily Scan Quota Exhausted ({dailyUsed}/{dailyLimit}):</strong> You have reached your scan limit for today. Quotas reset daily at 00:00 UTC, or you can upgrade to Pro for higher limits.
                                </span>
                            </div>
                            <Link
                                href="/dashboard/billing"
                                className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[11px] font-bold no-underline transition-all"
                            >
                                Upgrade
                            </Link>
                        </div>
                    )}

                    <div className="flex items-center justify-between p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                        <div>
                            <div className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-wider">Active Workspace Plan</div>
                            <div className="text-base sm:text-lg font-black text-[var(--text-primary)] mt-0.5">{planName}</div>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-xs font-mono font-bold text-[var(--accent-primary-text)]">
                            {isPlatformAdmin ? 'PLATFORM ADMIN' : `${planTier} TIER`}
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

            {/* ── UPGRADE & PLAN SWITCHING CARDS ── */}
            {isPlatformAdmin ? (
                <Card
                    icon={<ShieldCheck size={16} />}
                    title="Platform Administrator Authority"
                    subtitle="Unrestricted system-wide access and continuous scan capabilities"
                >
                    <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--accent-border)] flex items-start gap-3">
                        <div className="p-2.5 rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] shrink-0">
                            <ShieldCheck size={24} weight="bold" />
                        </div>
                        <div>
                            <div className="text-sm font-bold text-[var(--text-primary)]">Platform Admin Active</div>
                            <p className="text-xs text-[var(--text-muted)] mt-1 mb-0 leading-relaxed">
                                You are logged in with Platform Administrator privileges. All security scanner tools (including Nuclei, Nikto, and WPScan), bulk multi-target scanning, scheduled triggers, and reporting capabilities operate without plan-tier restrictions or quota exhaustion limits.
                            </p>
                        </div>
                    </div>
                </Card>
            ) : (
                <Card
                    icon={<Sparkle size={16} />}
                    title="Subscription Plans & Tier Upgrade"
                    subtitle={`Select a plan for your ${isOrgWorkspace ? 'organization' : 'personal account'} to immediately activate higher limits and advanced scanner tools`}
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {availablePlans.map((p) => {
                            const isCurrent = policy?.plan?.tier && policy.plan.tier.toUpperCase() === p.tier.toUpperCase();

                            return (
                                <div
                                    key={p.id}
                                    className={`rounded-2xl p-5 border flex flex-col justify-between transition-all ${
                                        isCurrent
                                            ? 'bg-[var(--bg-elevated)] border-emerald-500/40 shadow-xs'
                                            : p.highlighted
                                            ? 'bg-[var(--bg-card)] border-[var(--accent-primary)] shadow-sm'
                                            : 'bg-[var(--bg-card)] border-[var(--border-default)]'
                                    }`}
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-2 mb-2">
                                            <h3 className="text-base font-bold text-[var(--text-primary)] m-0">{p.name}</h3>
                                            {isCurrent ? (
                                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-[10px] font-bold uppercase tracking-wider">
                                                    Active Plan
                                                </span>
                                            ) : p.highlighted ? (
                                                <span className="px-2.5 py-0.5 rounded-full bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary-text)] text-[10px] font-bold uppercase tracking-wider">
                                                    Recommended
                                                </span>
                                            ) : null}
                                        </div>

                                        <p className="text-xs text-[var(--text-muted)] m-0 mb-3">{p.tagline}</p>

                                        <div className="text-xl font-black text-[var(--text-primary)] mb-3">{p.price}</div>

                                        {/* Quota Highlights */}
                                        <div className="grid grid-cols-2 gap-2 mb-4 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs">
                                            <div>
                                                <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Daily Limit</span>
                                                <strong className="text-[var(--text-primary)]">{p.scansDaily}</strong>
                                            </div>
                                            <div>
                                                <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Targets Capacity</span>
                                                <strong className="text-[var(--text-primary)]">{p.targets}</strong>
                                            </div>
                                        </div>

                                        {/* Feature list */}
                                        <ul className="space-y-2 mb-5 p-0 list-none text-xs text-[var(--text-secondary)]">
                                            {p.features.map((feat, fIdx) => (
                                                <li key={fIdx} className="flex items-center gap-2">
                                                    <Check size={14} className="text-[var(--status-success)] shrink-0" weight="bold" />
                                                    <span>{feat}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    {/* Action Button */}
                                    <div>
                                        {isCurrent ? (
                                            <button
                                                type="button"
                                                disabled
                                                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center gap-1.5 cursor-default"
                                            >
                                                <Check size={15} weight="bold" />
                                                <span>Current Active Plan</span>
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => handleSwitchPlan(p.id, p.name)}
                                                disabled={upgradingId === p.id}
                                                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] transition-all flex items-center justify-center gap-2 shadow-2xs cursor-pointer disabled:opacity-50"
                                            >
                                                {upgradingId === p.id ? (
                                                    <>
                                                        <SpinnerGap size={15} className="animate-spin" />
                                                        <span>Activating Plan...</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <span>Switch to {p.name}</span>
                                                        <ArrowRight size={14} weight="bold" />
                                                    </>
                                                )}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </Card>
            )}

            <Card icon={<Shield size={16} />} title="Feature Entitlements" subtitle="Capabilities activated for your account">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                        { name: 'Core Scanning Tools (Nmap, Nuclei, SSLScan, Nikto, Trivy)', enabled: true },
                        { name: 'Live HTML Reports', enabled: true },
                        { name: 'PDF Report Export', enabled: Boolean(isPlatformAdmin || entitlements['reports.export_pdf'] || entitlements['export_reports'] || planTier !== 'FREE') },
                        { name: 'CSV Data Export', enabled: true },
                        { name: 'AI Findings Remediation', enabled: Boolean(isPlatformAdmin || entitlements['ai_features'] || planTier !== 'FREE') },
                        { name: 'Scheduled Automated Scans', enabled: Boolean(isPlatformAdmin || entitlements['scheduled_scans'] || planTier !== 'FREE') },
                        { name: 'Bulk Multi-Target Scans', enabled: Boolean(isPlatformAdmin || entitlements['bulk_scans'] || planTier === 'ENTERPRISE') },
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

            {/* Billing Invoices & Receipts */}
            <Card
                icon={<Receipt size={16} />}
                title="Payment History & Receipts"
                subtitle="Authoritative audit trail of Razorpay subscription payments and transactions"
                action={
                    <button
                        type="button"
                        onClick={fetchInvoices}
                        disabled={loadingInvoices}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold transition-all hover:bg-[var(--bg-hover)] cursor-pointer shadow-2xs"
                    >
                        <ArrowClockwise size={13} className={loadingInvoices ? 'animate-spin' : ''} />
                        <span>Refresh</span>
                    </button>
                }
            >
                {invoices.length === 0 ? (
                    <div className="p-8 text-center rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                        <CreditCard size={32} className="mx-auto text-[var(--text-muted)] mb-2" />
                        <div className="text-sm font-bold text-[var(--text-primary)]">No Payment Transactions Yet</div>
                        <p className="text-xs text-[var(--text-muted)] mt-1 mb-0 max-w-sm mx-auto">
                            When you upgrade your subscription using Cards, UPI, or NetBanking, your receipts and transaction audit records will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-xl border border-[var(--border-default)]">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                                <tr>
                                    <th className="px-4 py-3">Date</th>
                                    <th className="px-4 py-3">Payment ID</th>
                                    <th className="px-4 py-3">Plan</th>
                                    <th className="px-4 py-3">Amount</th>
                                    <th className="px-4 py-3">Method</th>
                                    <th className="px-4 py-3">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-card)]">
                                {invoices.map((inv) => (
                                    <tr key={inv.id} className="hover:bg-[var(--bg-elevated)] transition-colors">
                                        <td className="px-4 py-3 font-mono text-[var(--text-secondary)]">
                                            {inv.created_at ? new Date(inv.created_at).toLocaleDateString() : '—'}
                                        </td>
                                        <td className="px-4 py-3 font-mono font-semibold text-[var(--text-primary)]">
                                            {inv.payment_id}
                                        </td>
                                        <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                                            {inv.plan_id || 'Subscription'}
                                        </td>
                                        <td className="px-4 py-3 font-bold font-mono text-[var(--text-primary)]">
                                            ₹{inv.amount} {inv.currency}
                                        </td>
                                        <td className="px-4 py-3 uppercase text-[11px] font-mono text-[var(--text-muted)]">
                                            {inv.method || 'Card/UPI'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-500 border border-emerald-500/30">
                                                {inv.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>
        </div>
    );
}



