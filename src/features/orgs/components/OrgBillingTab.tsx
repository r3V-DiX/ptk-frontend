'use client';

/**
 * src/features/orgs/components/OrgBillingTab.tsx
 *
 * Server-authoritative Organization Billing, Subscription Plan, Live Quotas,
 * and Entitlements presentation surface (FE-V2-ENTITLEMENTS-2).
 *
 * Consumes: GET /api/v2/organizations/{org_id}/policy
 */

import React from 'react';
import {
  Zap,
  Users,
  Target,
  Activity,
  Check,
  Lock,
  ArrowUpRight,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { Spinner } from '@/components/ui/design-system';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { QuotaProgressBar } from '@/features/entitlements/components/QuotaProgressBar';
import { FeatureStatus } from '@/features/entitlements/components/FeatureStatus';
import type { Org } from '../services/org.service';
import type { PlanTier } from '@/types/entitlements.types';

interface Props {
  org: Org;
  myRole: string;
}

const TIER_COLORS: Record<string, string> = {
  free: 'var(--text-muted)',
  pro: 'var(--accent-primary)',
  enterprise: '#f59e0b',
};

const PLAN_COMPARISON = [
  {
    tier: 'free' as PlanTier,
    label: 'Free',
    price: '$0',
    priceNote: 'forever',
    color: 'var(--text-muted)',
    features: [
      'Core vulnerability scanners',
      'Basic scan reporting',
      'Single target reconnaissance',
      'Community support',
    ],
  },
  {
    tier: 'pro' as PlanTier,
    label: 'Business Pro',
    price: '$99',
    priceNote: '/month',
    color: 'var(--accent-primary)',
    features: [
      '50 scans/day & 1,000 scans/month',
      'Up to 10 team member seats',
      'Advanced scanners (Nuclei, ZAP, SQLMap, SSLyze)',
      'Automated scheduled & bulk scans',
      'AI findings analysis & remediation',
      'Executive PDF & CSV report exports',
    ],
  },
  {
    tier: 'enterprise' as PlanTier,
    label: 'Enterprise',
    price: 'Custom',
    priceNote: '',
    color: '#f59e0b',
    features: [
      'Unlimited monthly scans & targets',
      'Adaptive reconnaissance engine',
      'Threat graph & cross-scan correlation',
      'Centralized client & engagement management',
      'Custom integrations, SLA & 24/7 dedicated support',
    ],
  },
];

export function OrgBillingTab({ org, myRole }: Props) {
  const { data: policy, isLoading, isError, error, refetch } = useOrganizationPolicy(org.id);
  const isOwner = myRole === 'owner';

  if (isLoading) {
    return (
      <div className="p-12 bg-bg-card border border-border-default rounded-2xl flex items-center justify-center gap-3 text-text-muted text-sm">
        <Spinner size={16} /> Loading organization entitlements & quotas...
      </div>
    );
  }

  if (isError || !policy) {
    return (
      <div className="p-8 bg-bg-card border border-rose-500/20 rounded-2xl flex flex-col items-center justify-center gap-3 text-center">
        <div className="w-10 h-10 rounded-full bg-rose-500/10 text-rose-400 flex items-center justify-center">
          <AlertTriangle size={20} />
        </div>
        <h3 className="text-sm font-semibold text-text-primary">Unable to load organization policy</h3>
        <p className="text-xs text-text-muted max-w-sm">
          {error?.message || 'Failed to retrieve server-authoritative entitlements. Actions fail closed.'}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-bg-elevated hover:bg-bg-hover text-text-primary text-xs font-medium rounded-lg border border-border-default transition-colors"
        >
          <RefreshCw size={12} /> Retry
        </button>
      </div>
    );
  }

  const currentTier = (policy.plan?.tier ?? 'free').toLowerCase() as PlanTier;
  const planColor = TIER_COLORS[currentTier] || 'var(--accent-primary)';
  const quotas = policy.quotas || {};
  const entitlements = policy.entitlements || {};

  const ENTITLEMENT_DISPLAY_LIST: { key: string; label: string; requiredTier?: string }[] = [
    { key: 'scans', label: 'Automated Security Scans' },
    { key: 'bulk_scans', label: 'Multi-Target Bulk Scanning', requiredTier: 'pro' },
    { key: 'scheduled_scans', label: 'Continuous Scheduled Scans', requiredTier: 'pro' },
    { key: 'ai_insights', label: 'AI Security Posture Insights', requiredTier: 'pro' },
    { key: 'ai_remediation', label: 'AI Remediation Playbooks', requiredTier: 'pro' },
    { key: 'threat_graph', label: 'Interactive Threat Graph', requiredTier: 'enterprise' },
    { key: 'clients', label: 'Client Asset Grouping', requiredTier: 'enterprise' },
    { key: 'engagements', label: 'Penetration Testing Engagements', requiredTier: 'enterprise' },
    { key: 'pdf_reports', label: 'Executive PDF & DOCX Reports', requiredTier: 'pro' },
    { key: 'csv_export', label: 'Raw Findings CSV Export', requiredTier: 'pro' },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Header notice for non-owners */}
      {!isOwner && (
        <div className="p-3 bg-bg-elevated border border-border-default rounded-xl text-xs text-text-muted flex items-center gap-2">
          <Lock size={13} className="text-text-muted flex-shrink-0" />
          Only organization owners can modify subscription tiers or manage billing contracts.
        </div>
      )}

      {/* Top Row: Current Plan Card & Included Entitlements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Authoritative Current Plan & Live Quotas */}
        <div className="lg:col-span-6 bg-bg-card border border-border-default rounded-2xl p-6 relative overflow-hidden space-y-6">
          {/* Top accent bar */}
          <div
            className="absolute top-0 left-0 right-0 h-1"
            style={{ backgroundColor: planColor }}
          />

          <div className="flex items-start justify-between">
            <div>
              <span
                className="text-[11px] font-bold tracking-wider uppercase block mb-1"
                style={{ color: planColor }}
              >
                Current Plan
              </span>
              <h2 className="text-2xl font-extrabold text-text-primary tracking-tight">
                {policy.plan?.name || currentTier.toUpperCase()}
              </h2>
              <p className="text-xs text-text-muted mt-0.5">
                Active tenant subscription for <span className="text-text-secondary font-medium">{policy.organization_name}</span>
              </p>
            </div>

            {currentTier !== 'enterprise' && (
              <a
                href="mailto:sales@rkavach.com?subject=Pentoolkit%20Plan%20Upgrade"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 rounded-lg text-xs font-semibold transition-colors"
              >
                <Zap size={12} /> Upgrade Plan
              </a>
            )}
          </div>

          {/* Live Quota Consumption Meters */}
          <div className="space-y-4 pt-2 border-t border-border-subtle">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
              Live Quota Consumption
            </h3>

            <QuotaProgressBar
              quota={quotas.scans_per_month}
              label="Monthly Scans"
              unit="scans"
            />

            <QuotaProgressBar
              quota={quotas.targets}
              label="Active Targets"
              unit="targets"
            />

            <QuotaProgressBar
              quota={quotas.members}
              label="Team Members"
              unit="members"
            />

            {quotas.ai_requests && (
              <QuotaProgressBar
                quota={quotas.ai_requests}
                label="AI Analysis Quota"
                unit="requests"
              />
            )}
          </div>
        </div>

        {/* Right Column: Feature Entitlements Matrix */}
        <div className="lg:col-span-6 bg-bg-card border border-border-default rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
              Active Entitlements Matrix
            </h3>
            <span className="text-[11px] text-text-muted flex items-center gap-1">
              <ShieldCheck size={12} className="text-emerald-400" /> Server Verified
            </span>
          </div>

          <div className="divide-y divide-border-subtle">
            {ENTITLEMENT_DISPLAY_LIST.map((item) => (
              <FeatureStatus
                key={item.key}
                name={item.label}
                enabled={Boolean(entitlements[item.key])}
                requiredTier={item.requiredTier}
              />
            ))}
          </div>

          {currentTier !== 'enterprise' && (
            <div className="pt-3 text-[11px] text-text-muted border-t border-border-subtle">
              Need additional capacity or advanced scanning features? Upgrade your plan below.
            </div>
          )}
        </div>
      </div>

      {/* Plan Comparison Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-text-primary tracking-tight">
            Subscription Tier Comparison
          </h3>
          <span className="text-xs text-text-muted">
            Authoritative V2 Subscription Architecture
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PLAN_COMPARISON.map((planDef) => {
            const isCurrent = planDef.tier === currentTier;
            return (
              <div
                key={planDef.tier}
                className={`p-5 rounded-2xl border flex flex-col justify-between relative transition-all ${
                  isCurrent
                    ? 'bg-primary/5 border-primary/40 shadow-sm'
                    : 'bg-bg-card border-border-default'
                }`}
              >
                {isCurrent && (
                  <span className="absolute top-3 right-3 text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/20 text-primary border border-primary/30">
                    Active Plan
                  </span>
                )}

                <div className="space-y-3">
                  <div>
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider block"
                      style={{ color: planDef.color }}
                    >
                      {planDef.label}
                    </span>
                    <div className="text-xl font-black text-text-primary tracking-tight mt-0.5">
                      {planDef.price}
                      <span className="text-xs font-normal text-text-muted ml-1">
                        {planDef.priceNote}
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-2 text-xs text-text-secondary pt-1">
                    {planDef.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check
                          size={12}
                          className="mt-0.5 flex-shrink-0"
                          style={{ color: planDef.color }}
                        />
                        <span className="text-[11px] leading-tight">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 mt-4 border-t border-border-subtle">
                  {isCurrent ? (
                    <div className="w-full py-1.5 text-center text-xs font-medium text-text-muted bg-bg-elevated rounded-lg">
                      Current Plan
                    </div>
                  ) : planDef.tier === 'enterprise' ? (
                    <a
                      href="mailto:sales@rkavach.com?subject=Pentoolkit%20Enterprise%20Plan"
                      className="w-full py-1.5 flex items-center justify-center gap-1 text-xs font-semibold text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded-lg transition-colors"
                    >
                      Contact Sales <ArrowUpRight size={12} />
                    </a>
                  ) : (
                    <a
                      href="mailto:sales@rkavach.com?subject=Pentoolkit%20Plan%20Upgrade"
                      className="w-full py-1.5 flex items-center justify-center gap-1 text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/20 border border-primary/30 rounded-lg transition-colors"
                    >
                      Upgrade <ArrowUpRight size={12} />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Enterprise Custom SLA Banner */}
      <div className="p-6 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-amber-400 flex items-center gap-1.5">
            <Sparkles size={14} /> Enterprise Program & Custom Controls
          </h4>
          <p className="text-xs text-text-muted mt-1 max-w-xl">
            Need custom rate limits, on-premise execution nodes, SSO integration, or dedicated security compliance SLA?
          </p>
        </div>
        <a
          href="mailto:sales@rkavach.com?subject=Pentoolkit%20Enterprise%20Inquiry"
          className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold rounded-lg transition-colors flex-shrink-0 flex items-center gap-1.5"
        >
          Contact Enterprise Sales <ArrowUpRight size={13} />
        </a>
      </div>
    </div>
  );
}

export default OrgBillingTab;
