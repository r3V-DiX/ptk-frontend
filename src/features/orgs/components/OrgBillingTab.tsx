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
  Lock,
  ArrowUpRight,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Layers,
  Gauge,
  CheckCircle2,
} from 'lucide-react';
import { Spinner } from '@/components/ui/design-system';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { QuotaProgressBar } from '@/features/entitlements/components/QuotaProgressBar';
import { FeatureStatus } from '@/features/entitlements/components/FeatureStatus';
import type { Org } from '../services/org.service';
import type { PlanTier } from '@/types/entitlements.types';

import { ptkClient } from '@/lib/api/client';
import { useToast } from '@/contexts/toast-context';

interface Props {
  org: Org;
  myRole: string;
}

const TIER_COLORS: Record<string, string> = {
  free: 'var(--text-muted)',
  pro: 'var(--accent-primary)',
  enterprise: 'var(--status-warning)',
};

const PLAN_COMPARISON = [
  {
    tier: 'free' as PlanTier,
    label: 'Community Free',
    price: '$0',
    priceNote: 'forever',
    color: 'var(--text-muted)',
    badge: 'Included',
    planId: 'plan_business_free',
    features: [
      'Core vulnerability scanner engines',
      'Basic scan reporting & issue export',
      'Single active target scope',
      'Community documentation & updates',
    ],
  },
  {
    tier: 'pro' as PlanTier,
    label: 'Security Pro',
    price: '$99',
    priceNote: '/month',
    color: 'var(--accent-primary)',
    badge: 'Most Popular',
    planId: 'plan_business_pro',
    features: [
      '50 scans/day & 1,000 scans/month',
      'Up to 10 collaborative team seats',
      'Advanced scanners (Nuclei, ZAP, SQLMap, SSLyze)',
      'Automated scheduled & multi-target bulk scans',
      'AI findings remediation playbooks',
      'Executive PDF, DOCX & CSV report exports',
    ],
  },
  {
    tier: 'enterprise' as PlanTier,
    label: 'Enterprise Shield',
    price: 'Custom',
    priceNote: 'tailored SLA',
    color: 'var(--status-warning)',
    badge: 'Dedicated Control',
    planId: 'plan_default_enterprise',
    features: [
      'Unlimited monthly scans & custom targets',
      'Adaptive reconnaissance engine',
      'Interactive threat graph & cross-scan correlation',
      'Client asset groups & engagement workspaces',
      'On-premise execution nodes & SSO / SAML 2.0',
      'Dedicated compliance SLA & 24/7 priority support',
    ],
  },
];

