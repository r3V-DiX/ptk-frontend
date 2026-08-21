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
  CheckCircle,
  CalendarCheck,
  DownloadSimple,
  Trash,
  X,
  Lock,
} from '@phosphor-icons/react';
import { createPortal } from 'react-dom';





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
      '20 scans / month calendar capacity',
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
      'Full scanner toolsuite (WPScan, Amass, Arjun, Sqlmap, Katana, etc.)',
      'AI findings remediation & automated risk summaries',
      'Automated recurring scan schedules (Cron)',
      'Executive PDF & CSV compliance exports',
      'Priority execution worker queue',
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

const INDIVIDUAL_FAQS = [
  {
    q: 'How do daily scan limits work on Individual plans?',
    a: 'Daily scan quotas automatically reset every 24 hours at 00:00 UTC. Community Free gives you 4 daily scans, while Pro Researcher unlocks 20 scans per day and up to 500 scans per month.',
  },
  {
    q: 'How does payment processing work with Razorpay?',
    a: 'We support all major Indian and international Credit/Debit Cards, UPI (Google Pay, PhonePe, Paytm, BHIM), NetBanking across 50+ banks, and Digital Wallets via secure, encrypted Razorpay checkout sessions.',
  },
  {
    q: 'What happens immediately when I upgrade to Pro Researcher?',
    a: 'Your personal workspace quotas and tool entitlements unlock instantaneously upon successful payment verification without requiring server restart or re-login.',
  },
  {
    q: 'Can I upgrade to an Organization / Team plan later?',
    a: 'Yes. You can create or join an Organization at any time. Your personal account and your organization workspaces maintain separate billing plans and quotas.',
  },
  {
    q: 'Where can I download tax invoices and payment receipts?',
    a: 'All payment transaction receipts and invoice records are logged in the "Payment History & Invoices" section below on this page immediately after checkout.',
  },
];

const BUSINESS_FAQS = [
  {
    q: 'How are shared workspace quotas distributed among team members?',
    a: 'All members of your organization share the pool of daily/monthly scans and target inventory slots defined by your organization subscription tier.',
  },
  {
    q: 'How do seat licenses and role-based access control (RBAC) work?',
    a: 'Business Pro includes 10 team seats with roles: Owner, Admin, Member, and Auditor. Enterprise allows unlimited seats with custom permissions and SAML SSO.',
  },
  {
    q: 'How does payment processing work with Razorpay?',
    a: 'We support Credit/Debit Cards, UPI, NetBanking, and Corporate invoicing with GST compliance via secure Razorpay checkout.',
  },
  {
    q: 'Can our organization request custom scanner scripts and private runners?',
    a: 'Yes, our Enterprise plan supports dedicated on-premise runner nodes, custom scanning scripts, and tailored SLA agreements.',
  },
];

