'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import {
  Check,
  X,
  Sparkles,
  Shield,
  Zap,
  Users,
  Building,
  ArrowRight,
  ChevronDown,
  Clock,
  Layers,
  FileText,
  Loader2,
} from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { useToast } from '@/contexts/toast-context';
import { useCurrency } from '@/contexts/currency-context';
import { CurrencySelector } from '@/components/ui/CurrencySelector';
import { initiateRazorpayCheckout } from '@/lib/razorpay';
import { FadeUp } from '../components/motion';
import { ptkClient } from '@/lib/api/client';
import { extractApiError } from '@/lib/utils/api-error';




interface PlanFeature {
  feature_code: string;
  is_enabled: boolean;
}

interface PlanItem {
  id: string;
  name: string;
  tier: string;
  audience?: string;
  tagline?: string;
  description?: string;
  price_label: string;
  price_monthly: number;
  is_default: boolean;
  seat_limit?: number | null;
  max_targets?: number | null;
  max_scans_per_month?: number | null;
  max_scans_per_day?: number | null;
  features: string[];
  entitlements: PlanFeature[];
  highlighted?: boolean;
}

export default function PricingPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const { data: policy, refetch: refetchPolicy } = useOrganizationPolicy(undefined, {
    enabled: Boolean(isAuthenticated),
  });
  const { success: toastSuccess, error: toastError } = useToast();
  const { currency, formatAmount } = useCurrency();

  const [audience, setAudience] = useState<'individual' | 'business'>('individual');
  const [annualBilling, setAnnualBilling] = useState(false);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [upgradingId, setUpgradingId] = useState<string | null>(null);
  const [faqOpen, setFaqOpen] = useState<Record<number, boolean>>({ 0: true });

  useEffect(() => {
    ptkClient.get('/api/v2/plans')
      .then((res) => {
        const items = res.data?.data?.items ?? res.data?.items ?? [];
        setPlans(items);
      })
      .catch(() => {
        // Fallback standard plans
        setPlans([
          {
            id: 'plan_individual_free',
            name: 'Free Plan',
            tier: 'FREE',
            audience: 'individual',
            tagline: 'Essential security auditing for individual researchers and engineers',
            description: 'Core security scanning with 3 daily scans and HTML reports',
            price_label: '₹0 / mo',
            price_monthly: 0,
            is_default: true,
            seat_limit: 1,
            max_targets: 2,
            max_scans_per_month: 20,
            max_scans_per_day: 3,
            features: [
              '3 scans per day (resets daily at 00:00 UTC)',
              '20 scans per month',
              '2 active targets',
              '1 individual seat',
              'Core scanner tools (Port Scanner, Vulnerability Scanner, SSL/TLS, Web Scanner)',
              'Live HTML report viewer & CSV exports',
              'Community forum support',
            ],
            entitlements: [],
          },
          {
            id: 'plan_pro_researcher',
            name: 'Pentoolkit Pro',
            tier: 'PRO',
            audience: 'individual',
            tagline: 'Built for bug bounty hunters, pentesters, and active security engineers',
            price_label: '₹4,999 / mo',
            price_monthly: 4999,
            is_default: false,
            seat_limit: 1,
            max_targets: 25,
            max_scans_per_month: 500,
            max_scans_per_day: 20,
            features: [
              '20 scans per day',
              '500 scans per month',
              '25 active targets',
              'All 20+ scanner engines (Port, Vuln, Subdomain, Web, Tech, OSINT)',
              'AI vulnerability analysis & remediation insights',
              'Automated recurring scan schedules',
              'Executive PDF & CSV report exports',
              'Priority execution worker queue',
            ],
            entitlements: [],
            highlighted: true,
          },
          {
            id: 'plan_business_starter',
            name: 'Free Basic Plan',
            tier: 'FREE',
            audience: 'business',
            tagline: 'Free basic plan for organizations with verified business email',
            description: 'Multi-seat team workspace with essential scanning capabilities',
            price_label: '₹0 / mo',
            price_monthly: 0,
            is_default: true,
            seat_limit: 3,
            max_targets: 5,
            max_scans_per_month: 50,
            max_scans_per_day: 5,
            features: [
              'Free basic plan with business email',
              '5 scans per day (resets at 00:00 UTC)',
              '50 scans per month',
              '5 active targets',
              'Up to 3 team members',
              'Shared organization workspace',
              'Core scanner tools & CSV exports',
              'Standard email support',
            ],
            entitlements: [],
          },
          {
            id: 'plan_business_smb',
            name: 'Pentoolkit SMB',
            tier: 'PRO',
            audience: 'business',
            tagline: 'Built for MSMEs and growing security teams (5 team seats)',
            description: 'High-capacity scanning, bulk discovery & scheduling',
            price_label: '₹9,999 / mo',
            price_monthly: 9999,
            is_default: false,
            seat_limit: 5,
            max_targets: 50,
            max_scans_per_month: 1000,
            max_scans_per_day: 50,
            features: [
              '5 team seats included',
              '50 scans per day',
              '1,000 scans per month',
              '50 active targets',
              'Bulk multi-target asset discovery',
              'Automated recurring schedule pipelines',
              'Executive PDF & CSV compliance reports',
              'AI remediation & threat mitigation',
            ],
            entitlements: [],
            highlighted: true,
          },
          {
            id: 'plan_enterprise',
            name: 'Pentoolkit Enterprise',
            tier: 'ENTERPRISE',
            audience: 'business',
            tagline: 'For enterprises demanding dedicated scanner fleets, custom runner integrations, and full feature access',
            description: 'Dedicated infrastructure with tailored SLAs and all platform capabilities',
            price_label: '₹24,999 / mo',
            price_monthly: 24999,
            is_default: false,
            seat_limit: null,
            max_targets: null,
            max_scans_per_month: null,
            max_scans_per_day: null,
            features: [
              'Unlimited daily & monthly scans',
              'Unlimited targets & team members',
              'All security features & API access enabled',
              'Dedicated private scanner runner instances',
              'White-label PDF executive reports',
              'SAML 2.0 / Okta SSO & SCIM directory sync',
              'Custom tool integrations & webhooks',
              '24/7 dedicated security architect SLA',
            ],
            entitlements: [],
          },
        ]);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSelectPlan = async (plan: PlanItem) => {
    if (!isAuthenticated) {
      router.push(plan.price_monthly === 0 ? '/register' : `/register?plan=${plan.id}`);
      return;
    }

    if (plan.price_monthly === 0) {
      setUpgradingId(plan.id);
      try {
        await ptkClient.post('/api/v2/plans/select', {
          plan_id: plan.id,
          organization_id: policy?.scope === 'organization' ? policy?.organization_id : undefined,
        });
        toastSuccess(`Plan successfully switched to ${plan.name}!`);
        await refetchPolicy();
        setTimeout(() => {
          router.push('/dashboard');
        }, 800);
      } catch (err: unknown) {
        toastError('Plan Switch Failed', extractApiError(err, 'Plan switch failed'));
      } finally {
        setUpgradingId(null);
      }
      return;
    }

    setUpgradingId(plan.id);
    await initiateRazorpayCheckout({
      planId: plan.id,
      planName: plan.name,
      organizationId: policy?.scope === 'organization' ? policy?.organization_id : undefined,
      currency: currency,
      annualBilling: annualBilling,
      onSuccess: async () => {
        toastSuccess(`Plan successfully upgraded to ${plan.name}! Your workspace quotas and features are now active.`);
        await refetchPolicy();
        setUpgradingId(null);
        setTimeout(() => {
          router.push('/dashboard');
        }, 1200);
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

  const toggleFaq = (idx: number) => {
    setFaqOpen((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const filteredPlans = plans.filter((p) => {
    if (audience === 'individual') {
      return (
        p.audience === 'individual' ||
        (p.seat_limit === 1 && !p.id.includes('business') && !p.id.includes('starter') && !p.id.includes('smb') && !p.id.includes('enterprise'))
      );
    } else {
      return (
        p.audience === 'business' ||
        p.audience === 'all' ||
        (p.seat_limit && p.seat_limit > 1) ||
        p.tier === 'ENTERPRISE' ||
        p.id.includes('business') ||
        p.id.includes('starter') ||
        p.id.includes('smb') ||
        p.id.includes('enterprise')
      );
    }
  });

  const faqs = [
    {
      q: 'How do daily scan quotas work?',
      a: 'Daily scan limits (3 scans/day on Free Plan or 20 scans/day on Pentoolkit Pro) reset automatically every 24 hours at 00:00 UTC. This ensures fair access to cloud scanner resources.',
    },
    {
      q: 'What is the difference between Individual and Business plans?',
      a: 'Individual plans (Free Plan & Pentoolkit Pro) are tailored for solo security researchers, bug hunters, and pentesters with 1 seat. Business plans (Free Basic, Pentoolkit SMB, Enterprise) provide team collaboration, 5+ seats, and multi-target workflows.',
    },
    {
      q: 'Is there a free basic tier for teams and businesses?',
      a: 'Yes! Free Basic Plan allows organizations with a verified business email to collaborate in a shared workspace with core scanning tools and 5 daily scans at zero cost.',
    },
    {
      q: 'What does the Pentoolkit SMB plan include?',
      a: 'Pentoolkit SMB is designed for MSME organizations at ₹9,999 / year, including 5 team member seats, 50 daily scans, 1,000 monthly scans, 50 active targets, AI remediation, and executive PDF compliance exports.',
    },
    {
      q: 'Can I upgrade, downgrade, or cancel at any time?',
      a: 'Yes. Upgrades take effect immediately with pro-rated billing. Downgrades take effect at the end of your active billing cycle.',
    },
    {
      q: 'Do Platform Administrators have scan or export limits?',
      a: 'No. Platform Administrators possess unconstrained access across all scanner tools, reporting formats (PDF, CSV, HTML), and scan quotas across the entire platform.',
    },
  ];

  return (
    <div className="mk-root min-h-screen" style={{ background: 'var(--mk-bg)' }}>
      <Nav />

      {/* ── Hero Header ── */}
      <section
        style={{
          paddingTop: 140,
          paddingBottom: 70,
          position: 'relative',
          zIndex: 20,
          overflow: 'visible',
          background: 'linear-gradient(160deg, #EEF2FF 0%, #F8FAFF 35%, #F5F3FF 65%, #EFF6FF 100%)',
          borderBottom: '1px solid var(--mk-border)',
        }}
      >
        {/* Glow ambient background elements (contained in overflow-hidden layer) */}
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
          <div
            style={{
              position: 'absolute',
              top: '-20%',
              right: '-10%',
              width: 700,
              height: 700,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, rgba(99,102,241,0) 70%)',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: '-10%',
              left: '-10%',
              width: 600,
              height: 600,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(16,185,129,0.08) 0%, rgba(16,185,129,0) 70%)',
              pointerEvents: 'none',
            }}
          />
        </div>

        <div className="mk-container" style={{ position: 'relative', zIndex: 10, textAlign: 'center' }}>
          <FadeUp>
            <div className="mk-label" style={{ marginBottom: 16 }}>
              <Sparkles size={13} style={{ color: 'var(--mk-accent)' }} />
              <span>Transparent & Predictable Pricing</span>
            </div>

            <h1
              style={{
                fontFamily: 'var(--mk-font-sans)',
                fontWeight: 800,
                fontSize: 'clamp(32px, 5vw, 54px)',
                letterSpacing: '-0.025em',
                lineHeight: 1.15,
                color: 'var(--mk-text)',
                marginBottom: 16,
              }}
            >
              Security scanning for{' '}
              <span
                style={{
                  background: 'linear-gradient(135deg, var(--mk-accent) 0%, #8B5CF6 50%, #0EA5E9 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                every stage
              </span>
            </h1>

            <p
              style={{
                fontFamily: 'var(--mk-font-sans)',
                fontSize: 16,
                color: 'var(--mk-text-muted)',
                lineHeight: 1.65,
                maxWidth: 620,
                margin: '0 auto 36px',
              }}
            >
              From solo security researchers and developers to fast-growing engineering teams and enterprise perimeters.
            </p>

            {/* Audience Segment Switcher */}
            <div style={{ display: 'inline-flex', padding: 4, borderRadius: 'var(--mk-radius-lg)', background: 'var(--mk-bg-card)', border: '1px solid var(--mk-border)', boxShadow: 'var(--mk-shadow-sm)', marginBottom: 24 }}>
              <button
                type="button"
                onClick={() => setAudience('individual')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 18px',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  fontFamily: 'var(--mk-font-sans)',
                  cursor: 'pointer',
                  border: 'none',
                  transition: 'all 0.2s',
                  background: audience === 'individual' ? 'var(--mk-accent)' : 'transparent',
                  color: audience === 'individual' ? '#fff' : 'var(--mk-text-muted)',
                  boxShadow: audience === 'individual' ? '0 2px 8px rgba(99, 102, 241, 0.3)' : 'none',
                }}
              >
                <Shield size={15} /> Individual & Researchers
              </button>
              <button
                type="button"
                onClick={() => setAudience('business')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 18px',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  fontFamily: 'var(--mk-font-sans)',
                  cursor: 'pointer',
                  border: 'none',
                  transition: 'all 0.2s',
                  background: audience === 'business' ? 'var(--mk-accent)' : 'transparent',
                  color: audience === 'business' ? '#fff' : 'var(--mk-text-muted)',
                  boxShadow: audience === 'business' ? '0 2px 8px rgba(99, 102, 241, 0.3)' : 'none',
                }}
              >
                <Building size={15} /> Teams & Business
              </button>
            </div>

            {/* Billing Interval & Currency Controls Group */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 16, fontSize: 13, fontFamily: 'var(--mk-font-sans)' }}>
              {/* Billing Interval Toggle */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ color: !annualBilling ? 'var(--mk-text)' : 'var(--mk-text-muted)', fontWeight: !annualBilling ? 600 : 400 }}>
                  Monthly
                </span>
                <button
                  type="button"
                  onClick={() => setAnnualBilling((v) => !v)}
                  style={{
                    width: 44,
                    height: 24,
                    borderRadius: 12,
                    background: annualBilling ? 'var(--mk-accent)' : 'var(--mk-border-strong)',
                    border: 'none',
                    cursor: 'pointer',
                    position: 'relative',
                    transition: 'background 0.2s',
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      top: 2,
                      left: annualBilling ? 22 : 2,
                      width: 20,
                      height: 20,
                      borderRadius: 10,
                      background: '#fff',
                      transition: 'left 0.2s',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                    }}
                  />
                </button>
                <span style={{ color: annualBilling ? 'var(--mk-text)' : 'var(--mk-text-muted)', fontWeight: annualBilling ? 600 : 400, display: 'flex', alignItems: 'center', gap: 6 }}>
                  Annual{' '}
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: 'var(--mk-success)',
                      background: 'var(--mk-success-dim)',
                      padding: '2px 8px',
                      borderRadius: 10,
                      border: '1px solid rgba(16, 185, 129, 0.2)',
                    }}
                  >
                    Save 20%
                  </span>
                </span>
              </div>

              {/* Divider */}
              <div style={{ width: 1, height: 20, background: 'var(--mk-border-dim)' }} />

              {/* Currency Selector */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CurrencySelector variant="dropdown" align="right" />
              </div>
            </div>
          </FadeUp>
        </div>
      </section>

      {/* ── Pricing Cards Grid ── */}
      <section className="mk-section" style={{ paddingTop: 60, paddingBottom: 80, position: 'relative', zIndex: 10 }}>
        <div className="mk-container">
          {/* Authenticated user active plan summary banner */}
          {isAuthenticated && (
            <FadeUp style={{ marginBottom: 36 }}>
              <div
                style={{
                  padding: '16px 24px',
                  borderRadius: 14,
                  background: 'rgba(99, 102, 241, 0.08)',
                  border: '1px solid rgba(99, 102, 241, 0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ padding: 8, borderRadius: 10, background: 'var(--mk-accent)', color: '#fff' }}>
                    <Shield size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--mk-text)' }}>
                      Logged in as {user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email : ''}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--mk-text-muted)' }}>
                      Active Plan: <strong style={{ color: 'var(--mk-accent-text)' }}>{policy?.plan?.name || `${policy?.plan?.tier || 'Free'} Plan`}</strong> ({policy?.scope === 'organization' ? 'Organization Workspace' : 'Personal Workspace'})
                    </div>
                  </div>
                </div>
                <Link
                  href="/dashboard/billing"
                  style={{
                    padding: '8px 16px',
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 600,
                    background: 'var(--mk-bg-card)',
                    border: '1px solid var(--mk-border-strong)',
                    color: 'var(--mk-text)',
                    textDecoration: 'none',
                  }}
                >
                  Manage in Dashboard Settings
                </Link>
              </div>
            </FadeUp>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: 24,
              alignItems: 'stretch',
            }}
          >
            {filteredPlans.map((plan, idx) => {
              const price = plan.price_monthly;
              const finalPrice = annualBilling && price > 0 ? Math.round(price * 0.8) : price;
              const isCurrentPlan = isAuthenticated && (
                policy?.plan?.id === plan.id ||
                (policy?.plan?.tier && policy.plan.tier.toUpperCase() === plan.tier.toUpperCase() && ((policy?.scope === 'organization' && plan.audience === 'business') || (policy?.scope !== 'organization' && plan.audience === 'individual')))
              );
              const isHighlighted = (plan.highlighted || plan.tier === 'PRO') && !isCurrentPlan;

              return (
                <FadeUp
                  key={plan.id}
                  delay={idx * 80}
                  style={{
                    position: 'relative',
                    background: 'var(--mk-bg-card)',
                    borderRadius: 16,
                    border: isCurrentPlan
                      ? '2px solid var(--mk-success)'
                      : isHighlighted
                      ? '2px solid var(--mk-accent)'
                      : '1px solid var(--mk-border)',
                    boxShadow: isCurrentPlan
                      ? '0 12px 36px rgba(16, 185, 129, 0.14)'
                      : isHighlighted
                      ? '0 12px 36px rgba(99, 102, 241, 0.14)'
                      : 'var(--mk-shadow-md)',
                    padding: 32,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {isCurrentPlan ? (
                    <div
                      style={{
                        position: 'absolute',
                        top: -13,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                        color: '#fff',
                        fontSize: 11,
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        padding: '4px 14px',
                        borderRadius: 12,
                        boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)',
                      }}
                    >
                      Active Plan
                    </div>
                  ) : isHighlighted ? (
                    <div
                      style={{
                        position: 'absolute',
                        top: -13,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: 'linear-gradient(135deg, var(--mk-accent) 0%, #4F46E5 100%)',
                        color: '#fff',
                        fontSize: 11,
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        padding: '4px 14px',
                        borderRadius: 12,
                        boxShadow: '0 2px 8px rgba(99, 102, 241, 0.3)',
                      }}
                    >
                      Most Popular
                    </div>
                  ) : null}

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                      <h3 style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 20, fontWeight: 700, color: 'var(--mk-text)', margin: 0 }}>
                        {plan.name}
                      </h3>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.06em',
                          padding: '3px 8px',
                          borderRadius: 6,
                          background: isCurrentPlan
                            ? 'rgba(16, 185, 129, 0.12)'
                            : isHighlighted
                            ? 'var(--mk-accent-dim)'
                            : 'var(--mk-bg-elevated)',
                          color: isCurrentPlan
                            ? 'var(--mk-success)'
                            : isHighlighted
                            ? 'var(--mk-accent-text)'
                            : 'var(--mk-text-muted)',
                          border: '1px solid var(--mk-border)',
                        }}
                      >
                        {plan.tier}
                      </span>
                    </div>

                    <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, color: 'var(--mk-text-muted)', lineHeight: 1.5, minHeight: 38, margin: '0 0 20px 0' }}>
                      {plan.tagline || plan.description}
                    </p>

                    {/* Price display */}
                    <div style={{ paddingBottom: 20, marginBottom: 20, borderBottom: '1px solid var(--mk-border-dim)' }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                        {price > 0 ? (
                          <>
                            <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 38, fontWeight: 800, color: 'var(--mk-text)' }}>
                              {formatAmount(finalPrice)}
                            </span>
                            <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, color: 'var(--mk-text-muted)' }}>
                              / month
                            </span>
                          </>
                        ) : plan.tier === 'ENTERPRISE' ? (
                          <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 32, fontWeight: 800, color: 'var(--mk-text)' }}>
                            Custom
                          </span>
                        ) : (
                          <>
                            <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 38, fontWeight: 800, color: 'var(--mk-text)' }}>
                              {formatAmount(0)}
                            </span>
                            <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, color: 'var(--mk-text-muted)' }}>
                              / forever free
                            </span>
                          </>
                        )}
                      </div>
                      {annualBilling && price > 0 && (
                        <div style={{ fontSize: 11, color: 'var(--mk-accent-text)', marginTop: 4, fontWeight: 600 }}>
                          Billed annually ({formatAmount(finalPrice * 12)}/yr) · Save 20%
                        </div>
                      )}
                    </div>

                    {/* Key Quota Badges */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 600, color: 'var(--mk-accent-text)' }}>
                        <Clock size={14} />
                        <span>
                          {plan.max_scans_per_day !== null && plan.max_scans_per_day !== undefined
                            ? `${plan.max_scans_per_day} scans / day`
                            : 'Unlimited daily scans'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--mk-text-muted)' }}>
                        <Users size={14} />
                        <span>
                          {plan.seat_limit ? `Up to ${plan.seat_limit} member${plan.seat_limit > 1 ? 's' : ''}` : 'Unlimited team members'}
                        </span>
                      </div>
                    </div>

                    {/* Feature bullet list */}
                    <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 28px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {plan.features.map((feat, fIdx) => (
                        <li key={fIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13, color: 'var(--mk-text)', lineHeight: 1.4 }}>
                          <Check size={16} style={{ color: 'var(--mk-success)', flexShrink: 0, marginTop: 1 }} />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Call to action button */}
                  {isCurrentPlan ? (
                    <button
                      type="button"
                      disabled
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        width: '100%',
                        padding: '12px 20px',
                        borderRadius: 10,
                        fontFamily: 'var(--mk-font-sans)',
                        fontSize: 13,
                        fontWeight: 700,
                        background: 'rgba(16, 185, 129, 0.12)',
                        color: 'var(--mk-success)',
                        border: '1px solid rgba(16, 185, 129, 0.3)',
                        cursor: 'default',
                      }}
                    >
                      <Check size={16} />
                      <span>Current Active Plan</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSelectPlan(plan)}
                      disabled={upgradingId === plan.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        width: '100%',
                        padding: '12px 20px',
                        borderRadius: 10,
                        fontFamily: 'var(--mk-font-sans)',
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: upgradingId === plan.id ? 'not-allowed' : 'pointer',
                        transition: 'all 0.2s ease',
                        background: isHighlighted ? 'var(--mk-accent)' : 'var(--mk-bg-elevated)',
                        color: isHighlighted ? '#fff' : 'var(--mk-text)',
                        border: isHighlighted ? 'none' : '1px solid var(--mk-border-strong)',
                        boxShadow: isHighlighted ? '0 4px 14px rgba(99, 102, 241, 0.3)' : 'none',
                        opacity: upgradingId === plan.id ? 0.7 : 1,
                      }}
                    >
                      {upgradingId === plan.id ? (
                        <>
                          <Loader2 size={15} className="animate-spin" />
                          <span>Activating Plan...</span>
                        </>
                      ) : (
                        <>
                          <span>
                            {plan.tier === 'ENTERPRISE'
                              ? 'Contact Enterprise Sales'
                              : isAuthenticated
                              ? (price > 0 ? `Upgrade to ${plan.name}` : `Switch to ${plan.name}`)
                              : (price === 0 ? 'Get Started Free' : `Start with ${plan.name}`)}
                          </span>
                          <ArrowRight size={14} />
                        </>
                      )}
                    </button>
                  )}
                </FadeUp>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Feature Comparison Matrix ── */}
      <section
        id="comparison"
        className="mk-section"
        style={{
          background: 'var(--mk-bg-elevated)',
          borderTop: '1px solid var(--mk-border)',
          borderBottom: '1px solid var(--mk-border)',
          paddingTop: 80,
          paddingBottom: 80,
        }}
      >
        <div className="mk-container">
          <FadeUp style={{ maxWidth: 640, marginBottom: 40, textAlign: 'center', marginLeft: 'auto', marginRight: 'auto' }}>
            <div className="mk-label" style={{ marginBottom: 12 }}>Feature Matrix</div>
            <h2 style={{ fontFamily: 'var(--mk-font-sans)', fontWeight: 700, fontSize: 'clamp(24px, 3.5vw, 36px)', color: 'var(--mk-text)', margin: '0 0 10px 0' }}>
              Compare All Capabilities
            </h2>
            <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 14, color: 'var(--mk-text-muted)', margin: 0, lineHeight: 1.6 }}>
              Full transparency on limits, scan allowances, reporting formats, and automation features.
            </p>
          </FadeUp>

          <FadeUp delay={100} style={{ overflowX: 'auto', borderRadius: 'var(--mk-radius-lg)', border: '1px solid var(--mk-border)', background: 'var(--mk-bg-card)', boxShadow: 'var(--mk-shadow-md)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--mk-font-sans)', fontSize: 13, minWidth: 700 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--mk-border)' }}>
                  <th style={{ padding: '14px 20px', textAlign: 'left', color: 'var(--mk-text-sub)', fontSize: 11, letterSpacing: '0.08em', fontWeight: 700, textTransform: 'uppercase', background: 'var(--mk-bg-elevated)' }}>
                    Capability / Limit
                  </th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', color: 'var(--mk-text-muted)', fontSize: 12, fontWeight: 600, background: 'var(--mk-bg-elevated)' }}>
                    Free Plan
                  </th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', color: 'var(--mk-accent-text)', fontSize: 12, fontWeight: 700, background: 'var(--mk-accent-dim)' }}>
                    Pentoolkit Pro
                  </th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', color: 'var(--mk-text-muted)', fontSize: 12, fontWeight: 600, background: 'var(--mk-bg-elevated)' }}>
                    Free Basic Plan
                  </th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', color: 'var(--mk-accent-text)', fontSize: 12, fontWeight: 700, background: 'var(--mk-accent-dim)' }}>
                    Pentoolkit SMB
                  </th>
                  <th style={{ padding: '14px 16px', textAlign: 'center', color: 'var(--mk-text-muted)', fontSize: 12, fontWeight: 600, background: 'var(--mk-bg-elevated)' }}>
                    Pentoolkit Enterprise
                  </th>
                </tr>
              </thead>
              <tbody>
                {[
                  {
                    name: 'Pricing',
                    free: formatAmount(0),
                    pro: `${formatAmount(4999)} / mo`,
                    team: formatAmount(0),
                    bpro: `${formatAmount(9999)} / mo`,
                    ent: `${formatAmount(24999)} / mo`,
                  },
                  { name: 'Daily Scan Limit', free: '3 / day', pro: '20 / day', team: '5 / day', bpro: '50 / day', ent: 'Unlimited' },
                  { name: 'Monthly Scan Limit', free: '20 / mo', pro: '500 / mo', team: '50 / mo', bpro: '1,000 / mo', ent: 'Unlimited' },
                  { name: 'Active Target Assets', free: '2', pro: '25', team: '5', bpro: '50', ent: 'Unlimited' },
                  { name: 'Team Member Seats', free: '1', pro: '1', team: '3', bpro: '5 seats', ent: 'Unlimited' },
                  { name: 'Core Scanner Tools', free: '✓ Yes', pro: '✓ Yes', team: '✓ Yes', bpro: '✓ Yes', ent: '✓ Yes' },
                  { name: 'All 20+ Advanced Scanners', free: '✗', pro: '✓ Full', team: '✗', bpro: '✓ Full', ent: '✓ Full' },
                  { name: 'Live HTML & CSV Reports', free: '✓ Yes', pro: '✓ Yes', team: '✓ Yes', bpro: '✓ Yes', ent: '✓ Yes' },
                  { name: 'Executive PDF Reports', free: '✗', pro: '✓ Included', team: '✗', bpro: '✓ Included', ent: '✓ White-label' },
                  { name: 'AI Findings Remediation', free: '✗', pro: '✓ Included', team: '✗', bpro: '✓ Included', ent: '✓ Custom' },
                  { name: 'Automated Scan Scheduling', free: '✗', pro: '✓ Included', team: '✗', bpro: '✓ Included', ent: '✓ Dedicated' },
                  { name: 'Bulk Multi-Target Discovery', free: '✗', pro: '✓ Included', team: '✗', bpro: '✓ Included', ent: '✓ Custom' },
                  { name: 'REST API & Scoped Access', free: '✗', pro: '✗', team: '✗', bpro: '✗', ent: '✓ Full Access' },
                ].map((row, rIdx) => (
                  <tr
                    key={row.name}
                    style={{
                      borderBottom: '1px solid var(--mk-border-dim)',
                      background: rIdx % 2 === 0 ? 'transparent' : 'rgba(241, 245, 249, 0.4)',
                    }}
                  >
                    <td style={{ padding: '13px 20px', fontWeight: 600, color: 'var(--mk-text)' }}>
                      {row.name}
                    </td>
                    <td style={{ padding: '13px 16px', textAlign: 'center', color: row.free === '✗' ? 'var(--mk-text-sub)' : 'var(--mk-text)' }}>
                      {row.free}
                    </td>
                    <td style={{ padding: '13px 16px', textAlign: 'center', fontWeight: 600, color: 'var(--mk-accent-text)', background: 'var(--mk-accent-dim)' }}>
                      {row.pro}
                    </td>
                    <td style={{ padding: '13px 16px', textAlign: 'center', color: row.team === '✗' ? 'var(--mk-text-sub)' : 'var(--mk-text)' }}>
                      {row.team}
                    </td>
                    <td style={{ padding: '13px 16px', textAlign: 'center', fontWeight: 600, color: 'var(--mk-accent-text)', background: 'var(--mk-accent-dim)' }}>
                      {row.bpro}
                    </td>
                    <td style={{ padding: '13px 16px', textAlign: 'center', fontWeight: 600, color: 'var(--mk-success)' }}>
                      {row.ent}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </FadeUp>
        </div>
      </section>

      {/* ── FAQ Section ── */}
      <section className="mk-section" style={{ paddingTop: 80, paddingBottom: 90 }}>
        <div className="mk-container" style={{ maxWidth: 800 }}>
          <FadeUp style={{ textAlign: 'center', marginBottom: 40 }}>
            <div className="mk-label" style={{ marginBottom: 12 }}>FAQ</div>
            <h2 style={{ fontFamily: 'var(--mk-font-sans)', fontWeight: 700, fontSize: 'clamp(24px, 3.5vw, 34px)', color: 'var(--mk-text)', margin: '0 0 10px 0' }}>
              Frequently Asked Questions
            </h2>
            <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 14, color: 'var(--mk-text-muted)', margin: 0 }}>
              Got questions about quotas, daily resets, or enterprise runners? We have answers.
            </p>
          </FadeUp>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {faqs.map((faq, idx) => (
              <FadeUp
                key={idx}
                delay={idx * 50}
                style={{
                  background: 'var(--mk-bg-card)',
                  borderRadius: 'var(--mk-radius-lg)',
                  border: '1px solid var(--mk-border)',
                  boxShadow: 'var(--mk-shadow-sm)',
                  overflow: 'hidden',
                  transition: 'border-color 0.15s',
                }}
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(idx)}
                  style={{
                    width: '100%',
                    padding: '18px 24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontFamily: 'var(--mk-font-sans)',
                    fontSize: 15,
                    fontWeight: 600,
                    color: 'var(--mk-text)',
                  }}
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    size={18}
                    style={{
                      color: 'var(--mk-text-muted)',
                      transform: faqOpen[idx] ? 'rotate(180deg)' : 'none',
                      transition: 'transform 0.2s',
                      flexShrink: 0,
                    }}
                  />
                </button>
                {faqOpen[idx] && (
                  <div
                    style={{
                      padding: '0 24px 18px',
                      fontSize: 14,
                      lineHeight: 1.6,
                      color: 'var(--mk-text-muted)',
                      fontFamily: 'var(--mk-font-sans)',
                      borderTop: '1px solid var(--mk-border-dim)',
                      paddingTop: 12,
                    }}
                  >
                    {faq.a}
                  </div>
                )}
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* ── Bottom Call To Action Banner ── */}
      <section style={{ padding: '0 0 100px 0' }}>
        <div className="mk-container">
          <FadeUp
            style={{
              borderRadius: 20,
              background: 'linear-gradient(135deg, var(--mk-accent) 0%, #4338CA 100%)',
              color: '#fff',
              padding: '48px 32px',
              textAlign: 'center',
              boxShadow: '0 12px 40px rgba(99, 102, 241, 0.25)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <h2
              style={{
                fontFamily: 'var(--mk-font-sans)',
                fontWeight: 800,
                fontSize: 'clamp(24px, 3.5vw, 36px)',
                letterSpacing: '-0.02em',
                margin: '0 0 12px 0',
              }}
            >
              Ready to secure your attack surface?
            </h2>
            <p
              style={{
                fontFamily: 'var(--mk-font-sans)',
                fontSize: 15,
                color: 'rgba(255, 255, 255, 0.85)',
                maxWidth: 540,
                margin: '0 auto 20px',
                lineHeight: 1.6,
              }}
            >
              Start scanning in less than 60 seconds with our Free Plan. No credit card required.
            </p>

            <div style={{
              display: 'flex', justifyContent: 'center', gap: 18, flexWrap: 'wrap',
              marginBottom: 28, fontSize: 12, color: 'rgba(255, 255, 255, 0.9)',
              fontFamily: 'var(--mk-font-sans)', fontWeight: 500,
            }}>
              <span>✓ Backed by Rivedix Technology Solutions</span>
              <span>✓ DPDP Act 2023 &amp; ISO 27001 Aligned</span>
              <span>✓ 50+ Enterprises Protected Globally</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
              <Link
                href="/register"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  background: '#fff',
                  color: 'var(--mk-accent)',
                  padding: '12px 24px',
                  borderRadius: 10,
                  fontSize: 14,
                  fontWeight: 700,
                  textDecoration: 'none',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  transition: 'transform 0.15s',
                }}
              >
                Get Started Free <ArrowRight size={15} />
              </Link>
              <Link
                href="/login"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  background: 'rgba(255, 255, 255, 0.12)',
                  color: '#fff',
                  padding: '12px 24px',
                  borderRadius: 10,
                  fontSize: 14,
                  fontWeight: 600,
                  textDecoration: 'none',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  transition: 'background 0.15s',
                }}
              >
                Sign In to Dashboard
              </Link>
            </div>
          </FadeUp>
        </div>
      </section>

      {/* ── Footer matching rivedix.com structure ── */}
      <Footer />
    </div>
  );
}
