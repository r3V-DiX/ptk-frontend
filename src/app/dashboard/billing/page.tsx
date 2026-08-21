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
  User,
  Buildings,
  Crown,
  CaretDown,
  Info,
  Clock,
  Stack,
  FilePdf,
  Robot,
  UsersThree,
} from '@phosphor-icons/react';

import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/contexts/auth-context';
import { ptkClient } from '@/lib/api/client';
import { initiateRazorpayCheckout } from '@/lib/razorpay';

// ─── Plan Data ────────────────────────────────────────────────────────────────

interface PlanItem {
  id: string;
  name: string;
  tier: string;
  audience: 'individual' | 'business';
  monthlyPriceUsd: number;
  monthlyPriceInr: number;
  tagline: string;
  scansDaily: string;
  scansMonthly: string;
  targets: string;
  seats: string;
  highlighted?: boolean;
  features: string[];
}

const INDIVIDUAL_PLANS: PlanItem[] = [
  {
    id: 'plan_free_personal',
    name: 'Community Free',
    tier: 'FREE',
    audience: 'individual',
    monthlyPriceUsd: 0,
    monthlyPriceInr: 0,
    tagline: 'Essential security auditing for solo researchers and developers',
    scansDaily: '4 scans / day',
    scansMonthly: '20 scans / mo',
    targets: '2 targets',
    seats: '1 seat',
    features: [
      '4 scans / day (resets daily at 00:00 UTC)',
      '2 active target inventory slots',
      'Core tools (Nmap, Nuclei, SSLScan, Nikto, Trivy)',
      'Live HTML reports & downloads',
      'Community knowledgebase support',
    ],
  },
  {
    id: 'plan_pro_researcher',
    name: 'Pro Researcher',
    tier: 'PRO',
    audience: 'individual',
    monthlyPriceUsd: 29,
    monthlyPriceInr: 2499,
    tagline: 'High-capacity scanning with AI analysis and full tool unlocking',
    scansDaily: '20 scans / day',
    scansMonthly: '500 scans / mo',
    targets: '25 targets',
    seats: '1 seat',
    highlighted: true,
    features: [
      '20 scans / day & 500 scans / month',
      '25 active targets inventory capacity',
      'Full scanner toolsuite (WPScan, Amass, Arjun, Sqlmap, etc.)',
      'AI findings remediation & risk summaries',
      'Automated recurring scan schedules',
      'Executive PDF & CSV report exports',
      'Priority email & ticket support',
    ],
  },
];

const BUSINESS_PLANS: PlanItem[] = [
  {
    id: 'plan_business_starter',
    name: 'Team Starter',
    tier: 'FREE',
    audience: 'business',
    monthlyPriceUsd: 0,
    monthlyPriceInr: 0,
    tagline: 'Multi-member collaborative workspace for small security squads',
    scansDaily: '20 scans / day',
    scansMonthly: '50 scans / mo',
    targets: '5 targets',
    seats: '3 seats',
    features: [
      '20 scans / day (resets at 00:00 UTC)',
      '50 scans / month shared workspace capacity',
      '5 active targets & 3 team member seats',
      'Shared asset inventory & findings tracker',
      'Core scanner toolsuite & HTML reports',
    ],
  },
  {
    id: 'plan_business_pro',
    name: 'Business Pro',
    tier: 'PRO',
    audience: 'business',
    monthlyPriceUsd: 99,
    monthlyPriceInr: 7999,
    tagline: 'Continuous perimeter scanning, bulk discovery, and compliance exports',
    scansDaily: '50 scans / day',
    scansMonthly: '1,000 scans / mo',
    targets: '50 targets',
    seats: '10 seats',
    highlighted: true,
    features: [
      '50 scans / day & 1,000 scans / month',
      '50 active target inventory slots & 10 team seats',
      'Bulk multi-target asset discovery & scanning',
      'Automated recurring schedule pipelines',
      'Role-based access control (RBAC: Owner, Admin, Member, Auditor)',
      'AI remediation & threat mitigation workflows',
      'Compliance PDF & audit CSV exports',
      'Priority support with SLA',
    ],
  },
  {
    id: 'plan_enterprise',
    name: 'Enterprise',
    tier: 'ENTERPRISE',
    audience: 'business',
    monthlyPriceUsd: 299,
    monthlyPriceInr: 24999,
    tagline: 'Dedicated infrastructure, custom toolchains, and tailored SLAs',
    scansDaily: 'Unlimited',
    scansMonthly: 'Unlimited',
    targets: 'Unlimited',
    seats: 'Unlimited',
    features: [
      'Unlimited scans & unlimited active targets',
      'Unlimited organization team seats',
      'Dedicated runner worker clusters',
      'Custom toolchains, scripts & private runners',
      'SAML 2.0 / Okta SSO & SCIM user directory sync',
      'White-label PDF compliance & audit reports',
      '24/7 dedicated security architect & 99.9% uptime SLA',
    ],
  },
];