export function OrgBillingTab({ org, myRole }: Props) {
  const { data: policy, isLoading, isError, error, refetch } = useOrganizationPolicy(org.id);
  const [updatingPlan, setUpdatingPlan] = React.useState<string | null>(null);
  const isOwner = myRole === 'owner' || myRole === 'admin';
  const { success: showSuccess, error: showError } = useToast();

  const handlePlanChange = async (targetPlanId: string, planName: string) => {
    try {
      setUpdatingPlan(targetPlanId);
      await ptkClient.post(`/api/v2/organizations/${org.id}/plan`, { plan_id: targetPlanId });
      showSuccess(`Plan updated to ${planName} successfully!`);
      await refetch();
    } catch (err: any) {
      const msg = err?.response?.data?.error?.message || err?.message || 'Failed to update plan';
      showError('Plan Update Failed', msg);
    } finally {
      setUpdatingPlan(null);
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl flex items-center justify-center gap-3 text-[var(--text-muted)] text-xs">
        <Spinner size={16} /> Loading organization entitlements &amp; quotas...
      </div>
    );
  }

  if (isError || !policy) {
    return (
      <div className="p-8 bg-[var(--bg-card)] border border-[var(--sev-critical-border)] rounded-xl flex flex-col items-center justify-center gap-3 text-center">
        <div className="w-10 h-10 rounded-full bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] flex items-center justify-center">
          <AlertTriangle size={20} />
        </div>
        <h3 className="text-sm font-bold text-[var(--text-primary)]">Unable to load organization policy</h3>
        <p className="text-xs text-[var(--text-muted)] max-w-sm">
          {error?.message || 'Failed to retrieve server-authoritative entitlements. Actions fail closed.'}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-xs font-semibold rounded-lg border border-[var(--border-default)] transition-colors cursor-pointer"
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
    <div className="space-y-6">
      {/* Notice for non-owners */}
      {!isOwner && (
        <div className="p-3 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-xs text-[var(--text-secondary)] flex items-center gap-2">
          <Lock size={13} className="text-[var(--text-muted)] flex-shrink-0" />
          <span>Only organization owners can modify subscription tiers or manage billing contracts.</span>
        </div>
      )}

      {/* ── Top Row: Equal-Height Aligned Cards (6 cols / 6 cols) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column (6 cols): Current Plan & Live Resource Meters */}
        <div className="lg:col-span-6 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl p-6 relative overflow-hidden flex flex-col justify-between shadow-xs">
          {/* Top accent line */}
          <div
            className="absolute top-0 left-0 right-0 h-1"
            style={{ backgroundColor: planColor }}
          />

          <div>
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
              <div>
                <span
                  className="text-[10px] font-bold tracking-widest uppercase block mb-1"
                  style={{ color: planColor }}
                >
                  Current Subscription
                </span>
                <h2 className="text-2xl font-black text-[var(--text-primary)] tracking-tight">
                  {policy.plan?.name || currentTier.toUpperCase()}
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Active tenant workspace: <span className="text-[var(--text-secondary)] font-medium">{policy.organization_name}</span>
                </p>
              </div>

              {currentTier !== 'enterprise' && (
                <a
                  href="mailto:sales@rkavach.com?subject=Pentoolkit%20Plan%20Upgrade"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[var(--accent-subtle)] hover:bg-[var(--accent-primary)] text-[var(--accent-primary-text)] hover:text-[var(--text-inverse)] border border-[var(--accent-border)] rounded-lg text-xs font-semibold transition-all shadow-xs flex-shrink-0"
                >
                  <Zap size={12} /> Upgrade Plan
                </a>
              )}
            </div>

            {/* Live Quota Consumption Meters */}
            <div className="space-y-4 pt-5">
              <div className="flex items-center gap-2">
                <Gauge size={14} className="text-[var(--accent-primary-text)]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
                  Live Resource Consumption
                </h3>
              </div>

              <div className="space-y-4">
                <QuotaProgressBar
                  quota={quotas.scans_per_month}
                  label="Monthly Security Scans"
                  unit="scans"
                />

                <QuotaProgressBar
                  quota={quotas.targets}
                  label="Monitored Scope Targets"
                  unit="targets"
                />

                <QuotaProgressBar
                  quota={quotas.members}
                  label="Active Team Members"
                  unit="seats"
                />

                {quotas.ai_requests && (
                  <QuotaProgressBar
                    quota={quotas.ai_requests}
                    label="AI Analysis Engine"
                    unit="queries"
                  />
                )}
              </div>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Billing cycle resets monthly</span>
            <span className="font-mono text-[11px] text-[var(--text-secondary)]">Authoritative Quota Policy</span>
          </div>
        </div>

        {/* Right Column (6 cols): Active Entitlements Matrix */}
        <div className="lg:col-span-6 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl p-6 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                <Layers size={14} className="text-[var(--accent-primary-text)]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
                  Active Entitlements Matrix
                </h3>
              </div>
              <span className="text-[11px] text-[var(--status-success)] font-semibold flex items-center gap-1 bg-[var(--status-success-bg)] px-2.5 py-0.5 rounded-full border border-[var(--status-success)]">
                <ShieldCheck size={12} /> Server Verified
              </span>
            </div>

            <div className="divide-y divide-[var(--border-subtle)] pt-1">
              {ENTITLEMENT_DISPLAY_LIST.map((item) => (
                <FeatureStatus
                  key={item.key}
                  name={item.label}
                  enabled={Boolean(entitlements[item.key])}
                  requiredTier={item.requiredTier}
                />
              ))}
            </div>
          </div>

          <div className="pt-3 mt-3 text-[11px] text-[var(--text-muted)] border-t border-[var(--border-subtle)]">
            {currentTier !== 'enterprise' ? (
              <span>Need higher scanner volume or enterprise features? Select an upgrade tier below.</span>
            ) : (
              <span>All enterprise cybersecurity engines and unrestricted scan scopes active.</span>
            )}
          </div>
        </div>
      </div>

      {/* ── Plan Comparison Grid ── */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)] tracking-tight m-0">
              Subscription Tiers &amp; Capabilities
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Select a tier that matches your security testing workload and compliance requirements.
            </p>
          </div>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">
            V2 Entitlements Architecture
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {PLAN_COMPARISON.map((planDef) => {
            const isCurrent = planDef.tier === currentTier;
            return (
              <div
                key={planDef.tier}
                className={`p-6 rounded-xl border flex flex-col justify-between relative transition-all shadow-xs ${
                  isCurrent
                    ? 'bg-[var(--accent-subtle)] border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]'
                    : 'bg-[var(--bg-card)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
                }`}
              >
                {/* Active Plan Pill */}
                {isCurrent && (
                  <span className="absolute top-4 right-4 text-[9px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-xs">
                    Current Plan
                  </span>
                )}

                <div className="space-y-4">
                  <div>
                    <span
                      className="text-[10px] font-bold uppercase tracking-widest block"
                      style={{ color: planDef.color }}
                    >
                      {planDef.label}
                    </span>
                    <div className="text-2xl font-black text-[var(--text-primary)] font-mono tracking-tight mt-1">
                      {planDef.price}
                      <span className="text-xs font-normal text-[var(--text-muted)] ml-1.5 font-sans">
                        {planDef.priceNote}
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-2.5 text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-subtle)]">
                    {planDef.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2 leading-snug">
                        <CheckCircle2
                          size={14}
                          className="mt-0.5 flex-shrink-0 text-[var(--status-success)]"
                        />
                        <span className="text-[11px] text-[var(--text-secondary)]">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-5 mt-5 border-t border-[var(--border-subtle)]">
                  {isCurrent ? (
                    <div className="w-full py-2 text-center text-xs font-semibold text-[var(--accent-primary-text)] bg-[var(--bg-card)] border border-[var(--accent-border)] rounded-lg">
                      Active Workspace Tier
                    </div>
                  ) : planDef.tier === 'enterprise' ? (
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        disabled={!isOwner || updatingPlan !== null}
                        onClick={() => handlePlanChange(planDef.planId, planDef.label)}
                        className="w-full py-2 flex items-center justify-center gap-1.5 text-xs font-bold text-[var(--status-warning)] bg-[var(--warning-dim)] hover:bg-[var(--warning-border)] border border-[var(--warning-border)] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {updatingPlan === planDef.planId ? 'Switching...' : 'Switch to Enterprise'} <Sparkles size={13} />
                      </button>
                      <a
                        href="mailto:sales@rkavach.com?subject=Pentoolkit%20Enterprise%20Plan"
                        className="w-full py-1 text-center text-[10px] text-[var(--text-muted)] hover:underline flex items-center justify-center gap-1"
                      >
                        Custom Enterprise SLA <ArrowUpRight size={11} />
                      </a>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!isOwner || updatingPlan !== null}
                      onClick={() => handlePlanChange(planDef.planId, planDef.label)}
                      className="w-full py-2 flex items-center justify-center gap-1.5 text-xs font-bold text-[var(--text-inverse)] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] rounded-lg transition-colors shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      {updatingPlan === planDef.planId ? (
                        'Updating Plan...'
                      ) : (
                        <>
                          {planDef.tier === 'pro' ? 'Switch to Pro ($99/mo)' : 'Switch to Free'} <Zap size={13} />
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

      {/* ── Enterprise Custom SLA Banner ── */}
      <div className="p-6 bg-[var(--bg-card)] border border-[var(--warning-border)] rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-xs">
        <div>
          <h4 className="text-sm font-bold text-[var(--status-warning)] flex items-center gap-2 m-0">
            <Sparkles size={15} /> Enterprise Custom Controls &amp; Dedicated Infrastructure
          </h4>
          <p className="text-xs text-[var(--text-secondary)] mt-1.5 max-w-2xl leading-relaxed">
            Need custom scanner concurrency, dedicated private execution nodes, SSO / SAML integration, or custom compliance data residency?
          </p>
        </div>
        <a
          href="mailto:sales@rkavach.com?subject=Pentoolkit%20Enterprise%20Inquiry"
          className="px-4 py-2.5 bg-[var(--status-warning)] hover:opacity-90 text-[var(--bg-primary)] text-xs font-bold rounded-lg transition-all flex-shrink-0 flex items-center gap-1.5 shadow-sm"
        >
          Contact Enterprise Sales <ArrowUpRight size={13} />
        </a>
      </div>
    </div>
  );
}

export default OrgBillingTab;
