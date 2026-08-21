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
  CaretRight,
  Clock,
  Stack,
  UsersThree,
  CheckCircle,
  CalendarCheck,
  DownloadSimple,
  Trash,
  X,
  Lock,
  Globe,
  FileText,
  EnvelopeSimple,
  Question,
  Crosshair,
  Pulse,
} from '@phosphor-icons/react';
import { createPortal } from 'react-dom';

import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/contexts/auth-context';
import { ptkClient } from '@/lib/api/client';
import { initiateRazorpayCheckout } from '@/lib/razorpay';

// ─── Plan Data Models ──────────────────────────────────────────────────────────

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
    tagline: 'Essential security auditing for individual researchers and engineers.',
    scansDaily: '4 scans / day',
    scansMonthly: '20 scans / mo',
    targets: '2 targets',
    seats: '1 seat',
    features: [
      '4 daily scans (resets at 00:00 UTC)',
      '20 monthly scans capacity',
      '2 active target inventory slots',
      'Core tools (Nmap, Nuclei, SSLScan, Nikto, Trivy)',
      'Interactive HTML reports & downloads',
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
    tagline: 'High-capacity perimeter scanning with AI analysis and full tool unlocking.',
    scansDaily: '20 scans / day',
    scansMonthly: '500 scans / mo',
    targets: '25 targets',
    seats: '1 seat',
    highlighted: true,
    features: [
      '20 daily scans & 500 monthly scans',
      '25 active target inventory slots',
      'Full scanner toolsuite (WPScan, Amass, Arjun, Katana, etc.)',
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
    tagline: 'Collaborative multi-member workspace for small security squads.',
    scansDaily: '20 scans / day',
    scansMonthly: '50 scans / mo',
    targets: '5 targets',
    seats: '3 seats',
    features: [
      '20 daily scans (resets at 00:00 UTC)',
      '50 monthly shared workspace capacity',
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
    tagline: 'Continuous perimeter scanning, bulk discovery, and compliance exports.',
    scansDaily: '50 scans / day',
    scansMonthly: '1,000 scans / mo',
    targets: '50 targets',
    seats: '10 seats',
    highlighted: true,
    features: [
      '50 daily scans & 1,000 monthly scans',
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
    tagline: 'Dedicated infrastructure, custom toolchains, and tailored SLAs.',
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
    a: 'Daily scan quotas automatically reset every 24 hours at 00:00 UTC. Community Free includes 4 daily scans, while Pro Researcher unlocks 20 scans per day and up to 500 scans per month.',
  },
  {
    q: 'How does payment processing work with Razorpay?',
    a: 'We support all major Indian and international Credit/Debit Cards, UPI (Google Pay, PhonePe, Paytm, BHIM), NetBanking across 50+ banks, and Digital Wallets via 256-bit bank-grade TLS encrypted Razorpay checkout sessions.',
  },
  {
    q: 'What happens immediately when I upgrade to Pro Researcher?',
    a: 'Your workspace quotas and tool entitlements unlock instantaneously upon successful payment verification without requiring server restart or re-login.',
  },
  {
    q: 'Can I upgrade to an Organization or Team plan later?',
    a: 'Yes. You can create or join an Organization at any time. Your personal account and your organization workspaces maintain separate billing plans and quotas.',
  },
  {
    q: 'Where can I download GST tax invoices and payment receipts?',
    a: 'All payment transaction receipts and official GST invoice PDFs are logged in the "Payment History & Invoices" section below on this page immediately after checkout.',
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
    q: 'How does tax invoicing work for businesses?',
    a: 'All invoices include itemized 18% GST (CGST + SGST) breakdown and support input tax credit for registered corporate entities.',
  },
  {
    q: 'Can our organization request custom scanner scripts and private runners?',
    a: 'Yes, our Enterprise plan supports dedicated runner nodes, custom scanning scripts, and tailored SLA agreements.',
  },
];

export default function PlansAndBillingPage() {
  const { isPlatformAdmin, user } = useAuth();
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

  // Comparison categories collapsible states
  const [openMatrixSections, setOpenMatrixSections] = useState<Record<string, boolean>>({
    tools: true,
    quotas: true,
    reporting: false,
  });

  const toggleMatrixSection = (sectionKey: string) => {
    setOpenMatrixSections((prev) => ({
      ...prev,
      [sectionKey]: !prev[sectionKey],
    }));
  };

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
    ? 'Platform Admin'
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
      toastSuccess('Official PDF Tax Invoice downloaded.');
    } catch {
      toastError('Unable to generate invoice PDF.');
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
      toastSuccess('Subscription downgraded. Workspace is now on Community Free.');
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
        toastSuccess(`Plan upgraded to ${plan.name}! Quotas and features are active.`);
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
    <div className="w-full min-w-0 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* ── Single Elevated Workspace Surface ───────────────────────────────── */}
      <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-sm p-6 sm:p-8 lg:p-10 space-y-8 sm:space-y-10">
        
        {/* ── Section 1: Page Header ────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--border-default)]">
          <div>
            <div className="flex items-center gap-3 mb-1.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] m-0">
                Plans & Billing
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                {isOrgWorkspace ? (
                  <>
                    <Buildings size={14} className="text-[var(--accent-primary)]" />
                    <span>Organization: <strong className="text-[var(--text-primary)]">{policy?.organization_id || 'Active'}</strong></span>
                  </>
                ) : (
                  <>
                    <User size={14} className="text-[var(--accent-primary)]" />
                    <span>Personal Workspace</span>
                  </>
                )}
              </span>
            </div>
            <p className="text-sm text-[var(--text-secondary)] m-0">
              Manage your subscription, security execution quotas, and workspace billing history.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={fetchInvoices}
              disabled={loadingInvoices}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold transition-colors cursor-pointer shadow-xs disabled:opacity-50"
              title="Refresh quotas and invoices"
            >
              <ArrowClockwise size={14} className={loadingInvoices ? 'animate-spin text-[var(--accent-primary)]' : ''} />
              <span>Refresh Status</span>
            </button>

            <a
              href="#invoices-section"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-xs font-semibold transition-colors no-underline shadow-xs"
            >
              <Receipt size={14} className="text-[var(--accent-primary)]" />
              <span>Invoices</span>
            </a>
          </div>
        </div>

        {/* ── Section 2: Current Plan (Prominent Hero) ───────────────────────── */}
        <section aria-labelledby="current-plan-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                CURRENT SUBSCRIPTION
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-500 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>ACTIVE</span>
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-default)] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] flex items-center justify-center shrink-0 shadow-xs">
                {isPlatformAdmin ? (
                  <Crown size={26} weight="fill" />
                ) : planTier === 'ENTERPRISE' ? (
                  <ShieldCheck size={26} weight="fill" />
                ) : (
                  <Lightning size={26} weight="fill" />
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-baseline gap-3 flex-wrap">
                  <h2 id="current-plan-heading" className="text-2xl font-bold text-[var(--text-primary)] m-0">
                    {planName}
                  </h2>
                  <span className="text-base font-bold text-[var(--text-secondary)]">
                    {planTier === 'FREE' ? '₹0 / month' : isOrgWorkspace ? '₹7,999 / month' : '₹2,499 / month'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] m-0">
                  {isPlatformAdmin
                    ? 'Platform Administrator with universal bypass and infinite scan execution capacity.'
                    : planTier === 'FREE'
                    ? 'Community Free tier for solo research. Upgrade to unlock 20+ daily scans, AI remediation, and automated Cron pipelines.'
                    : 'Active Razorpay subscription. Quotas, priority queues, and compliance exports are fully operational.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-[var(--border-subtle)]">
              {planTier === 'FREE' && !isPlatformAdmin ? (
                <a
                  href="#plans-selection"
                  className="px-4 py-2.5 rounded-lg text-xs font-bold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] transition-colors flex items-center gap-2 shadow-xs no-underline cursor-pointer"
                >
                  <Sparkle size={14} weight="fill" className="text-amber-300" />
                  <span>Upgrade to Pro</span>
                  <ArrowRight size={13} weight="bold" />
                </a>
              ) : planTier !== 'FREE' && !isPlatformAdmin ? (
                <div className="flex items-center gap-2.5">
                  <a
                    href="#plans-selection"
                    className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-strong)] transition-colors no-underline shadow-xs"
                  >
                    Change Plan
                  </a>
                  <button
                    type="button"
                    onClick={() => setCancelModalOpen(true)}
                    className="px-3 py-2 rounded-lg text-xs font-medium text-rose-500 hover:text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash size={13} />
                    <span>Downgrade</span>
                  </button>
                </div>
              ) : (
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Universal Admin Access
                </span>
              )}
            </div>
          </div>
        </section>

        {/* ── Section 3: Usage & Limits ─────────────────────────────────────── */}
        <section aria-labelledby="usage-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock size={18} className="text-[var(--accent-primary)]" />
              <h2 id="usage-heading" className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
                Usage & Limits
              </h2>
            </div>
            <span className="text-xs text-[var(--text-muted)]">
              Daily quotas reset at 00:00 UTC
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Daily Scans */}
            <div className="p-4 sm:p-5 rounded-xl bg-[var(--bg-elevated)]/40 border border-[var(--border-default)] shadow-xs flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                    <Pulse size={16} className="text-[var(--accent-primary)]" />
                    <span>Daily Scans</span>
                  </span>
                  <span className="font-bold font-mono text-base text-[var(--text-primary)]">
                    {dailyLimit === null ? 'Unlimited' : `${dailyUsed} / ${dailyLimit}`}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[var(--bg-card)] overflow-hidden border border-[var(--border-subtle)]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      dailyPct >= 100
                        ? 'bg-[var(--status-error,#ef4444)]'
                        : dailyPct >= 80
                        ? 'bg-[var(--status-warning,#f59e0b)]'
                        : 'bg-[var(--accent-primary)]'
                    }`}
                    style={{ width: `${dailyLimit === null ? 10 : dailyPct}%` }}
                  />
                </div>
              </div>
              <div className="text-xs text-[var(--text-muted)] flex items-center justify-between pt-1 border-t border-[var(--border-subtle)]">
                <span>Remaining capacity</span>
                <strong className="text-[var(--text-primary)] font-mono text-xs">
                  {dailyLimit === null ? '∞' : `${Math.max(0, dailyLimit - dailyUsed)} scans`}
                </strong>
              </div>
            </div>

            {/* Monthly Scans */}
            <div className="p-4 sm:p-5 rounded-xl bg-[var(--bg-elevated)]/40 border border-[var(--border-default)] shadow-xs flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                    <CalendarCheck size={16} className="text-[var(--accent-primary)]" />
                    <span>Monthly Scans</span>
                  </span>
                  <span className="font-bold font-mono text-base text-[var(--text-primary)]">
                    {monthlyLimit === null ? 'Unlimited' : `${monthlyUsed} / ${monthlyLimit}`}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[var(--bg-card)] overflow-hidden border border-[var(--border-subtle)]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      monthlyPct >= 100
                        ? 'bg-[var(--status-error,#ef4444)]'
                        : monthlyPct >= 80
                        ? 'bg-[var(--status-warning,#f59e0b)]'
                        : 'bg-[var(--accent-primary)]'
                    }`}
                    style={{ width: `${monthlyLimit === null ? 10 : monthlyPct}%` }}
                  />
                </div>
              </div>
              <div className="text-xs text-[var(--text-muted)] flex items-center justify-between pt-1 border-t border-[var(--border-subtle)]">
                <span>Monthly allowance</span>
                <strong className="text-[var(--text-primary)] font-mono text-xs">
                  {monthlyLimit === null ? '∞' : `${Math.max(0, monthlyLimit - monthlyUsed)} scans`}
                </strong>
              </div>
            </div>

            {/* Target Inventory */}
            <div className="p-4 sm:p-5 rounded-xl bg-[var(--bg-elevated)]/40 border border-[var(--border-default)] shadow-xs flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                    <Crosshair size={16} className="text-[var(--accent-primary)]" />
                    <span>Target Inventory</span>
                  </span>
                  <span className="font-bold font-mono text-base text-[var(--text-primary)]">
                    {targetLimit === null ? 'Unlimited' : `${targetUsed} / ${targetLimit}`}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[var(--bg-card)] overflow-hidden border border-[var(--border-subtle)]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      targetPct >= 100
                        ? 'bg-[var(--status-error,#ef4444)]'
                        : targetPct >= 80
                        ? 'bg-[var(--status-warning,#f59e0b)]'
                        : 'bg-[var(--accent-primary)]'
                    }`}
                    style={{ width: `${targetLimit === null ? 10 : targetPct}%` }}
                  />
                </div>
              </div>
              <div className="text-xs text-[var(--text-muted)] flex items-center justify-between pt-1 border-t border-[var(--border-subtle)]">
                <span>Active scope slots</span>
                <strong className="text-[var(--text-primary)] font-mono text-xs">
                  {targetLimit === null ? '∞' : `${Math.max(0, targetLimit - targetUsed)} available`}
                </strong>
              </div>
            </div>
          </div>
        </section>

        {/* ── Section 4: Available Plans ─────────────────────────────────────── */}
        {!isPlatformAdmin && (
          <section id="plans-selection" aria-labelledby="available-plans-heading" className="space-y-5 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 id="available-plans-heading" className="text-lg font-bold text-[var(--text-primary)] m-0">
                  {isOrgWorkspace ? 'Organization Subscription Plans' : 'Available Subscription Plans'}
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5 mb-0">
                  Select the capacity and scanner toolchain tailored to your security requirements.
                </p>
              </div>

              {/* Annual Billing Switch */}
              <button
                type="button"
                onClick={() => setAnnualBilling(!annualBilling)}
                className={`px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer shadow-xs ${
                  annualBilling
                    ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
                }`}
                aria-pressed={annualBilling}
              >
                <CalendarCheck size={15} weight={annualBilling ? 'bold' : 'regular'} />
                <span>Annual Billing</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500 text-white uppercase">
                  Save 20%
                </span>
              </button>
            </div>

            {/* Pricing Grid */}
            <div className={`grid grid-cols-1 ${displayedPlans.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'} gap-6`}>
              {displayedPlans.map((p) => {
                const isCurrent =
                  (planTier === p.tier && p.tier !== 'FREE') ||
                  (planTier === 'FREE' && p.tier === 'FREE');

                const monthlyPrice = annualBilling ? Math.round(p.monthlyPriceInr * 0.8) : p.monthlyPriceInr;

                return (
                  <div
                    key={p.id}
                    className={`rounded-xl p-6 flex flex-col justify-between transition-all duration-200 ${
                      p.highlighted
                        ? 'bg-[var(--bg-card)] border-2 border-[var(--accent-primary)] shadow-md relative ring-2 ring-[var(--accent-primary)]/10'
                        : 'bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {p.highlighted && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--accent-primary)] text-white shadow-xs flex items-center gap-1">
                        <Sparkle size={11} weight="fill" className="text-amber-300" />
                        <span>Recommended</span>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <h3 className="text-lg font-bold text-[var(--text-primary)] m-0">{p.name}</h3>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                          {p.tier}
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-[var(--text-secondary)] m-0 mb-4 min-h-[36px] leading-relaxed">
                        {p.tagline}
                      </p>

                      {/* Price */}
                      <div className="flex items-baseline gap-1.5 mb-5 pb-4 border-b border-[var(--border-subtle)]">
                        <span className="text-3xl font-extrabold text-[var(--text-primary)] tracking-tight">
                          {p.monthlyPriceInr === 0 ? '₹0' : `₹${monthlyPrice.toLocaleString()}`}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">/ month</span>
                        {annualBilling && p.monthlyPriceInr > 0 && (
                          <span className="ml-auto text-xs font-semibold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded">
                            Billed Annually
                          </span>
                        )}
                      </div>

                      {/* Capacity Summary */}
                      <div className="grid grid-cols-2 gap-2 mb-5 p-3 rounded-lg bg-[var(--bg-elevated)]/60 text-xs">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Daily Limit</span>
                          <strong className="text-[var(--text-primary)] text-xs sm:text-sm font-semibold">{p.scansDaily}</strong>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-[var(--text-muted)] block">Targets</span>
                          <strong className="text-[var(--text-primary)] text-xs sm:text-sm font-semibold">{p.targets}</strong>
                        </div>
                      </div>

                      {/* Feature list */}
                      <div className="mb-5">
                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-3">
                          Included Capabilities:
                        </span>
                        <ul className="space-y-2.5 p-0 list-none text-xs sm:text-sm text-[var(--text-secondary)] m-0">
                          {p.features.map((feat, fIdx) => (
                            <li key={fIdx} className="flex items-start gap-2.5">
                              <Check size={15} className="text-emerald-500 shrink-0 mt-0.5" weight="bold" />
                              <span className="leading-snug">{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* CTA Button */}
                    <div className="pt-4 border-t border-[var(--border-subtle)]">
                      {isCurrent ? (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2.5 px-4 rounded-lg text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center gap-1.5 cursor-default"
                        >
                          <CheckCircle size={16} weight="fill" />
                          <span>Current Active Plan</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleUpgradePlan(p)}
                          disabled={upgradingId === p.id}
                          className={`w-full py-2.5 px-4 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all disabled:opacity-50 ${
                            p.highlighted
                              ? 'bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white shadow-xs'
                              : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                          }`}
                        >
                          {upgradingId === p.id ? (
                            <>
                              <SpinnerGap size={15} className="animate-spin" />
                              <span>Connecting...</span>
                            </>
                          ) : (
                            <>
                              <span>{p.tier === 'ENTERPRISE' ? 'Contact Sales' : `Upgrade to ${p.name}`}</span>
                              <ArrowRight size={13} weight="bold" />
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Organization Callout for Personal Scope */}
            {!isOrgWorkspace && (
              <div className="p-4 sm:p-5 rounded-xl bg-[var(--bg-elevated)]/40 border border-[var(--border-default)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="p-2 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] shrink-0">
                    <UsersThree size={22} weight="bold" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                      Looking for Multi-Seat Team Workspaces & Shared Quotas?
                    </h3>
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5 mb-0">
                      Organizations support pooled scan quotas, shared asset scopes, RBAC permission roles, and corporate billing.
                    </p>
                  </div>
                </div>
                <Link
                  href="/dashboard/settings?tab=organizations"
                  className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] text-[var(--text-primary)] no-underline transition-colors shadow-xs"
                >
                  <span>Manage Organizations</span>
                  <ArrowRight size={13} weight="bold" />
                </Link>
              </div>
            )}
          </section>
        )}

        <div className="border-t border-[var(--border-default)]" />

        {/* ── Section 5: Feature Comparison Matrix ──────────────────────────── */}
        <section aria-labelledby="comparison-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Stack size={18} className="text-[var(--accent-primary)]" />
              <h2 id="comparison-heading" className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
                Plan Feature Comparison
              </h2>
            </div>
            <span className="text-xs text-[var(--text-muted)]">
              Click categories to expand or collapse details
            </span>
          </div>

          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Capability & Toolchain</th>
                  {isOrgWorkspace ? (
                    <>
                      <th className="px-5 py-3.5 text-center">Team Starter</th>
                      <th className="px-5 py-3.5 text-center bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] font-bold">
                        Business Pro
                      </th>
                      <th className="px-5 py-3.5 text-center">Enterprise</th>
                    </>
                  ) : (
                    <>
                      <th className="px-5 py-3.5 text-center w-1/4">Community Free</th>
                      <th className="px-5 py-3.5 text-center w-1/3 bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] font-bold">
                        Pro Researcher
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {/* Category 1: Scanner Tools */}
                <tr
                  onClick={() => toggleMatrixSection('tools')}
                  className="bg-[var(--bg-elevated)]/60 font-bold text-xs text-[var(--text-primary)] cursor-pointer hover:bg-[var(--bg-elevated)] transition-colors select-none"
                >
                  <td colSpan={isOrgWorkspace ? 4 : 3} className="px-5 py-3">
                    <div className="flex items-center justify-between">
                      <span className="uppercase tracking-wider">1. Scanner Toolchains & Modules</span>
                      {openMatrixSections.tools ? <CaretDown size={14} /> : <CaretRight size={14} />}
                    </div>
                  </td>
                </tr>
                {openMatrixSections.tools && (
                  <>
                    <tr>
                      <td className="px-5 py-3 font-medium text-[var(--text-primary)]">
                        Core Scanners (Nmap, Nuclei, SSLScan, Nikto, Trivy)
                      </td>
                      <td className="px-5 py-3 text-center text-emerald-500 font-semibold">Included</td>
                      <td className="px-5 py-3 text-center text-emerald-500 font-semibold bg-[var(--accent-subtle)]/30">Included</td>
                      {isOrgWorkspace && (
                        <td className="px-5 py-3 text-center text-emerald-500 font-semibold">Included</td>
                      )}
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-medium text-[var(--text-primary)]">
                        Web Application & CMS Scanners (WPScan, Arjun, Katana)
                      </td>
                      <td className="px-5 py-3 text-center text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1 text-xs">
                          <Lock size={12} /> Locked
                        </span>
                      </td>
                      <td className="px-5 py-3 text-center text-emerald-500 font-semibold bg-[var(--accent-subtle)]/30">Full Access</td>
                      {isOrgWorkspace && (
                        <td className="px-5 py-3 text-center text-emerald-500 font-semibold">Full Access</td>
                      )}
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-medium text-[var(--text-primary)]">
                        Reconnaissance & OSINT (Amass, Sublist3r, Assetfinder)
                      </td>
                      <td className="px-5 py-3 text-center text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1 text-xs">
                          <Lock size={12} /> Locked
                        </span>
                      </td>
                      <td className="px-5 py-3 text-center text-emerald-500 font-semibold bg-[var(--accent-subtle)]/30">Full Access</td>
                      {isOrgWorkspace && (
                        <td className="px-5 py-3 text-center text-emerald-500 font-semibold">Full Access</td>
                      )}
                    </tr>
                  </>
                )}

                {/* Category 2: Execution Quotas */}
                <tr
                  onClick={() => toggleMatrixSection('quotas')}
                  className="bg-[var(--bg-elevated)]/60 font-bold text-xs text-[var(--text-primary)] cursor-pointer hover:bg-[var(--bg-elevated)] transition-colors select-none"
                >
                  <td colSpan={isOrgWorkspace ? 4 : 3} className="px-5 py-3">
                    <div className="flex items-center justify-between">
                      <span className="uppercase tracking-wider">2. Execution Limits & Pipeline Schedules</span>
                      {openMatrixSections.quotas ? <CaretDown size={14} /> : <CaretRight size={14} />}
                    </div>
                  </td>
                </tr>
                {openMatrixSections.quotas && (
                  <>
                    <tr>
                      <td className="px-5 py-3 font-medium text-[var(--text-primary)]">Daily Scan Quota</td>
                      <td className="px-5 py-3 text-center font-mono">
                        {isOrgWorkspace ? '20 scans / day' : '4 scans / day'}
                      </td>
                      <td className="px-5 py-3 text-center font-mono font-bold text-[var(--accent-primary)] bg-[var(--accent-subtle)]/30">
                        {isOrgWorkspace ? '50 scans / day' : '20 scans / day'}
                      </td>
                      {isOrgWorkspace && (
                        <td className="px-5 py-3 text-center font-mono font-bold text-emerald-500">Unlimited</td>
                      )}
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-medium text-[var(--text-primary)]">Monthly Scan Quota</td>
                      <td className="px-5 py-3 text-center font-mono">
                        {isOrgWorkspace ? '50 scans / mo' : '20 scans / mo'}
                      </td>
                      <td className="px-5 py-3 text-center font-mono font-bold text-[var(--accent-primary)] bg-[var(--accent-subtle)]/30">
                        {isOrgWorkspace ? '1,000 scans / mo' : '500 scans / mo'}
                      </td>
                      {isOrgWorkspace && (
                        <td className="px-5 py-3 text-center font-mono font-bold text-emerald-500">Unlimited</td>
                      )}
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-medium text-[var(--text-primary)]">Active Target Slots</td>
                      <td className="px-5 py-3 text-center font-mono">
                        {isOrgWorkspace ? '5 targets' : '2 targets'}
                      </td>
                      <td className="px-5 py-3 text-center font-mono font-bold text-[var(--accent-primary)] bg-[var(--accent-subtle)]/30">
                        {isOrgWorkspace ? '50 targets' : '25 targets'}
                      </td>
                      {isOrgWorkspace && (
                        <td className="px-5 py-3 text-center font-mono font-bold text-emerald-500">Unlimited</td>
                      )}
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-medium text-[var(--text-primary)]">Automated Scheduled Pipelines (Cron)</td>
                      <td className="px-5 py-3 text-center text-[var(--text-muted)]">—</td>
                      <td className="px-5 py-3 text-center text-emerald-500 font-semibold bg-[var(--accent-subtle)]/30">Included</td>
                      {isOrgWorkspace && (
                        <td className="px-5 py-3 text-center text-emerald-500 font-semibold">Included</td>
                      )}
                    </tr>
                  </>
                )}

                {/* Category 3: Reporting & AI */}
                <tr
                  onClick={() => toggleMatrixSection('reporting')}
                  className="bg-[var(--bg-elevated)]/60 font-bold text-xs text-[var(--text-primary)] cursor-pointer hover:bg-[var(--bg-elevated)] transition-colors select-none"
                >
                  <td colSpan={isOrgWorkspace ? 4 : 3} className="px-5 py-3">
                    <div className="flex items-center justify-between">
                      <span className="uppercase tracking-wider">3. Reporting & AI Remediation</span>
                      {openMatrixSections.reporting ? <CaretDown size={14} /> : <CaretRight size={14} />}
                    </div>
                  </td>
                </tr>
                {openMatrixSections.reporting && (
                  <>
                    <tr>
                      <td className="px-5 py-3 font-medium text-[var(--text-primary)]">Live Interactive HTML Reports</td>
                      <td className="px-5 py-3 text-center text-emerald-500 font-semibold">Included</td>
                      <td className="px-5 py-3 text-center text-emerald-500 font-semibold bg-[var(--accent-subtle)]/30">Included</td>
                      {isOrgWorkspace && (
                        <td className="px-5 py-3 text-center text-emerald-500 font-semibold">Included</td>
                      )}
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-medium text-[var(--text-primary)]">Executive PDF & CSV Compliance Export</td>
                      <td className="px-5 py-3 text-center text-[var(--text-muted)]">—</td>
                      <td className="px-5 py-3 text-center text-emerald-500 font-semibold bg-[var(--accent-subtle)]/30">Full Export</td>
                      {isOrgWorkspace && (
                        <td className="px-5 py-3 text-center text-emerald-500 font-semibold">Custom Branded</td>
                      )}
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-medium text-[var(--text-primary)]">AI Vulnerability Remediation Guides</td>
                      <td className="px-5 py-3 text-center text-[var(--text-muted)]">—</td>
                      <td className="px-5 py-3 text-center text-emerald-500 font-semibold bg-[var(--accent-subtle)]/30">Included</td>
                      {isOrgWorkspace && (
                        <td className="px-5 py-3 text-center text-emerald-500 font-semibold">Dedicated LLM</td>
                      )}
                    </tr>
                    <tr>
                      <td className="px-5 py-3 font-medium text-[var(--text-primary)]">Worker Execution Queue</td>
                      <td className="px-5 py-3 text-center text-[var(--text-muted)]">Standard</td>
                      <td className="px-5 py-3 text-center text-emerald-500 font-semibold bg-[var(--accent-subtle)]/30">Priority Worker</td>
                      {isOrgWorkspace && (
                        <td className="px-5 py-3 text-center text-emerald-500 font-semibold">Dedicated Cluster</td>
                      )}
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="border-t border-[var(--border-default)]" />

        {/* ── Section 6: Billing & Invoicing (Compact Row Grid) ─────────────── */}
        <section aria-labelledby="billing-specs-heading" className="space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-[var(--accent-primary)]" />
            <h2 id="billing-specs-heading" className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
              Billing & Invoicing
            </h2>
          </div>

          <div className="rounded-xl bg-[var(--bg-elevated)]/40 border border-[var(--border-default)] p-5 shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-xs sm:text-sm">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-[var(--text-muted)] block">Payment Method</span>
                <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                  <CreditCard size={15} className="text-emerald-500 shrink-0" />
                  <span>Razorpay (256-Bit TLS)</span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-semibold text-[var(--text-muted)] block">Tax Compliance</span>
                <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                  <Receipt size={15} className="text-[var(--accent-primary)] shrink-0" />
                  <span>18% GST Compliant</span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-semibold text-[var(--text-muted)] block">Billing Workspace</span>
                <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5 truncate">
                  <Globe size={15} className="text-[var(--accent-primary)] shrink-0" />
                  <span className="truncate">{isOrgWorkspace ? (policy?.organization_name || policy?.organization_id) : 'Personal Workspace'}</span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-semibold text-[var(--text-muted)] block">Receipt Contact</span>
                <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5 truncate">
                  <EnvelopeSimple size={15} className="text-[var(--accent-primary)] shrink-0" />
                  <span className="truncate">{user?.email || 'Account Contact'}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="border-t border-[var(--border-default)]" />

        {/* ── Section 7: Payment History & Invoices ──────────────────────────── */}
        <section id="invoices-section" aria-labelledby="invoices-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Receipt size={18} className="text-[var(--accent-primary)]" />
              <h2 id="invoices-heading" className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
                Payment History & Invoices
              </h2>
            </div>

            <button
              type="button"
              onClick={fetchInvoices}
              disabled={loadingInvoices}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-medium transition-colors hover:bg-[var(--bg-elevated)] cursor-pointer shadow-xs"
            >
              <ArrowClockwise size={13} className={loadingInvoices ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>

          {invoices.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-[var(--bg-elevated)]/30 border border-[var(--border-default)]">
              <CreditCard size={36} className="mx-auto text-[var(--text-muted)] mb-2.5 opacity-50" />
              <h3 className="text-sm font-semibold text-[var(--text-primary)] m-0">No Invoices Found</h3>
              <p className="text-xs text-[var(--text-muted)] mt-1 mb-0 max-w-sm mx-auto">
                When you purchase or renew a subscription, official GST receipts and PDF downloads will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Payment Ref</th>
                    <th className="px-5 py-3.5">Plan Tier</th>
                    <th className="px-5 py-3.5">Amount</th>
                    <th className="px-5 py-3.5">Method</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Tax Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-[var(--bg-elevated)]/50 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-[var(--text-secondary)]">
                        {inv.created_at ? new Date(inv.created_at).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-5 py-3.5 font-mono font-semibold text-[var(--text-primary)]">
                        {inv.payment_id}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-[var(--text-primary)]">
                        {inv.plan_id || 'Subscription'}
                      </td>
                      <td className="px-5 py-3.5 font-bold font-mono text-[var(--text-primary)]">
                        ₹{inv.amount} {inv.currency}
                      </td>
                      <td className="px-5 py-3.5 uppercase text-xs font-mono text-[var(--text-muted)]">
                        {inv.method || 'Card/UPI'}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/30">
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(inv.payment_id)}
                          disabled={downloadingInvoiceId === inv.payment_id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xs font-medium transition-colors cursor-pointer shadow-xs disabled:opacity-50"
                          title="Download official PDF Tax Receipt"
                        >
                          {downloadingInvoiceId === inv.payment_id ? (
                            <SpinnerGap size={13} className="animate-spin text-[var(--accent-primary)]" />
                          ) : (
                            <DownloadSimple size={13} className="text-[var(--accent-primary)]" />
                          )}
                          <span>PDF</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="border-t border-[var(--border-default)]" />

        {/* ── Section 8: Frequently Asked Questions ─────────────────────────── */}
        <section aria-labelledby="faq-heading" className="space-y-4">
          <div className="flex items-center gap-2">
            <Question size={18} className="text-[var(--accent-primary)]" />
            <h2 id="faq-heading" className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-2.5">
            {currentFaqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/30 overflow-hidden shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-5 py-3.5 text-left text-sm font-semibold text-[var(--text-primary)] flex items-center justify-between gap-4 cursor-pointer hover:bg-[var(--bg-elevated)]/60 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <CaretDown
                      size={14}
                      className={`text-[var(--text-muted)] transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[var(--accent-primary)]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border-subtle)] pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* ── Dialog 1: Downgrade Confirmation Modal ────────────────────────────── */}
      {mounted && cancelModalOpen && createPortal(
        <div
          className="fixed inset-0 z-[var(--z-gate,950)] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fadeUp"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCancelModalOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="downgrade-modal-title"
        >
          <div className="w-full max-w-[560px] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden text-left relative z-10">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-elevated)]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center shrink-0">
                  <WarningCircle size={18} weight="bold" />
                </div>
                <div>
                  <h3 id="downgrade-modal-title" className="text-sm font-bold text-[var(--text-primary)] m-0 leading-tight">
                    Confirm Downgrade to Community Free
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5">
                    Currently active on {planName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="w-7 h-7 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors flex items-center justify-center cursor-pointer"
                aria-label="Close dialog"
              >
                <X size={15} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed m-0">
                Downgrading will reduce your workspace execution limits and restrict advanced scanner tools immediately.
              </p>

              {/* Comparison table */}
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3.5 space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                  <span className="text-xs font-bold tracking-wider uppercase text-[var(--text-muted)]">
                    CAPABILITY COMPARISON
                  </span>
                  <div className="flex items-center text-xs font-bold tracking-wider uppercase">
                    <span className="text-[var(--text-primary)] text-right w-24">
                      {planName.toUpperCase()}
                    </span>
                    <span className="text-[var(--text-muted)] text-right w-20">
                      FREE
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-[var(--border-subtle)] text-xs sm:text-sm">
                  <div className="py-2 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[var(--text-primary)]">
                      <Lightning size={14} className="text-[var(--accent-primary)]" />
                      <span>Daily scans</span>
                    </div>
                    <div className="flex items-center font-mono text-xs">
                      <span className="text-[var(--text-primary)] font-medium text-right w-24">{dailyLimit ? `${dailyLimit}/day` : '20/day'}</span>
                      <span className="text-[var(--text-muted)] text-right w-20">{isOrgWorkspace ? '20/day' : '4/day'}</span>
                    </div>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[var(--text-primary)]">
                      <Crosshair size={14} className="text-[var(--accent-primary)]" />
                      <span>Active targets</span>
                    </div>
                    <div className="flex items-center font-mono text-xs">
                      <span className="text-[var(--text-primary)] font-medium text-right w-24">{targetLimit ?? 25}</span>
                      <span className="text-[var(--text-muted)] text-right w-20">{isOrgWorkspace ? '5' : '2'}</span>
                    </div>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[var(--text-primary)]">
                      <Stack size={14} className="text-[var(--accent-primary)]" />
                      <span>Advanced scanners</span>
                    </div>
                    <div className="flex items-center text-xs">
                      <span className="text-[var(--text-primary)] font-medium text-right w-24">Included</span>
                      <span className="text-rose-500 font-medium text-right w-20">Locked</span>
                    </div>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[var(--text-primary)]">
                      <Sparkle size={14} className="text-[var(--accent-primary)]" />
                      <span>AI Remediation</span>
                    </div>
                    <div className="flex items-center text-xs">
                      <span className="text-[var(--text-primary)] font-medium text-right w-24">Included</span>
                      <span className="text-rose-500 font-medium text-right w-20">Locked</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs sm:text-sm">
                <CheckCircle size={16} weight="bold" className="shrink-0 mt-0.5 text-emerald-500" />
                <div>
                  <strong className="text-[var(--text-primary)] block text-xs">Your data and past reports are safe</strong>
                  <span className="text-[var(--text-secondary)] text-xs leading-tight block mt-0.5">
                    Existing reports, scan histories, and inventory definitions will remain preserved.
                  </span>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleCancelSubscription}
                disabled={cancelling}
                className="py-2 px-3.5 rounded-lg text-xs font-semibold text-rose-500 hover:text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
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
                className="py-2 px-4 rounded-lg text-xs font-semibold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>Keep Current Plan</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Dialog 2: Pre-Checkout Order Review Modal ───────────────────────── */}
      {mounted && reviewOrderPlan && createPortal(
        <div
          className="fixed inset-0 z-[var(--z-gate,950)] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fadeUp"
          onClick={(e) => {
            if (e.target === e.currentTarget && !upgradingId) setReviewOrderPlan(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-review-modal-title"
        >
          <div className="w-full max-w-xl rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden text-left relative z-10">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-elevated)]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                  <Crown size={18} weight="fill" />
                </div>
                <div>
                  <h3 id="order-review-modal-title" className="text-sm font-bold text-[var(--text-primary)] m-0 leading-tight">
                    Review Order & Checkout
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5">
                    {isOrgWorkspace ? (policy?.organization_name || 'Organization Workspace') : 'Personal Workspace'} · {annualBilling ? 'Annual (20% Off)' : 'Monthly'}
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
                <X size={15} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                      Selected Plan
                    </span>
                    <h4 className="text-base font-bold text-[var(--text-primary)] m-0 mt-0.5">
                      {reviewOrderPlan.name}
                    </h4>
                    <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5">
                      {reviewOrderPlan.tagline}
                    </p>
                  </div>

                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-2 text-xs">
                    <div className="flex items-center gap-2">
                      <Lightning size={14} className="text-[var(--accent-primary)] shrink-0" weight="bold" />
                      <span><strong>{reviewOrderPlan.scansDaily}</strong> Daily Scans</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Crosshair size={14} className="text-[var(--accent-primary)] shrink-0" weight="bold" />
                      <span><strong>{reviewOrderPlan.targets}</strong> Targets</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Sparkle size={14} className="text-[var(--accent-primary)] shrink-0" weight="bold" />
                      <span>AI Remediation & PDF Exports</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3.5 flex flex-col justify-between space-y-3">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-2">
                      Itemized Breakdown
                    </span>

                    {(() => {
                      const inrTotal = annualBilling
                        ? Math.round(reviewOrderPlan.monthlyPriceInr * 12 * 0.8)
                        : (reviewOrderPlan.monthlyPriceInr || 2499);
                      const subtotal = Math.round((inrTotal / 1.18) * 100) / 100;
                      const gst = Math.round((inrTotal - subtotal) * 100) / 100;

                      return (
                        <div className="space-y-1.5 text-xs">
                          <div className="flex justify-between text-[var(--text-secondary)]">
                            <span>Subtotal</span>
                            <span className="font-mono text-[var(--text-primary)]">INR {subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div className="flex justify-between text-[var(--text-secondary)]">
                            <span>18% GST (CGST+SGST)</span>
                            <span className="font-mono text-[var(--text-primary)]">INR {gst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div className="pt-2 border-t border-[var(--border-subtle)] flex justify-between items-baseline font-bold">
                            <span className="text-[var(--text-primary)]">Total Due</span>
                            <span className="text-base text-[var(--accent-primary)] font-mono">
                              ₹{inrTotal.toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="text-xs text-[var(--text-muted)] space-y-1 pt-2 border-t border-[var(--border-subtle)]">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck size={13} className="text-emerald-500 shrink-0" weight="bold" />
                      <span>256-Bit Bank-Grade TLS Encryption</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Receipt size={13} className="text-emerald-500 shrink-0" weight="bold" />
                      <span>Official GST Tax Invoice via Email</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setReviewOrderPlan(null)}
                disabled={Boolean(upgradingId)}
                className="py-2 px-3.5 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => executeRazorpayCheckout(reviewOrderPlan)}
                disabled={Boolean(upgradingId)}
                className="py-2 px-5 rounded-lg text-xs font-bold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-75"
              >
                {upgradingId === reviewOrderPlan.id ? (
                  <>
                    <SpinnerGap size={14} className="animate-spin" />
                    <span>Connecting Gateway...</span>
                  </>
                ) : (
                  <>
                    <Lock size={13} weight="bold" />
                    <span>Proceed to Secure Payment</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Dialog 3: Upgrade Celebration Modal ─────────────────────────────── */}
      {mounted && successModalData && createPortal(
        <div className="fixed inset-0 z-[var(--z-gate,950)] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fadeUp">
          <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border-2 border-[var(--accent-primary)] shadow-2xl p-6 text-center relative space-y-5">
            <div className="w-14 h-14 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 flex items-center justify-center mx-auto shadow-xs">
              <Sparkle size={28} weight="fill" className="text-amber-400" />
            </div>

            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 mb-2">
                Payment Verified & Activated
              </span>
              <h3 className="text-xl font-bold text-[var(--text-primary)] m-0">
                Welcome to {successModalData.planName}
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1 mb-0">
                Your workspace execution limits and toolchain entitlements are immediately unlocked.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-left space-y-2 text-xs">
              <div className="flex items-center justify-between font-semibold">
                <span className="text-[var(--text-muted)]">Daily Scan Capacity:</span>
                <span className="text-[var(--accent-primary)] font-mono">{successModalData.scansDaily}</span>
              </div>
              <div className="flex items-center justify-between font-semibold">
                <span className="text-[var(--text-muted)]">Active Targets:</span>
                <span className="text-emerald-500 font-mono">{successModalData.targets}</span>
              </div>
            </div>

            <div className="space-y-2">
              <Link
                href="/dashboard/scans/new"
                className="w-full py-2.5 px-4 rounded-lg text-xs font-bold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] transition-all flex items-center justify-center gap-2 shadow-xs no-underline"
              >
                <span>Launch New Scan</span>
                <ArrowRight size={14} weight="bold" />
              </Link>
              <button
                type="button"
                onClick={() => setSuccessModalData(null)}
                className="w-full py-2 px-4 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