// ─── FAQ Data ─────────────────────────────────────────────────────────────────

const FAQS = [
  {
    q: 'How and when do daily scan limits reset?',
    a: 'Daily scan quotas automatically reset every 24 hours at 00:00 UTC. Your current usage counter is synchronized authoritatively with the server database.',
  },
  {
    q: 'How does payment processing work with Razorpay?',
    a: 'We support all major Indian and international Credit/Debit Cards, UPI (Google Pay, PhonePe, Paytm, BHIM), NetBanking across 50+ banks, and Digital Wallets via secure, encrypted Razorpay checkout sessions.',
  },
  {
    q: 'What happens immediately when I upgrade?',
    a: 'Your workspace quotas and tool entitlements unlock instantaneously upon successful payment verification without requiring server restart or re-login.',
  },
  {
    q: 'Can I switch between personal and organization workspaces?',
    a: 'Yes. PenToolkit supports separate subscription plans for your Personal Workspace and each Organization you manage. Use the workspace selector in the top navigation bar to switch contexts.',
  },
  {
    q: 'Where can I download tax invoices and payment receipts?',
    a: 'All payment transaction receipts and invoice records are logged in the "Payment History & Receipts" section below on this page immediately after checkout.',
  },
];

export default function PlansAndBillingPage() {
  const { isPlatformAdmin } = useAuth();
  const { data: policy, refetch: refetchPolicy } = useOrganizationPolicy();
  const { success: toastSuccess, error: toastError } = useToast();

  const isOrgWorkspace =
    policy?.scope === 'organization' ||
    (!policy?.scope && Boolean(policy?.organization_id && !policy?.organization_id.startsWith('personal')));

  const [audienceTab, setAudienceTab] = useState<'individual' | 'business'>(
    isOrgWorkspace ? 'business' : 'individual'
  );
  const [annualBilling, setAnnualBilling] = useState(false);
  const [upgradingId, setUpgradingId] = useState<string | null>(null);

  const [invoices, setInvoices] = useState<any[]>([]);
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [successModalData, setSuccessModalData] = useState<{
    planName: string;
    planTier: string;
    scansDaily: string;
    targets: string;
    features: string[];
  } | null>(null);

  // Derive active plan data
  const planTier = (policy?.plan?.tier ?? 'FREE').toUpperCase();
  const planName = isPlatformAdmin
    ? 'Platform Admin (Universal)'
    : policy?.plan?.name ?? (planTier === 'FREE' ? (isOrgWorkspace ? 'Team Starter' : 'Community Free') : `${planTier} Plan`);

  const dailyQuota = policy?.quotas?.scans_per_day;
  const monthlyQuota = policy?.quotas?.scans_per_month;
  const targetQuota = policy?.quotas?.targets;

  const dailyUsed = dailyQuota?.used ?? 0;
  const dailyLimit = isPlatformAdmin
    ? null
    : dailyQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 20 : 4) : planTier === 'PRO' ? (isOrgWorkspace ? 50 : 20) : null);
  const dailyPct = dailyLimit ? Math.min(100, Math.round((dailyUsed / dailyLimit) * 100)) : 0;

  const monthlyUsed = monthlyQuota?.used ?? 0;
  const monthlyLimit = isPlatformAdmin
    ? null
    : monthlyQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 50 : 20) : planTier === 'PRO' ? (isOrgWorkspace ? 1000 : 500) : null);
  const monthlyPct = monthlyLimit ? Math.min(100, Math.round((monthlyUsed / monthlyLimit) * 100)) : 0;

  const targetUsed = targetQuota?.used ?? 0;
  const targetLimit = isPlatformAdmin
    ? null
    : targetQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 5 : 2) : planTier === 'PRO' ? (isOrgWorkspace ? 50 : 25) : null);
  const targetPct = targetLimit ? Math.min(100, Math.round((targetUsed / targetLimit) * 100)) : 0;

  const entitlements = policy?.entitlements ?? {};

  // Fetch Invoices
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

  // Handle Plan Upgrade / Switch
  const handleUpgradePlan = async (plan: PlanItem) => {
    if (plan.tier === 'ENTERPRISE') {
      window.location.href = 'mailto:sales@pentoolkit.com?subject=Enterprise%20Plan%20Inquiry';
      return;
    }

    setUpgradingId(plan.id);
    await initiateRazorpayCheckout({
      planId: plan.id,
      planName: plan.name,
      organizationId: isOrgWorkspace ? policy?.organization_id : undefined,
      onSuccess: async () => {
        toastSuccess(`Plan successfully upgraded to ${plan.name}! Your workspace quotas and features are now active.`);
        await refetchPolicy();
        await fetchInvoices();
        setUpgradingId(null);
        setSuccessModalData({
          planName: plan.name,
          planTier: plan.tier,
          scansDaily: plan.scansDaily,
          targets: plan.targets,
          features: plan.features,
        });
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


  const displayedPlans = audienceTab === 'business' ? BUSINESS_PLANS : INDIVIDUAL_PLANS;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* ── 1. Header Banner ────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-[var(--border-default)]">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider bg-[var(--accent-primary-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] shadow-2xs">
              <CreditCard size={14} weight="bold" />
              <span>Subscription & Capacity Hub</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
              {isOrgWorkspace ? (
                <>
                  <Buildings size={14} className="text-[var(--accent-primary)]" />
                  <span>Organization Workspace</span>
                </>
              ) : (
                <>
                  <User size={14} className="text-[var(--accent-primary)]" />
                  <span>Personal Account</span>
                </>
              )}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] m-0">
            Plans, Capacity & Billing
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1 mb-0 max-w-2xl">
            Monitor real-time daily and monthly scan capacity, manage subscription tiers, and audit payment receipts for{' '}
            <strong className="text-[var(--text-primary)]">{isOrgWorkspace ? 'your organization' : 'your personal account'}</strong>.
          </p>
        </div>

        {/* Current Active Plan Badge */}
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-[var(--accent-primary)] text-white flex items-center justify-center shadow-md">
            {isPlatformAdmin ? <Crown size={24} weight="fill" /> : <Lightning size={24} weight="fill" />}
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
              Active Plan Tier
            </span>
            <div className="text-base font-black text-[var(--text-primary)] leading-tight flex items-center gap-1.5">
              <span>{planName}</span>
              {planTier === 'PRO' && <Sparkle size={15} className="text-amber-400" weight="fill" />}
            </div>
            <span className="text-[11px] font-medium text-emerald-500 flex items-center gap-1 mt-0.5">
              <Check size={12} weight="bold" />
              <span>Server Verified & Active</span>
            </span>
          </div>
        </div>
      </div>

      {/* ── 2. Live Capacity Quotas ─────────────────────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2 m-0">
            <Clock size={20} className="text-[var(--accent-primary)]" />
            <span>Real-Time Workspace Quotas</span>
          </h2>
          <span className="text-xs text-[var(--text-muted)] flex items-center gap-1">
            <Info size={14} />
            <span>Daily limits reset every day at 00:00 UTC</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Daily Scan Quota */}
          <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-bold text-[var(--text-muted)] uppercase tracking-wider">Daily Scan Quota</span>
                <span className="font-bold font-mono text-[var(--text-primary)]">
                  {dailyLimit === null ? 'Unlimited' : `${dailyUsed} / ${dailyLimit} used`}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    dailyPct >= 100 ? 'bg-red-500' : dailyPct >= 80 ? 'bg-amber-500' : 'bg-[var(--accent-primary)]'
                  }`}
                  style={{ width: `${dailyLimit === null ? 15 : dailyPct}%` }}
                />
              </div>
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-4 flex items-center justify-between">
              <span>Fair use daily execution allowance</span>
              <strong className="text-[var(--text-secondary)] font-mono">{dailyLimit === null ? '∞' : `${dailyLimit - dailyUsed} remaining`}</strong>
            </div>
          </div>

          {/* Monthly Scan Quota */}
          <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-bold text-[var(--text-muted)] uppercase tracking-wider">Monthly Scan Quota</span>
                <span className="font-bold font-mono text-[var(--text-primary)]">
                  {monthlyLimit === null ? 'Unlimited' : `${monthlyUsed} / ${monthlyLimit} used`}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    monthlyPct >= 100 ? 'bg-red-500' : monthlyPct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${monthlyLimit === null ? 15 : monthlyPct}%` }}
                />
              </div>
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-4 flex items-center justify-between">
              <span>Calendar month capacity</span>
              <strong className="text-[var(--text-secondary)] font-mono">{monthlyLimit === null ? '∞' : `${monthlyLimit - monthlyUsed} remaining`}</strong>
            </div>
          </div>

          {/* Active Targets Inventory */}
          <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-bold text-[var(--text-muted)] uppercase tracking-wider">Target Inventory Slots</span>
                <span className="font-bold font-mono text-[var(--text-primary)]">
                  {targetLimit === null ? 'Unlimited' : `${targetUsed} / ${targetLimit} targets`}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    targetPct >= 100 ? 'bg-red-500' : targetPct >= 80 ? 'bg-amber-500' : 'bg-blue-500'
                  }`}
                  style={{ width: `${targetLimit === null ? 15 : targetPct}%` }}
                />
              </div>
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-4 flex items-center justify-between">
              <span>Active scope & asset slots</span>
              <strong className="text-[var(--text-secondary)] font-mono">{targetLimit === null ? '∞' : `${targetLimit - targetUsed} available`}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. Plan Selector & Pricing Cards ────────────────────────────────── */}
      {!isPlatformAdmin && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[var(--text-primary)] m-0">Available Subscription Plans</h2>
              <p className="text-xs text-[var(--text-muted)] mt-1 mb-0">
                Upgrade instantly with Razorpay using Cards, UPI, NetBanking, or Wallets
              </p>
            </div>

            {/* Audience Toggle & Billing Cycle */}
            <div className="flex items-center gap-3">
              {/* Individual vs Business Switch */}
              <div className="p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center">
                <button
                  type="button"
                  onClick={() => setAudienceTab('individual')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    audienceTab === 'individual'
                      ? 'bg-[var(--bg-card)] text-[var(--accent-primary)] shadow-2xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Individual
                </button>
                <button
                  type="button"
                  onClick={() => setAudienceTab('business')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    audienceTab === 'business'
                      ? 'bg-[var(--bg-card)] text-[var(--accent-primary)] shadow-2xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Business / Teams
                </button>
              </div>

              {/* Annual Billing Switch */}
              <button
                type="button"
                onClick={() => setAnnualBilling(!annualBilling)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  annualBilling
                    ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30 font-bold'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-default)]'
                }`}
              >
                <span>Annual (Save 20%)</span>
              </button>
            </div>
          </div>

          {/* Pricing Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedPlans.map((p) => {
              const isCurrent =
                (planTier === p.tier && p.tier !== 'FREE') ||
                (planTier === 'FREE' && p.tier === 'FREE' && ((audienceTab === 'business' && isOrgWorkspace) || (audienceTab === 'individual' && !isOrgWorkspace)));

              const monthlyPrice = annualBilling ? Math.round(p.monthlyPriceInr * 0.8) : p.monthlyPriceInr;

              return (
                <div
                  key={p.id}
                  className={`rounded-2xl p-6 flex flex-col justify-between transition-all duration-200 ${
                    p.highlighted
                      ? 'bg-[var(--bg-card)] border-2 border-[var(--accent-primary)] shadow-lg relative'
                      : 'bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs'
                  }`}
                >
                  {p.highlighted && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[var(--accent-primary)] text-white shadow-md">
                      Most Popular & Recommended
                    </div>
                  )}

                  <div>
                    {/* Header */}
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-lg font-black text-[var(--text-primary)] m-0">{p.name}</h3>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono uppercase bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                        {p.tier}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--text-muted)] m-0 mb-4 min-h-[32px]">{p.tagline}</p>

                    {/* Price */}
                    <div className="flex items-baseline gap-1.5 mb-5 pb-4 border-b border-[var(--border-subtle)]">
                      <span className="text-3xl font-black text-[var(--text-primary)] tracking-tight">
                        {p.monthlyPriceInr === 0 ? '₹0' : `₹${monthlyPrice.toLocaleString()}`}
                      </span>
                      <span className="text-xs text-[var(--text-muted)] font-medium">/ month</span>
                    </div>

                    {/* Quota Highlights */}
                    <div className="grid grid-cols-2 gap-2 mb-5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Daily Limit</span>
                        <strong className="text-[var(--text-primary)]">{p.scansDaily}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Targets Capacity</span>
                        <strong className="text-[var(--text-primary)]">{p.targets}</strong>
                      </div>
                    </div>

                    {/* Feature List */}
                    <ul className="space-y-2.5 mb-6 p-0 list-none text-xs text-[var(--text-secondary)]">
                      {p.features.map((feat, fIdx) => (
                        <li key={fIdx} className="flex items-start gap-2">
                          <Check size={15} className="text-emerald-500 shrink-0 mt-0.5" weight="bold" />
                          <span className="leading-snug">{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Action CTA */}
                  <div>
                    {isCurrent ? (
                      <button
                        type="button"
                        disabled
                        className="w-full py-3 px-4 rounded-xl text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center gap-1.5 cursor-default"
                      >
                        <Check size={16} weight="bold" />
                        <span>Current Active Plan</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleUpgradePlan(p)}
                        disabled={upgradingId === p.id}
                        className={`w-full py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all disabled:opacity-50 ${
                          p.highlighted
                            ? 'bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white'
                            : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                        }`}
                      >
                        {upgradingId === p.id ? (
                          <>
                            <SpinnerGap size={16} className="animate-spin" />
                            <span>Opening Razorpay Checkout...</span>
                          </>
                        ) : (
                          <>
                            <span>{p.tier === 'ENTERPRISE' ? 'Contact Sales' : `Upgrade to ${p.name}`}</span>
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
        </div>
      )}

      {/* ── 4. Comprehensive Feature Comparison Matrix ──────────────────────── */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
          <Stack size={20} className="text-[var(--accent-primary)]" />
          <span>Full Feature & Tool Comparison Matrix</span>
        </h2>

        <p className="text-xs text-[var(--text-muted)] m-0">
          Compare capabilities, scanner tools, AI features, and compliance reporting across all subscription tiers
        </p>

        <div className="overflow-x-auto rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">Capability & Scanner Tool</th>
                <th className="px-6 py-4 text-center">Community Free</th>
                <th className="px-6 py-4 text-center bg-[var(--accent-primary-subtle)]/30 text-[var(--accent-primary-text)] font-black">
                  Pro Researcher
                </th>
                <th className="px-6 py-4 text-center">Business Pro</th>
                <th className="px-6 py-4 text-center">Enterprise</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {/* Category: Scanner Tools */}
              <tr className="bg-[var(--bg-elevated)]/60 font-bold text-[11px] text-[var(--text-primary)] uppercase">
                <td colSpan={5} className="px-6 py-2">
                  1. Scanner Tools & Integrations
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">
                  Core Tools (Nmap, Nuclei, SSLScan, Nikto, Trivy)
                </td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Included</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold bg-[var(--accent-primary-subtle)]/10">✓ Included</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Included</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Included</td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">
                  Web & CMS Tools (WPScan, Arjun, Katana)
                </td>
                <td className="px-6 py-3.5 text-center text-[var(--text-muted)]">Locked 🔒</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold bg-[var(--accent-primary-subtle)]/10">✓ Full Access</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Full Access</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Full Access</td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">
                  Reconnaissance & OSINT (Amass, Sublist3r, Assetfinder)
                </td>
                <td className="px-6 py-3.5 text-center text-[var(--text-muted)]">Locked 🔒</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold bg-[var(--accent-primary-subtle)]/10">✓ Full Access</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Full Access</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Full Access</td>
              </tr>

              {/* Category: Execution & Automation */}
              <tr className="bg-[var(--bg-elevated)]/60 font-bold text-[11px] text-[var(--text-primary)] uppercase">
                <td colSpan={5} className="px-6 py-2">
                  2. Execution Quotas & Pipelines
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">Daily Scan Capacity</td>
                <td className="px-6 py-3.5 text-center font-mono">4 scans / day</td>
                <td className="px-6 py-3.5 text-center font-mono font-bold text-[var(--accent-primary)] bg-[var(--accent-primary-subtle)]/10">
                  20 scans / day
                </td>
                <td className="px-6 py-3.5 text-center font-mono">50 scans / day</td>
                <td className="px-6 py-3.5 text-center font-mono font-bold text-emerald-500">Unlimited</td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">Active Target Slots</td>
                <td className="px-6 py-3.5 text-center font-mono">2 targets</td>
                <td className="px-6 py-3.5 text-center font-mono font-bold text-[var(--accent-primary)] bg-[var(--accent-primary-subtle)]/10">
                  25 targets
                </td>
                <td className="px-6 py-3.5 text-center font-mono">50 targets</td>
                <td className="px-6 py-3.5 text-center font-mono font-bold text-emerald-500">Unlimited</td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">Automated Scheduled Scans (Cron)</td>
                <td className="px-6 py-3.5 text-center text-[var(--text-muted)]">—</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold bg-[var(--accent-primary-subtle)]/10">✓ Included</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Included</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Included</td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">Bulk Multi-Target Discovery</td>
                <td className="px-6 py-3.5 text-center text-[var(--text-muted)]">—</td>
                <td className="px-6 py-3.5 text-center text-[var(--text-muted)] bg-[var(--accent-primary-subtle)]/10">—</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Included</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Included</td>
              </tr>

              {/* Category: Reporting & Compliance */}
              <tr className="bg-[var(--bg-elevated)]/60 font-bold text-[11px] text-[var(--text-primary)] uppercase">
                <td colSpan={5} className="px-6 py-2">
                  3. Reports & AI Remediation
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">Live Interactive HTML Viewer</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold bg-[var(--accent-primary-subtle)]/10">✓</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓</td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">Executive PDF & CSV Compliance Export</td>
                <td className="px-6 py-3.5 text-center text-[var(--text-muted)]">—</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold bg-[var(--accent-primary-subtle)]/10">✓</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Custom Brand</td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">AI Vulnerability Remediation Workflows</td>
                <td className="px-6 py-3.5 text-center text-[var(--text-muted)]">—</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold bg-[var(--accent-primary-subtle)]/10">✓</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Dedicated LLM</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── 5. Payment History & Invoices ──────────────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
              <Receipt size={20} className="text-[var(--accent-primary)]" />
              <span>Payment History & Invoices</span>
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1 mb-0">
              Audit trail of all verified Razorpay subscription transactions
            </p>
          </div>

          <button
            type="button"
            onClick={fetchInvoices}
            disabled={loadingInvoices}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold transition-all hover:bg-[var(--bg-hover)] cursor-pointer shadow-2xs"
          >
            <ArrowClockwise size={14} className={loadingInvoices ? 'animate-spin' : ''} />
            <span>Refresh History</span>
          </button>
        </div>

        {invoices.length === 0 ? (
          <div className="p-10 text-center rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)]">
            <CreditCard size={36} className="mx-auto text-[var(--text-muted)] mb-3" />
            <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">No Payment Records Found</h3>
            <p className="text-xs text-[var(--text-muted)] mt-1 mb-0 max-w-md mx-auto">
              When you upgrade to a paid tier via Razorpay, your payments, invoices, and transaction references will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5">Transaction / Payment ID</th>
                  <th className="px-6 py-3.5">Plan Tier</th>
                  <th className="px-6 py-3.5">Amount</th>
                  <th className="px-6 py-3.5">Payment Method</th>
                  <th className="px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[var(--bg-elevated)] transition-colors">
                    <td className="px-6 py-3.5 font-mono text-[var(--text-secondary)]">
                      {inv.created_at ? new Date(inv.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-6 py-3.5 font-mono font-semibold text-[var(--text-primary)]">
                      {inv.payment_id}
                    </td>
                    <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">
                      {inv.plan_id || 'Subscription'}
                    </td>
                    <td className="px-6 py-3.5 font-bold font-mono text-[var(--text-primary)]">
                      ₹{inv.amount} {inv.currency}
                    </td>
                    <td className="px-6 py-3.5 uppercase text-[11px] font-mono text-[var(--text-muted)]">
                      {inv.method || 'Card/UPI'}
                    </td>
                    <td className="px-6 py-3.5">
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
      </div>

      {/* ── 6. Frequently Asked Questions ─────────────────────────────────── */}
      <div className="space-y-4 pt-4 border-t border-[var(--border-default)]">
        <h2 className="text-xl font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
          <Info size={20} className="text-[var(--accent-primary)]" />
          <span>Billing & Plan Management FAQs</span>
        </h2>

        <div className="space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full px-6 py-4 text-left text-xs sm:text-sm font-bold text-[var(--text-primary)] flex items-center justify-between gap-4 cursor-pointer hover:bg-[var(--bg-elevated)] transition-colors"
                >
                  <span>{faq.q}</span>
                  <CaretDown
                    size={16}
                    className={`text-[var(--text-muted)] transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[var(--accent-primary)]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-4 text-xs text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border-subtle)] pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── 7. Upgrade Success Celebration Modal ───────────────────────── */}
      {successModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeUp">
          <div className="w-full max-w-md rounded-3xl bg-[var(--bg-card)] border-2 border-[var(--accent-primary)] shadow-2xl p-6 sm:p-8 text-center relative space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 flex items-center justify-center mx-auto shadow-md">
              <Sparkle size={32} weight="fill" className="text-amber-400" />
            </div>

            <div>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-[var(--accent-primary-subtle)] text-[var(--accent-primary-text)] mb-2">
                🎉 Payment Verified & Activated
              </span>
              <h3 className="text-2xl font-black text-[var(--text-primary)] m-0">
                Welcome to {successModalData.planName}!
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1.5 mb-0">
                Your workspace quotas, scanner toolsets, and advanced capabilities have been immediately unlocked.
              </p>
            </div>

            {/* Unlocked Highlights */}
            <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-left space-y-2.5 text-xs">
              <div className="flex items-center justify-between font-bold">
                <span className="text-[var(--text-muted)]">Daily Scan Capacity:</span>
                <span className="text-[var(--accent-primary)] font-mono">{successModalData.scansDaily}</span>
              </div>
              <div className="flex items-center justify-between font-bold">
                <span className="text-[var(--text-muted)]">Active Targets Capacity:</span>
                <span className="text-emerald-500 font-mono">{successModalData.targets}</span>
              </div>
              <div className="pt-2 border-t border-[var(--border-subtle)]">
                <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block mb-1.5">
                  Unlocked Entitlements:
                </span>
                <ul className="space-y-1 p-0 list-none text-[11px] text-[var(--text-secondary)]">
                  <li className="flex items-center gap-1.5">
                    <Check size={13} className="text-emerald-500" weight="bold" />
                    <span>Advanced Scanners (WPScan, Nuclei, Nikto, Amass, Arjun)</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check size={13} className="text-emerald-500" weight="bold" />
                    <span>AI Vulnerability Remediation & PDF/CSV compliance exports</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2">
              <Link
                href="/dashboard/scans/new"
                className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] transition-all flex items-center justify-center gap-2 shadow-md no-underline"
              >
                <span>Launch New Scan Now</span>
                <ArrowRight size={15} weight="bold" />
              </Link>
              <button
                type="button"
                onClick={() => setSuccessModalData(null)}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

