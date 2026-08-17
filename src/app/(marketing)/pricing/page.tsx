'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Nav from '../components/Nav';
import {
  Check,
  X,
  Sparkle,
  ShieldCheck,
  Lightning,
  Users,
  Building,
  ArrowRight,
  Question,
  CaretDown,
} from '@phosphor-icons/react';
import { ptkClient } from '@/lib/api/client';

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
  const [audience, setAudience] = useState<'individual' | 'business'>('individual');
  const [annualBilling, setAnnualBilling] = useState(false);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [faqOpen, setFaqOpen] = useState<Record<number, boolean>>({ 0: true });

  useEffect(() => {
    ptkClient.get('/api/v2/plans')
      .then((res) => {
        const items = res.data?.data?.items ?? res.data?.items ?? [];
        setPlans(items);
      })
      .catch(() => {
        // Fallback default plans
        setPlans([
          {
            id: 'plan_free_personal',
            name: 'Community Free',
            tier: 'FREE',
            audience: 'individual',
            tagline: 'Ideal for solo developers, students, and light security testing',
            description: 'Core security scanning with daily reset quotas',
            price_label: '$0 / month',
            price_monthly: 0,
            is_default: true,
            seat_limit: 1,
            max_targets: 2,
            max_scans_per_month: 20,
            max_scans_per_day: 4,
            features: [
              '4 scans per day (resets at 00:00 UTC)',
              '20 scans per month',
              '2 active targets',
              '1 workspace member',
              'Core scanner tools (Nmap, Nuclei, SSL, Nikto, Trivy)',
              'Live HTML report viewer & export',
              'Community support',
            ],
            entitlements: [],
          },
          {
            id: 'plan_pro_researcher',
            name: 'Pro Researcher',
            tier: 'PRO',
            audience: 'individual',
            tagline: 'Built for bug bounty hunters, pentesters, and solo security pros',
            description: 'Advanced toolsuite with AI remediation & export formats',
            price_label: '$29 / month',
            price_monthly: 29,
            is_default: false,
            seat_limit: 1,
            max_targets: 25,
            max_scans_per_month: 500,
            max_scans_per_day: 20,
            features: [
              '20 scans per day',
              '500 scans per month',
              '25 active targets',
              'Full toolsuite (12+ scanners & custom configs)',
              'AI findings analysis & remediation insights',
              'Automated recurring scan schedules',
              'PDF & CSV executive export reports',
              'Priority execution queue',
            ],
            entitlements: [],
            highlighted: true,
          },
          {
            id: 'plan_business_free',
            name: 'Team Starter (Free)',
            tier: 'FREE',
            audience: 'business',
            tagline: 'For small development and engineering teams getting started with security',
            description: 'Multi-seat team workspace with essential scanning capabilities',
            price_label: '$0 / month',
            price_monthly: 0,
            is_default: false,
            seat_limit: 3,
            max_targets: 5,
            max_scans_per_month: 50,
            max_scans_per_day: 4,
            features: [
              '4 scans per day',
              '50 scans per month',
              '5 active targets',
              'Up to 3 team members',
              'Team collaboration & shared workspace',
              'Core scanner tools & HTML reports',
            ],
            entitlements: [],
          },
          {
            id: 'plan_business_pro',
            name: 'Business Pro',
            tier: 'PRO',
            audience: 'business',
            tagline: 'For fast-moving security engineering teams requiring automated compliance',
            description: 'High-capacity scanning, bulk discovery & scheduling',
            price_label: '$99 / month',
            price_monthly: 99,
            is_default: false,
            seat_limit: 10,
            max_targets: 50,
            max_scans_per_month: 1000,
            max_scans_per_day: 50,
            features: [
              '50 scans per day',
              '1,000 scans per month',
              '50 active targets',
              'Up to 10 team seats',
              'Bulk multi-target asset scanning',
              'Automated recurring schedule pipelines',
              'Executive PDF & CSV compliance reports',
              'Role-based access control (RBAC)',
            ],
            entitlements: [],
            highlighted: true,
          },
          {
            id: 'plan_enterprise',
            name: 'Enterprise',
            tier: 'ENTERPRISE',
            audience: 'business',
            tagline: 'For enterprises demanding custom runners, compliance, and dedicated support',
            description: 'Dedicated infrastructure with tailored SLAs and integrations',
            price_label: 'Custom',
            price_monthly: 0,
            is_default: false,
            seat_limit: null,
            max_targets: null,
            max_scans_per_month: null,
            max_scans_per_day: null,
            features: [
              'Unlimited scans per day & month',
              'Unlimited targets & team members',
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

  const toggleFaq = (idx: number) => {
    setFaqOpen((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  // Filter plans according to audience
  const filteredPlans = plans.filter((p) => {
    if (audience === 'individual') {
      return (
        p.audience === 'individual' ||
        (p.seat_limit === 1 && p.tier !== 'ENTERPRISE') ||
        p.id.includes('personal') ||
        p.id.includes('free') ||
        p.id.includes('pro')
      );
    } else {
      return (
        p.audience === 'business' ||
        p.audience === 'all' ||
        (p.seat_limit && p.seat_limit > 1) ||
        p.tier === 'ENTERPRISE' ||
        p.id.includes('business') ||
        p.id.includes('team')
      );
    }
  });

  const faqs = [
    {
      q: 'How do daily scan limits work?',
      a: 'Daily scan limits (such as 4 scans/day on the Free plan or 20 scans/day on Pro) reset automatically every 24 hours at 00:00 UTC. This ensures fair resource distribution on cloud workers. Unused daily scans do not roll over.',
    },
    {
      q: 'What is the difference between Individual and Business plans?',
      a: 'Individual plans are tailored for solo security researchers, bug hunters, and developers with 1 seat. Business plans include multi-seat collaboration, organization workspaces, role-based access control, bulk multi-target scanning, and team audit logging.',
    },
    {
      q: 'Is there a free plan for teams and businesses?',
      a: 'Yes! We offer a Team Starter (Free) plan that allows up to 3 team members to collaborate in a shared organization workspace with 4 daily scans and core scanning tools at zero cost.',
    },
    {
      q: 'Can I upgrade, downgrade, or cancel at any time?',
      a: 'Yes. Upgrades take effect immediately with pro-rated billing. Downgrades take effect at the end of the current billing cycle.',
    },
    {
      q: 'Do Platform Administrators have scan or export limits?',
      a: 'No. Platform Administrators possess unconstrained access across all scanner tools, reporting formats (PDF, CSV, HTML), and scan quotas across the entire platform.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#090d16] text-[#e2e8f0] font-sans antialiased">
      <Nav />

      {/* Hero Section */}
      <header className="relative pt-32 pb-16 text-center px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-6">
          <Sparkle size={14} weight="fill" /> Flexible & Transparent Pricing
        </div>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-6">
          Security testing for <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-400">every stage</span>
        </h1>
        <p className="text-lg text-slate-400 max-w-2xl mx-auto mb-10">
          From solo security researchers and developers to high-velocity engineering organizations and enterprises.
        </p>

        {/* Audience Toggle */}
        <div className="flex justify-center mb-8">
          <div className="inline-flex p-1 rounded-xl bg-slate-900/80 border border-slate-800 shadow-inner">
            <button
              type="button"
              onClick={() => setAudience('individual')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                audience === 'individual'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShieldCheck size={16} weight="bold" /> For Individuals & Researchers
            </button>
            <button
              type="button"
              onClick={() => setAudience('business')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                audience === 'business'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Building size={16} weight="bold" /> For Teams & Business
            </button>
          </div>
        </div>

        {/* Billing Cycle Toggle */}
        <div className="flex items-center justify-center gap-3 text-sm">
          <span className={!annualBilling ? 'text-white font-medium' : 'text-slate-400'}>Monthly billing</span>
          <button
            type="button"
            onClick={() => setAnnualBilling((v) => !v)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              annualBilling ? 'bg-indigo-600' : 'bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                annualBilling ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
          <span className={annualBilling ? 'text-white font-medium' : 'text-slate-400'}>
            Annual billing <span className="text-emerald-400 text-xs font-semibold px-2 py-0.5 bg-emerald-500/10 rounded-full border border-emerald-500/20">Save 20%</span>
          </span>
        </div>
      </header>

      {/* Pricing Cards Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-stretch">
          {filteredPlans.map((plan) => {
            const price = plan.price_monthly;
            const finalPrice = annualBilling && price > 0 ? Math.round(price * 0.8) : price;
            const isHighlighted = plan.highlighted || plan.tier === 'PRO';

            return (
              <div
                key={plan.id}
                className={`relative flex flex-col justify-between rounded-2xl p-8 transition-all duration-200 ${
                  isHighlighted
                    ? 'bg-slate-900/90 border-2 border-indigo-500 shadow-2xl shadow-indigo-500/10 ring-1 ring-indigo-500/50'
                    : 'bg-slate-900/50 border border-slate-800 hover:border-slate-700 shadow-lg'
                }`}
              >
                {isHighlighted && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-gradient-to-r from-indigo-500 to-sky-500 text-white text-xs font-bold uppercase tracking-wider shadow-md">
                    Most Popular
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-xl font-bold text-white">{plan.name}</h3>
                    <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                      {plan.tier}
                    </span>
                  </div>

                  <p className="text-sm text-slate-400 min-h-[40px] mb-6">
                    {plan.tagline || plan.description}
                  </p>

                  {/* Price */}
                  <div className="mb-6 pb-6 border-b border-slate-800">
                    <div className="flex items-baseline gap-1">
                      {price > 0 ? (
                        <>
                          <span className="text-4xl font-extrabold text-white">${finalPrice}</span>
                          <span className="text-sm text-slate-400">/ month</span>
                        </>
                      ) : plan.tier === 'ENTERPRISE' ? (
                        <span className="text-3xl font-bold text-white">Custom</span>
                      ) : (
                        <>
                          <span className="text-4xl font-extrabold text-white">$0</span>
                          <span className="text-sm text-slate-400">/ forever free</span>
                        </>
                      )}
                    </div>
                    {annualBilling && price > 0 && (
                      <p className="text-xs text-emerald-400 mt-1">Billed annually (${finalPrice * 12}/year)</p>
                    )}
                  </div>

                  {/* Quota Highlights */}
                  <div className="space-y-2.5 mb-6">
                    <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
                      <Lightning size={14} weight="fill" />
                      <span>
                        {plan.max_scans_per_day !== null && plan.max_scans_per_day !== undefined
                          ? `${plan.max_scans_per_day} scans / day`
                          : plan.tier === 'FREE'
                          ? '4 scans / day'
                          : 'Unlimited daily scans'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                      <Users size={14} />
                      <span>
                        {plan.seat_limit ? `Up to ${plan.seat_limit} member${plan.seat_limit > 1 ? 's' : ''}` : 'Unlimited team members'}
                      </span>
                    </div>
                  </div>

                  {/* Features List */}
                  <ul className="space-y-3 mb-8 text-sm text-slate-300">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <Check size={16} className="text-emerald-400 mt-0.5 shrink-0" weight="bold" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* CTA Button */}
                <Link
                  href={price === 0 ? '/register' : plan.tier === 'ENTERPRISE' ? '/contact' : '/register?plan=' + plan.id}
                  className={`w-full py-3 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all ${
                    isHighlighted
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                      : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                  }`}
                >
                  {plan.tier === 'ENTERPRISE' ? 'Contact Sales' : price === 0 ? 'Get Started Free' : 'Start with ' + plan.name}
                  <ArrowRight size={15} weight="bold" />
                </Link>
              </div>
            );
          })}
        </div>

        {/* Feature Comparison Matrix */}
        <div className="mt-24 rounded-2xl border border-slate-800 bg-slate-900/60 p-8">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">Compare Capabilities Across Plans</h2>
            <p className="text-sm text-slate-400">Detailed breakdown of quotas, scanners, and enterprise features</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-4 pr-6 font-semibold">Feature / Quota</th>
                  <th className="py-4 px-4 font-semibold text-center">Community Free</th>
                  <th className="py-4 px-4 font-semibold text-center text-indigo-400">Pro Researcher</th>
                  <th className="py-4 px-4 font-semibold text-center">Team Starter</th>
                  <th className="py-4 px-4 font-semibold text-center text-indigo-400">Business Pro</th>
                  <th className="py-4 px-4 font-semibold text-center">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                <tr>
                  <td className="py-3.5 pr-6 font-medium text-white">Daily Scan Limit</td>
                  <td className="py-3.5 px-4 text-center font-mono">4 / day</td>
                  <td className="py-3.5 px-4 text-center font-mono text-indigo-300">20 / day</td>
                  <td className="py-3.5 px-4 text-center font-mono">4 / day</td>
                  <td className="py-3.5 px-4 text-center font-mono text-indigo-300">50 / day</td>
                  <td className="py-3.5 px-4 text-center font-mono text-emerald-400">Unlimited</td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-6 font-medium text-white">Monthly Scan Limit</td>
                  <td className="py-3.5 px-4 text-center font-mono">20 / mo</td>
                  <td className="py-3.5 px-4 text-center font-mono text-indigo-300">500 / mo</td>
                  <td className="py-3.5 px-4 text-center font-mono">50 / mo</td>
                  <td className="py-3.5 px-4 text-center font-mono text-indigo-300">1,000 / mo</td>
                  <td className="py-3.5 px-4 text-center font-mono text-emerald-400">Unlimited</td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-6 font-medium text-white">Active Targets</td>
                  <td className="py-3.5 px-4 text-center font-mono">2</td>
                  <td className="py-3.5 px-4 text-center font-mono text-indigo-300">25</td>
                  <td className="py-3.5 px-4 text-center font-mono">5</td>
                  <td className="py-3.5 px-4 text-center font-mono text-indigo-300">50</td>
                  <td className="py-3.5 px-4 text-center font-mono text-emerald-400">Custom</td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-6 font-medium text-white">Team Member Seats</td>
                  <td className="py-3.5 px-4 text-center font-mono">1</td>
                  <td className="py-3.5 px-4 text-center font-mono text-indigo-300">1</td>
                  <td className="py-3.5 px-4 text-center font-mono">3</td>
                  <td className="py-3.5 px-4 text-center font-mono text-indigo-300">10</td>
                  <td className="py-3.5 px-4 text-center font-mono text-emerald-400">Unlimited</td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-6 font-medium text-white">All 12+ Scanner Tools</td>
                  <td className="py-3.5 px-4 text-center"><span className="text-slate-500">Core 6</span></td>
                  <td className="py-3.5 px-4 text-center"><Check size={18} className="text-emerald-400 mx-auto" /></td>
                  <td className="py-3.5 px-4 text-center"><span className="text-slate-500">Core 6</span></td>
                  <td className="py-3.5 px-4 text-center"><Check size={18} className="text-emerald-400 mx-auto" /></td>
                  <td className="py-3.5 px-4 text-center"><Check size={18} className="text-emerald-400 mx-auto" /></td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-6 font-medium text-white">PDF & CSV Executive Export</td>
                  <td className="py-3.5 px-4 text-center"><span className="text-slate-500">HTML Only</span></td>
                  <td className="py-3.5 px-4 text-center"><Check size={18} className="text-emerald-400 mx-auto" /></td>
                  <td className="py-3.5 px-4 text-center"><span className="text-slate-500">HTML Only</span></td>
                  <td className="py-3.5 px-4 text-center"><Check size={18} className="text-emerald-400 mx-auto" /></td>
                  <td className="py-3.5 px-4 text-center"><Check size={18} className="text-emerald-400 mx-auto" /></td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-6 font-medium text-white">AI Remediation & Correlation</td>
                  <td className="py-3.5 px-4 text-center"><X size={16} className="text-slate-600 mx-auto" /></td>
                  <td className="py-3.5 px-4 text-center"><Check size={18} className="text-emerald-400 mx-auto" /></td>
                  <td className="py-3.5 px-4 text-center"><X size={16} className="text-slate-600 mx-auto" /></td>
                  <td className="py-3.5 px-4 text-center"><Check size={18} className="text-emerald-400 mx-auto" /></td>
                  <td className="py-3.5 px-4 text-center"><Check size={18} className="text-emerald-400 mx-auto" /></td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-6 font-medium text-white">Automated Scan Scheduling</td>
                  <td className="py-3.5 px-4 text-center"><X size={16} className="text-slate-600 mx-auto" /></td>
                  <td className="py-3.5 px-4 text-center"><Check size={18} className="text-emerald-400 mx-auto" /></td>
                  <td className="py-3.5 px-4 text-center"><X size={16} className="text-slate-600 mx-auto" /></td>
                  <td className="py-3.5 px-4 text-center"><Check size={18} className="text-emerald-400 mx-auto" /></td>
                  <td className="py-3.5 px-4 text-center"><Check size={18} className="text-emerald-400 mx-auto" /></td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-6 font-medium text-white">Dedicated Private Runners</td>
                  <td className="py-3.5 px-4 text-center"><X size={16} className="text-slate-600 mx-auto" /></td>
                  <td className="py-3.5 px-4 text-center"><X size={16} className="text-slate-600 mx-auto" /></td>
                  <td className="py-3.5 px-4 text-center"><X size={16} className="text-slate-600 mx-auto" /></td>
                  <td className="py-3.5 px-4 text-center"><X size={16} className="text-slate-600 mx-auto" /></td>
                  <td className="py-3.5 px-4 text-center"><Check size={18} className="text-emerald-400 mx-auto" /></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ Accordion */}
        <div className="mt-20 max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">Frequently Asked Questions</h2>
            <p className="text-sm text-slate-400">Everything you need to know about limits, resets, and scaling</p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-800 bg-slate-900/40 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(idx)}
                  className="w-full py-4 px-6 text-left flex items-center justify-between gap-4 font-semibold text-white hover:text-indigo-400 transition-colors"
                >
                  <span>{faq.q}</span>
                  <CaretDown
                    size={16}
                    className={`transition-transform duration-200 ${faqOpen[idx] ? 'rotate-180 text-indigo-400' : 'text-slate-500'}`}
                  />
                </button>
                {faqOpen[idx] && (
                  <div className="px-6 pb-4 pt-1 text-sm text-slate-400 border-t border-slate-800/40">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Bottom CTA Banner */}
        <div className="mt-24 rounded-3xl bg-gradient-to-r from-indigo-900/40 via-purple-900/30 to-slate-900 border border-indigo-500/30 p-10 text-center relative overflow-hidden">
          <div className="relative z-10 max-w-2xl mx-auto">
            <h2 className="text-3xl font-extrabold text-white mb-4">Ready to secure your perimeter?</h2>
            <p className="text-slate-300 text-sm mb-8">
              Launch your first automated scan in 60 seconds. No credit card required to get started on the Community Free tier.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/register"
                className="px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-xl shadow-indigo-600/30 transition-all"
              >
                Get Started Free
              </Link>
              <Link
                href="/login"
                className="px-8 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm border border-slate-700 transition-all"
              >
                Sign In to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