export default function PlansAndBillingPage() {
  const { isPlatformAdmin } = useAuth();
  const { data: policy, refetch: refetchPolicy } = useOrganizationPolicy();
  const { success: toastSuccess, error: toastError } = useToast();

  const isOrgWorkspace =
    policy?.scope === 'organization' ||
    (!policy?.scope && Boolean(policy?.organization_id && !policy?.organization_id.startsWith('personal')));

  const [annualBilling, setAnnualBilling] = useState(false);
  const [upgradingId, setUpgradingId] = useState<string | null>(null);

  const [invoices, setInvoices] = useState<any[]>([]);
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [reviewOrderPlan, setReviewOrderPlan] = useState<PlanItem | null>(null);
  const [successModalData, setSuccessModalData] = useState<{
    planName: string;
    planTier: string;
    scansDaily: string;
    targets: string;
    features: string[];
  } | null>(null);

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  // Escape key handler to dismiss modals cleanly
  useEffect(() => {
    if (!cancelModalOpen && !successModalData && !reviewOrderPlan) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (cancelModalOpen) setCancelModalOpen(false);
        if (successModalData) setSuccessModalData(null);
        if (reviewOrderPlan) setReviewOrderPlan(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cancelModalOpen, successModalData, reviewOrderPlan]);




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

  // Fetch Invoices
  const fetchInvoices = useCallback(async () => {
    setLoadingInvoices(true);
    try {
      const orgId = isOrgWorkspace ? policy?.organization_id : undefined;
      const res = await ptkClient.get('/api/v2/billing/invoices', {
        params: orgId ? { organization_id: orgId } : undefined,
      });
      const raw = res?.data?.data ?? res?.data;
      const list = raw?.items || (Array.isArray(raw) ? raw : []);
      setInvoices(list);
    } catch {
      setInvoices([]);
    } finally {
      setLoadingInvoices(false);
    }
  }, [isOrgWorkspace, policy?.organization_id]);


  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  // Download PDF Invoice
  const handleDownloadPdf = async (paymentId: string) => {
    try {
      setDownloadingInvoiceId(paymentId);
      const response = await ptkClient.get(`/api/v2/billing/invoices/${paymentId}/pdf`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `INV-2026-${paymentId.slice(-6).toUpperCase()}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toastSuccess('Official PDF Tax Invoice downloaded successfully.');
    } catch {
      toastError('Unable to generate invoice PDF. Please try again.');
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  // Cancel / Downgrade Subscription
  const handleCancelSubscription = async () => {
    try {
      setCancelling(true);
      await ptkClient.post('/api/v2/billing/cancel-subscription', {
        organization_id: isOrgWorkspace ? policy?.organization_id : undefined,
        reason: 'User self-service cancellation',
      });
      toastSuccess('Subscription downgraded. Your workspace is now on Community Free.');
      setCancelModalOpen(false);
      await refetchPolicy();
      await fetchInvoices();
    } catch (err: any) {
      toastError(err?.response?.data?.detail || 'Failed to downgrade subscription.');
    } finally {
      setCancelling(false);
    }
  };

  // Handle Plan Upgrade / Switch - Opens Pre-Checkout Order Review
  const handleUpgradePlan = (plan: PlanItem) => {
    if (plan.tier === 'ENTERPRISE') {
      window.location.href = 'mailto:sales@pentoolkit.com?subject=Enterprise%20Plan%20Inquiry';
      return;
    }
    setReviewOrderPlan(plan);
  };

  // Launch Razorpay Payment Gateway from Order Review
  const executeRazorpayCheckout = async (plan: PlanItem) => {
    setUpgradingId(plan.id);
    await initiateRazorpayCheckout({
      planId: plan.id,
      planName: plan.name,
      organizationId: isOrgWorkspace ? policy?.organization_id : undefined,
      onSuccess: async () => {
        setReviewOrderPlan(null);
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


  const displayedPlans = isOrgWorkspace ? BUSINESS_PLANS : INDIVIDUAL_PLANS;
  const currentFaqs = isOrgWorkspace ? BUSINESS_FAQS : INDIVIDUAL_FAQS;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* ── 1. Header Banner ────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-[var(--border-default)]">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider bg-[var(--accent-primary-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] shadow-2xs">
              <CreditCard size={14} weight="bold" />
              <span>{isOrgWorkspace ? 'Organization Billing & Quotas' : 'Personal Plans & Capacity'}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
              {isOrgWorkspace ? (
                <>
                  <Buildings size={14} className="text-[var(--accent-primary)]" />
                  <span>Organization Workspace: <strong className="text-[var(--text-primary)]">{policy?.organization_id || 'Active Org'}</strong></span>
                </>
              ) : (
                <>
                  <User size={14} className="text-[var(--accent-primary)]" />
                  <span>Personal Researcher Account</span>
                </>
              )}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] m-0">
            {isOrgWorkspace ? 'Organization Subscription & Quotas' : 'Individual Plans & Capacity'}
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1.5 mb-0 max-w-2xl">
            {isOrgWorkspace
              ? 'Manage shared team scan capacity, seats, and enterprise security pipeline quotas for your organization.'
              : 'Dedicated scan limits, tool unlocking, and subscription management tailored specifically for your individual account.'}
          </p>
        </div>

        {/* Current Active Plan Badge */}
        <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-[var(--accent-primary)] text-white flex items-center justify-center shadow-md shrink-0">
            {isPlatformAdmin ? <Crown size={26} weight="fill" /> : <Lightning size={26} weight="fill" />}
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
              Active Tier
            </span>
            <div className="text-base font-black text-[var(--text-primary)] leading-tight flex items-center gap-1.5 mt-0.5">
              <span>{planName}</span>
              {planTier === 'PRO' && <Sparkle size={15} className="text-amber-400" weight="fill" />}
            </div>
            <span className="text-[11px] font-medium text-emerald-500 flex items-center gap-1 mt-1">
              <CheckCircle size={13} weight="fill" />
              <span>Verified & Active</span>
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
              <span>Daily execution allowance</span>
              <strong className="text-[var(--text-secondary)] font-mono">{dailyLimit === null ? '∞' : `${Math.max(0, dailyLimit - dailyUsed)} remaining`}</strong>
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
              <strong className="text-[var(--text-secondary)] font-mono">{monthlyLimit === null ? '∞' : `${Math.max(0, monthlyLimit - monthlyUsed)} remaining`}</strong>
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
              <strong className="text-[var(--text-secondary)] font-mono">{targetLimit === null ? '∞' : `${Math.max(0, targetLimit - targetUsed)} available`}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. Plan Selector & Pricing Cards ────────────────────────────────── */}
      {!isPlatformAdmin && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-[var(--text-primary)] m-0">
                  {isOrgWorkspace ? 'Organization Subscription Plans' : 'Individual Plans & Upgrades'}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--accent-primary-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
                  {isOrgWorkspace ? 'Organization Scope' : 'Individual Solo Scope'}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1 mb-0">
                {isOrgWorkspace
                  ? 'Upgrade your team workspace instantly with Razorpay via Cards, UPI, NetBanking, or Wallets'
                  : 'Upgrade your personal researcher workspace with instant server activation'}
              </p>
            </div>

            {/* Annual Billing Switch */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAnnualBilling(!annualBilling)}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer shadow-2xs ${
                  annualBilling
                    ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30 font-bold'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
                }`}
              >
                <CalendarCheck size={16} weight={annualBilling ? 'bold' : 'regular'} />
                <span>Annual Billing</span>
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-500 text-white uppercase">
                  Save 20%
                </span>
              </button>
            </div>
          </div>

          {/* Pricing Grid */}
          <div className={`grid grid-cols-1 ${displayedPlans.length === 2 ? 'md:grid-cols-2 max-w-4xl' : 'md:grid-cols-3'} gap-6`}>
            {displayedPlans.map((p) => {
              const isCurrent =
                (planTier === p.tier && p.tier !== 'FREE') ||
                (planTier === 'FREE' && p.tier === 'FREE');

              const monthlyPrice = annualBilling ? Math.round(p.monthlyPriceInr * 0.8) : p.monthlyPriceInr;

              return (
                <div
                  key={p.id}
                  className={`rounded-2xl p-6 flex flex-col justify-between transition-all duration-200 ${
                    p.highlighted
                      ? 'bg-[var(--bg-card)] border-2 border-[var(--accent-primary)] shadow-lg relative ring-4 ring-[var(--accent-primary)]/10'
                      : 'bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs hover:border-[var(--border-strong)]'
                  }`}
                >
                  {p.highlighted && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[var(--accent-primary)] text-white shadow-md flex items-center gap-1">
                      <Sparkle size={12} weight="fill" className="text-amber-300" />
                      <span>Most Popular & Recommended</span>
                    </div>
                  )}

                  <div>
                    {/* Header */}
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xl font-black text-[var(--text-primary)] m-0">{p.name}</h3>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono uppercase bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                        {p.tier}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--text-muted)] m-0 mb-5 min-h-[32px]">{p.tagline}</p>

                    {/* Price */}
                    <div className="flex items-baseline gap-1.5 mb-5 pb-4 border-b border-[var(--border-subtle)]">
                      <span className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] tracking-tight">
                        {p.monthlyPriceInr === 0 ? '₹0' : `₹${monthlyPrice.toLocaleString()}`}
                      </span>
                      <span className="text-xs text-[var(--text-muted)] font-medium">/ month</span>
                      {annualBilling && p.monthlyPriceInr > 0 && (
                        <span className="ml-auto text-[11px] font-semibold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                          Billed Annually
                        </span>
                      )}
                    </div>

                    {/* Quota Highlights */}
                    <div className="grid grid-cols-2 gap-2 mb-5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Daily Limit</span>
                        <strong className="text-[var(--text-primary)] text-xs sm:text-sm font-bold">{p.scansDaily}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Targets Capacity</span>
                        <strong className="text-[var(--text-primary)] text-xs sm:text-sm font-bold">{p.targets}</strong>
                      </div>
                    </div>

                    {/* Feature List */}
                    <div className="mb-6">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-3">
                        Included Features:
                      </span>
                      <ul className="space-y-2.5 p-0 list-none text-xs text-[var(--text-secondary)]">
                        {p.features.map((feat, fIdx) => (
                          <li key={fIdx} className="flex items-start gap-2.5">
                            <Check size={15} className="text-emerald-500 shrink-0 mt-0.5" weight="bold" />
                            <span className="leading-snug">{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Action CTA */}
                  <div className="pt-4 border-t border-[var(--border-subtle)]">
                    {isCurrent ? (
                      <button
                        type="button"
                        disabled
                        className="w-full py-3 px-4 rounded-xl text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center gap-1.5 cursor-default"
                      >
                        <CheckCircle size={16} weight="fill" />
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

          {/* Multi-seat / Organization Callout for Personal Accounts */}
          {!isOrgWorkspace && (
            <div className="p-5 rounded-2xl bg-gradient-to-r from-[var(--bg-card)] to-[var(--bg-elevated)] border border-[var(--border-default)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-[var(--accent-primary-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] shrink-0">
                  <UsersThree size={22} weight="bold" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">Looking for Team & Multi-Seat Collaboration?</h4>
                  <p className="text-xs text-[var(--text-muted)] mt-1 mb-0 max-w-2xl">
                    Need to share asset inventories, collaborate with squad members, configure RBAC permissions, or run bulk scans? Manage an organization workspace.
                  </p>
                </div>
              </div>
              <Link
                href="/dashboard/settings?tab=organizations"
                className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] text-[var(--text-primary)] no-underline transition-all shadow-2xs"
              >
                <span>Manage Organizations</span>
                <ArrowRight size={14} weight="bold" />
              </Link>
            </div>
          )}
        </div>
      )}

      {/* ── 4. Comprehensive Feature Comparison Matrix ──────────────────────── */}
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <Stack size={20} className="text-[var(--accent-primary)]" />
            <span>{isOrgWorkspace ? 'Organization Feature Comparison Matrix' : 'Individual Plan Feature Comparison Matrix'}</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-1 mb-0">
            {isOrgWorkspace
              ? 'Compare scanner tools, automated workflows, and enterprise compliance across organization subscription tiers.'
              : 'Direct comparison between Community Free and Pro Researcher for solo researchers and security engineers.'}
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">Capability & Scanner Tool</th>
                {isOrgWorkspace ? (
                  <>
                    <th className="px-6 py-4 text-center">Team Starter</th>
                    <th className="px-6 py-4 text-center bg-[var(--accent-primary-subtle)]/30 text-[var(--accent-primary-text)] font-black">
                      Business Pro
                    </th>
                    <th className="px-6 py-4 text-center">Enterprise</th>
                  </>
                ) : (
                  <>
                    <th className="px-6 py-4 text-center w-1/4">Community Free</th>
                    <th className="px-6 py-4 text-center w-1/3 bg-[var(--accent-primary-subtle)]/30 text-[var(--accent-primary-text)] font-black">
                      Pro Researcher (Recommended)
                    </th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {/* Category 1: Scanner Tools */}
              <tr className="bg-[var(--bg-elevated)]/60 font-bold text-[11px] text-[var(--text-primary)] uppercase">
                <td colSpan={isOrgWorkspace ? 4 : 3} className="px-6 py-2.5">
                  1. Scanner Tools & Integrations
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">
                  Core Scanners (Nmap, Nuclei, SSLScan, Nikto, Trivy)
                </td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Included</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold bg-[var(--accent-primary-subtle)]/10">✓ Included</td>
                {isOrgWorkspace && (
                  <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Included</td>
                )}
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">
                  Web & CMS Scanners (WPScan, Arjun, Katana)
                </td>
                <td className="px-6 py-3.5 text-center text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[10px] font-semibold">
                    🔒 Locked
                  </span>
                </td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold bg-[var(--accent-primary-subtle)]/10">✓ Full Access</td>
                {isOrgWorkspace && (
                  <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Full Access</td>
                )}
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">
                  Reconnaissance & OSINT (Amass, Sublist3r, Assetfinder)
                </td>
                <td className="px-6 py-3.5 text-center text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[10px] font-semibold">
                    🔒 Locked
                  </span>
                </td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold bg-[var(--accent-primary-subtle)]/10">✓ Full Access</td>
                {isOrgWorkspace && (
                  <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Full Access</td>
                )}
              </tr>

              {/* Category 2: Execution Quotas */}
              <tr className="bg-[var(--bg-elevated)]/60 font-bold text-[11px] text-[var(--text-primary)] uppercase">
                <td colSpan={isOrgWorkspace ? 4 : 3} className="px-6 py-2.5">
                  2. Execution Quotas & Pipelines
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">Daily Scan Capacity</td>
                <td className="px-6 py-3.5 text-center font-mono">
                  {isOrgWorkspace ? '20 scans / day' : '4 scans / day'}
                </td>
                <td className="px-6 py-3.5 text-center font-mono font-bold text-[var(--accent-primary)] bg-[var(--accent-primary-subtle)]/10">
                  {isOrgWorkspace ? '50 scans / day' : '20 scans / day'}
                </td>
                {isOrgWorkspace && (
                  <td className="px-6 py-3.5 text-center font-mono font-bold text-emerald-500">Unlimited</td>
                )}
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">Monthly Scan Allowance</td>
                <td className="px-6 py-3.5 text-center font-mono">
                  {isOrgWorkspace ? '50 scans / mo' : '20 scans / mo'}
                </td>
                <td className="px-6 py-3.5 text-center font-mono font-bold text-[var(--accent-primary)] bg-[var(--accent-primary-subtle)]/10">
                  {isOrgWorkspace ? '1,000 scans / mo' : '500 scans / mo'}
                </td>
                {isOrgWorkspace && (
                  <td className="px-6 py-3.5 text-center font-mono font-bold text-emerald-500">Unlimited</td>
                )}
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">Active Target Slots</td>
                <td className="px-6 py-3.5 text-center font-mono">
                  {isOrgWorkspace ? '5 targets' : '2 targets'}
                </td>
                <td className="px-6 py-3.5 text-center font-mono font-bold text-[var(--accent-primary)] bg-[var(--accent-primary-subtle)]/10">
                  {isOrgWorkspace ? '50 targets' : '25 targets'}
                </td>
                {isOrgWorkspace && (
                  <td className="px-6 py-3.5 text-center font-mono font-bold text-emerald-500">Unlimited</td>
                )}
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">Automated Scheduled Scans (Cron)</td>
                <td className="px-6 py-3.5 text-center text-[var(--text-muted)]">—</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold bg-[var(--accent-primary-subtle)]/10">✓ Included</td>
                {isOrgWorkspace && (
                  <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Included</td>
                )}
              </tr>

              {/* Category 3: Reporting & AI */}
              <tr className="bg-[var(--bg-elevated)]/60 font-bold text-[11px] text-[var(--text-primary)] uppercase">
                <td colSpan={isOrgWorkspace ? 4 : 3} className="px-6 py-2.5">
                  3. Reports & AI Remediation
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">Live Interactive HTML Reports</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold bg-[var(--accent-primary-subtle)]/10">✓</td>
                {isOrgWorkspace && (
                  <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓</td>
                )}
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">Executive PDF & CSV Compliance Export</td>
                <td className="px-6 py-3.5 text-center text-[var(--text-muted)]">—</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold bg-[var(--accent-primary-subtle)]/10">✓ Full Export</td>
                {isOrgWorkspace && (
                  <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Custom Brand</td>
                )}
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">AI Vulnerability Remediation Workflows</td>
                <td className="px-6 py-3.5 text-center text-[var(--text-muted)]">—</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold bg-[var(--accent-primary-subtle)]/10">✓ AI Remediation</td>
                {isOrgWorkspace && (
                  <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">✓ Dedicated LLM</td>
                )}
              </tr>
              <tr>
                <td className="px-6 py-3.5 font-medium text-[var(--text-primary)]">Worker Execution Queue</td>
                <td className="px-6 py-3.5 text-center text-[var(--text-muted)]">Standard</td>
                <td className="px-6 py-3.5 text-center text-emerald-500 font-bold bg-[var(--accent-primary-subtle)]/10">Priority Worker</td>
                {isOrgWorkspace && (
                  <td className="px-6 py-3.5 text-center text-emerald-500 font-bold">Dedicated Cluster</td>
                )}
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
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold transition-all hover:bg-[var(--bg-hover)] cursor-pointer shadow-2xs"
          >
            <ArrowClockwise size={14} className={loadingInvoices ? 'animate-spin' : ''} />
            <span>Refresh History</span>
          </button>
        </div>

        {invoices.length === 0 ? (
          <div className="p-10 text-center rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)]">
            <CreditCard size={40} className="mx-auto text-[var(--text-muted)] mb-3 opacity-60" />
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
                  <th className="px-6 py-3.5 text-right">Tax Invoice</th>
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
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-500 border border-emerald-500/30">
                        {inv.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownloadPdf(inv.payment_id)}
                        disabled={downloadingInvoiceId === inv.payment_id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] hover:border-[var(--accent-border)] text-xs font-semibold transition-all cursor-pointer shadow-2xs disabled:opacity-50"
                        title="Download official PDF Tax Receipt"
                      >
                        {downloadingInvoiceId === inv.payment_id ? (
                          <SpinnerGap size={14} className="animate-spin text-[var(--accent-primary)]" />
                        ) : (
                          <DownloadSimple size={14} className="text-[var(--accent-primary)]" />
                        )}
                        <span>PDF Invoice</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}
      </div>

      {/* ── 6. Manage Active Subscription (If Paid Tier) ────────────────── */}
      {planTier !== 'FREE' && !isPlatformAdmin && (
        <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 flex items-center justify-center">
                <CheckCircle size={22} weight="fill" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                  Active Subscription: {planName}
                </h3>
                <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5">
                  Your plan is active and backed by verified Razorpay checkout billing.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCancelModalOpen(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-500 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Trash size={14} />
              <span>Cancel / Downgrade Plan</span>
            </button>
          </div>
        </div>
      )}

      {/* ── 7. Frequently Asked Questions ─────────────────────────────────── */}
      <div className="space-y-4 pt-4 border-t border-[var(--border-default)]">
        <h2 className="text-xl font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
          <Info size={20} className="text-[var(--accent-primary)]" />
          <span>Frequently Asked Questions</span>
        </h2>

        <div className="space-y-3">
          {currentFaqs.map((faq, idx) => {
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

      {/* ── 8. Cancel Subscription Modal ──────────────────────────────────── */}
      {mounted && cancelModalOpen && createPortal(
        <div
          className="fixed inset-0 z-[var(--z-dialog,600)] flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-[2px] animate-fadeUp"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCancelModalOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="downgrade-modal-title"
        >
          <div className="w-full max-w-[620px] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden ring-1 ring-white/10 space-y-0 text-left relative z-10">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-elevated)]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center shrink-0">
                  <WarningCircle size={18} weight="bold" />
                </div>
                <div>
                  <h3 id="downgrade-modal-title" className="text-base font-semibold text-[var(--text-primary)] m-0 leading-tight">
                    Downgrade to Free
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5 font-normal">
                    You&apos;re currently on {planName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="w-7 h-7 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors flex items-center justify-center cursor-pointer"
                aria-label="Close dialog"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-4">
              {/* Intro message */}
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0">
                Downgrading will remove access to several Pro capabilities and reduce your workspace limits. Review the changes before continuing.
              </p>

              {/* What You'll Lose Plan Comparison Card */}
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 space-y-2.5">
                {/* Column Headers */}
                <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                  <span className="text-[10px] font-bold tracking-wider uppercase text-[var(--text-muted)]">
                    WHAT YOU&apos;LL LOSE
                  </span>
                  <div className="flex items-center text-[10px] font-bold tracking-wider uppercase">
                    <span className="text-[var(--text-primary)] text-right w-24 sm:w-28">
                      {planName.toUpperCase()}
                    </span>
                    <span className="text-[var(--text-muted)] text-right w-20 sm:w-24">
                      FREE
                    </span>
                  </div>
                </div>

                {/* Rows with contextual icons */}
                <div className="divide-y divide-[var(--border-subtle)] text-xs">
                  {/* Row 1: Daily scans */}
                  <div className="py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[var(--text-primary)]">
                      <Lightning size={14} className="text-[var(--accent-primary)] shrink-0" />
                      <span className="font-medium">Daily scans</span>
                    </div>
                    <div className="flex items-center text-xs font-mono">
                      <span className="text-[var(--text-primary)] font-medium text-right w-24 sm:w-28">
                        {dailyLimit ? `${dailyLimit}/day` : '20/day'}
                      </span>
                      <span className="text-neutral-500 dark:text-neutral-400 font-medium text-right w-20 sm:w-24">
                        {isOrgWorkspace ? '20/day' : '4/day'}
                      </span>
                    </div>
                  </div>

                  {/* Row 2: Active targets */}
                  <div className="py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[var(--text-primary)]">
                      <Shield size={14} className="text-[var(--accent-primary)] shrink-0" />
                      <span className="font-medium">Active targets</span>
                    </div>
                    <div className="flex items-center text-xs font-mono">
                      <span className="text-[var(--text-primary)] font-medium text-right w-24 sm:w-28">
                        {targetLimit ?? 25}
                      </span>
                      <span className="text-neutral-500 dark:text-neutral-400 font-medium text-right w-20 sm:w-24">
                        {isOrgWorkspace ? '5' : '2'}
                      </span>
                    </div>
                  </div>

                  {/* Row 3: Advanced scanners */}
                  <div className="py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[var(--text-primary)]">
                      <Stack size={14} className="text-[var(--accent-primary)] shrink-0" />
                      <span className="font-medium">Advanced scanners</span>
                    </div>
                    <div className="flex items-center text-xs">
                      <span className="text-[var(--text-primary)] font-medium text-right w-24 sm:w-28">
                        Included
                      </span>
                      <span className="text-rose-500 font-medium text-right w-20 sm:w-24">
                        Locked
                      </span>
                    </div>
                  </div>

                  {/* Row 4: Scheduled scans */}
                  <div className="py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[var(--text-primary)]">
                      <CalendarCheck size={14} className="text-[var(--accent-primary)] shrink-0" />
                      <span className="font-medium">Scheduled scans</span>
                    </div>
                    <div className="flex items-center text-xs">
                      <span className="text-[var(--text-primary)] font-medium text-right w-24 sm:w-28">
                        Included
                      </span>
                      <span className="text-amber-500 font-medium text-right w-20 sm:w-24">
                        Paused
                      </span>
                    </div>
                  </div>

                  {/* Row 5: AI Remediation */}
                  <div className="py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[var(--text-primary)]">
                      <Sparkle size={14} className="text-[var(--accent-primary)] shrink-0" />
                      <span className="font-medium">AI Remediation</span>
                    </div>
                    <div className="flex items-center text-xs">
                      <span className="text-[var(--text-primary)] font-medium text-right w-24 sm:w-28">
                        Included
                      </span>
                      <span className="text-rose-500 font-medium text-right w-20 sm:w-24">
                        Unavailable
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* After downgrade note */}
              <div className="space-y-1 text-xs">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  After downgrade
                </div>
                <p className="text-[11px] text-[var(--text-muted)] leading-relaxed m-0">
                  Your workspace will continue to work on the Free plan with reduced scan capacity and feature access.
                </p>
              </div>

              {/* Billing Information Row */}
              <div className="flex items-center justify-between text-xs py-2 border-t border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">Subscription change</span>
                <span className="font-medium text-[var(--text-primary)]">Effective immediately</span>
              </div>

              {/* Compact Data Safety Callout */}
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-500/[0.07] border border-emerald-500/20 text-xs">
                <CheckCircle size={16} weight="bold" className="shrink-0 mt-0.5 text-emerald-500" />
                <div>
                  <div className="font-bold text-[var(--text-primary)] text-xs">Your data is safe</div>
                  <div className="text-[var(--text-secondary)] text-[11px] mt-0.5 leading-relaxed">
                    Existing reports, targets, and vulnerability findings will remain available in your workspace.
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer - Actions aligned together on the right */}
            <div className="px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleCancelSubscription}
                disabled={cancelling}
                className="py-2 px-4 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-500/10 border border-rose-500/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {cancelling ? (
                  <>
                    <SpinnerGap size={13} className="animate-spin" />
                    <span>Downgrading...</span>
                  </>
                ) : (
                  <span>Downgrade to Free</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="py-2 px-5 rounded-xl text-xs font-semibold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <span>{planName.includes('Pro') ? 'Keep Pro' : 'Keep Subscription'}</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── 8b. Pre-Checkout Order Review Modal ────────────────────────────── */}
      {mounted && reviewOrderPlan && createPortal(

        <div
          className="fixed inset-0 z-[var(--z-dialog,600)] flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-[2px] animate-fadeUp"
          onClick={(e) => {
            if (e.target === e.currentTarget && !upgradingId) setReviewOrderPlan(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-review-modal-title"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden ring-1 ring-white/10 space-y-0 text-left relative z-10">
            {/* Header */}
            <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-elevated)]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] flex items-center justify-center shrink-0 shadow-2xs">
                  <Crown size={20} weight="fill" />
                </div>
                <div>
                  <h3 id="order-review-modal-title" className="text-base font-bold text-[var(--text-primary)] m-0 leading-tight">
                    Review & Complete Upgrade
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5 font-normal">
                    Workspace: {isOrgWorkspace ? (policy?.organization_name ?? 'Organization Workspace') : 'Personal Workspace'} · {annualBilling ? 'Annual Billing (20% Off)' : 'Monthly Billing'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReviewOrderPlan(null)}
                disabled={Boolean(upgradingId)}
                className="w-7 h-7 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors flex items-center justify-center cursor-pointer disabled:opacity-50"
                aria-label="Close dialog"
              >
                <X size={16} />
              </button>
            </div>

            {/* Content Body: Split Layout */}
            <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Left Column: What's Unlocked */}
              <div className="md:col-span-7 space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Selected Plan
                    </span>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--accent-primary-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
                      {reviewOrderPlan.tier}
                    </span>
                  </div>
                  <h4 className="text-lg font-bold text-[var(--text-primary)] m-0 mt-1">
                    {reviewOrderPlan.name}
                  </h4>
                  <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5">
                    {reviewOrderPlan.tagline}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                    Capabilities & Quotas Unlocked
                  </span>
                  <ul className="space-y-2 p-0 list-none text-xs text-[var(--text-secondary)] m-0">
                    <li className="flex items-center gap-2">
                      <Lightning size={14} className="text-[var(--accent-primary)] shrink-0" weight="bold" />
                      <span><strong>{reviewOrderPlan.scansDaily}</strong> Daily Scans (high-speed queue)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Shield size={14} className="text-[var(--accent-primary)] shrink-0" weight="bold" />
                      <span><strong>{reviewOrderPlan.targets}</strong> Active Security Monitoring Targets</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Stack size={14} className="text-[var(--accent-primary)] shrink-0" weight="bold" />
                      <span>Full Scanner Suite (WPScan, Nuclei, Nikto, Amass)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Sparkle size={14} className="text-[var(--accent-primary)] shrink-0" weight="bold" />
                      <span>AI Vulnerability Remediation & Studio Reports</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CalendarCheck size={14} className="text-[var(--accent-primary)] shrink-0" weight="bold" />
                      <span>Automated Cron Pipeline & Instant Webhooks</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Right Column: Itemized Tax Invoice Breakdown */}
              <div className="md:col-span-5 flex flex-col justify-between space-y-4">
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 space-y-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                    Order Summary
                  </span>
                  
                  {(() => {
                    const inrTotal = annualBilling
                      ? Math.round(reviewOrderPlan.monthlyPriceInr * 12 * 0.8)
                      : (reviewOrderPlan.monthlyPriceInr || 2499);
                    const subtotal = Math.round((inrTotal / 1.18) * 100) / 100;
                    const gst = Math.round((inrTotal - subtotal) * 100) / 100;


                    return (
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between text-[var(--text-secondary)]">
                          <span>Subtotal ({annualBilling ? 'Annual' : 'Monthly'})</span>
                          <span className="font-mono text-[var(--text-primary)]">INR {subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex justify-between text-[var(--text-secondary)]">
                          <span>18% GST (CGST + SGST)</span>
                          <span className="font-mono text-[var(--text-primary)]">INR {gst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="pt-2 border-t border-[var(--border-subtle)] flex justify-between items-baseline font-bold">
                          <span className="text-[var(--text-primary)]">Total Due Today</span>
                          <span className="text-base text-[var(--accent-primary)] font-mono">
                            ₹{inrTotal.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Trust Seals */}
                <div className="space-y-1.5 px-1 text-[11px] text-[var(--text-muted)]">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-emerald-500 shrink-0" weight="bold" />
                    <span>256-Bit Bank-Grade TLS Encryption</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle size={14} className="text-emerald-500 shrink-0" weight="bold" />
                    <span>Instant Workspace Entitlements Activation</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Receipt size={14} className="text-emerald-500 shrink-0" weight="bold" />
                    <span>Official GST Tax Invoice with Email Delivery</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setReviewOrderPlan(null)}
                disabled={Boolean(upgradingId)}
                className="py-2 px-4 rounded-xl text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-all cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => executeRazorpayCheckout(reviewOrderPlan)}
                disabled={Boolean(upgradingId)}
                className="py-2.5 px-6 rounded-xl text-xs font-bold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:opacity-75"
              >
                {upgradingId === reviewOrderPlan.id ? (
                  <>
                    <SpinnerGap size={15} className="animate-spin" />
                    <span>Connecting Gateway...</span>
                  </>
                ) : (
                  <>
                    <Lock size={14} weight="bold" />
                    <span>Proceed to Secure Payment</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── 9. Upgrade Success Celebration Modal ───────────────────────── */}

      {mounted && successModalData && createPortal(
        <div className="fixed inset-0 z-[var(--z-dialog,600)] flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-[2px] animate-fadeUp">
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
        </div>,
        document.body
      )}
    </div>
  );
}



