'use client';

import { useState, useEffect } from 'react';
import { Zap, Users, Target, Activity, Check, Lock, ArrowUpRight, RefreshCw } from 'lucide-react';
import { Spinner } from '@/components/ui/design-system';
import { orgService, type Org, type OrgStats } from '../services/org.service';

// ─── Plan config ──────────────────────────────────────────────────────────────

type PlanTier = 'free' | 'pro' | 'team' | 'enterprise';

interface PlanDef {
  label:       string;
  price:       string;
  priceNote:   string;
  color:       string;
  max_members: number | null;
  max_targets: number | null;
  max_scans:   number | null;
  features:    string[];
}

const PLANS: Record<PlanTier, PlanDef> = {
  free: {
    label: 'Free', price: '$0', priceNote: 'forever',
    color: 'var(--text-muted)',
    max_members: 3, max_targets: 10, max_scans: 50,
    features: ['3 team members', '10 targets', '50 scans/month', 'Basic reports', 'Community support'],
  },
  pro: {
    label: 'Pro', price: '$29', priceNote: '/mo',
    color: 'var(--accent-primary)',
    max_members: 10, max_targets: 50, max_scans: 500,
    features: ['10 team members', '50 targets', '500 scans/month', 'PDF/DOCX reports', 'AI remediation', 'Email support'],
  },
  team: {
    label: 'Team', price: '$99', priceNote: '/mo',
    color: '#8b5cf6',
    max_members: 50, max_targets: 200, max_scans: 2000,
    features: ['50 team members', '200 targets', '2,000 scans/month', 'All report formats', 'AI features', 'Priority support', 'Engagements & clients'],
  },
  enterprise: {
    label: 'Enterprise', price: 'Custom', priceNote: '',
    color: '#f59e0b',
    max_members: null, max_targets: null, max_scans: null,
    features: ['Unlimited members', 'Unlimited targets', 'Unlimited scans', 'All features', 'Dedicated support', 'SLA', 'Custom integrations'],
  },
};

const PLAN_ORDER: PlanTier[] = ['free', 'pro', 'team', 'enterprise'];

// ─── Usage bar ────────────────────────────────────────────────────────────────

function UsageBar({ used, limit, color }: { used: number; limit: number | null; color: string }) {
  if (limit === null) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{ flex: 1, height: 5, borderRadius: 99, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
          <div style={{ width: '30%', height: '100%', background: color, borderRadius: 99, opacity: 0.5 }} />
        </div>
        <span style={{ fontSize: 10, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Unlimited</span>
      </div>
    );
  }
  const pct  = limit > 0 ? Math.min((used / limit) * 100, 100) : 0;
  const warn = pct >= 80;
  const barColor = pct >= 95 ? 'var(--sev-high-text)' : warn ? '#f59e0b' : color;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div style={{ flex: 1, height: 5, borderRadius: 99, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: barColor, borderRadius: 99, transition: 'width 0.4s ease' }} />
      </div>
      <span style={{ fontSize: 10, color: warn ? barColor : 'var(--text-muted)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
        {used} / {limit}
      </span>
    </div>
  );
}

// ─── Current plan card ────────────────────────────────────────────────────────

function CurrentPlanCard({ org, stats }: { org: Org; stats: OrgStats | null }) {
  const tier  = (org.plan ?? 'free') as PlanTier;
  const plan  = PLANS[tier] ?? PLANS.free;
  const limits = org.limits;

  const effectiveLimits = {
    max_members: limits?.max_members  ?? plan.max_members,
    max_targets: limits?.max_targets  ?? plan.max_targets,
    max_scans:   limits?.max_scans_per_month ?? plan.max_scans,
  };

  const USAGE_ROWS = [
    { icon: Users,    label: 'Members',          used: stats?.members  ?? 0, limit: effectiveLimits.max_members, color: 'var(--accent-primary)' },
    { icon: Target,   label: 'Targets',           used: stats?.targets  ?? 0, limit: effectiveLimits.max_targets, color: '#8b5cf6'              },
    { icon: Activity, label: 'Scans this month',  used: stats?.scans    ?? 0, limit: effectiveLimits.max_scans,   color: '#06b6d4'              },
  ];

  return (
    <div style={{ padding: '24px', background: 'var(--bg-card)', border: `1px solid var(--border-default)`, borderRadius: 'var(--radius-xl)', position: 'relative', overflow: 'hidden' }}>
      {/* accent top bar */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: plan.color }} />

      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: plan.color }}>
              Current plan
            </span>
          </div>
          <h2 style={{ margin: 0, fontSize: 28, fontWeight: 800, letterSpacing: '-0.04em', color: 'var(--text-primary)', lineHeight: 1 }}>
            {plan.label}
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
            {plan.price}{plan.priceNote && <span style={{ fontSize: 11 }}> {plan.priceNote}</span>}
          </p>
        </div>

        {tier !== 'enterprise' && (
          <div
            title="Plan upgrades are not available in-app yet. Contact support to change your plan."
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)', fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-sans)', cursor: 'default', userSelect: 'none' }}
          >
            <Zap size={12} strokeWidth={2.5} /> Upgrade
          </div>
        )}
      </div>

      {/* Usage meters */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {USAGE_ROWS.map(({ icon: Icon, label, used, limit, color }) => (
          <div key={label}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
              <Icon size={11} strokeWidth={1.8} style={{ color: 'var(--text-muted)' }} />
              <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>{label}</span>
            </div>
            <UsageBar used={used} limit={limit} color={color} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Plan comparison table ────────────────────────────────────────────────────

function PlanCard({ tier, current }: { tier: PlanTier; current: PlanTier }) {
  const plan      = PLANS[tier];
  const isCurrent = tier === current;
  const currentIdx = PLAN_ORDER.indexOf(current);
  const thisIdx    = PLAN_ORDER.indexOf(tier);
  const isUpgrade  = thisIdx > currentIdx;

  return (
    <div style={{ flex: 1, minWidth: 0, padding: '18px 16px', background: isCurrent ? 'var(--accent-subtle)' : 'var(--bg-card)', border: `1px solid ${isCurrent ? 'var(--accent-border)' : 'var(--border-default)'}`, borderRadius: 'var(--radius-xl)', display: 'flex', flexDirection: 'column', gap: 12, position: 'relative' }}>
      {isCurrent && (
        <div style={{ position: 'absolute', top: 10, right: 10, fontSize: 9, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent-primary-text)', background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', borderRadius: 4, padding: '2px 6px' }}>
          Current
        </div>
      )}

      <div>
        <p style={{ margin: '0 0 2px', fontSize: 11, fontWeight: 700, color: plan.color, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{plan.label}</p>
        <p style={{ margin: 0, fontSize: 20, fontWeight: 800, letterSpacing: '-0.03em', color: 'var(--text-primary)', lineHeight: 1 }}>
          {plan.price}<span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-muted)' }}>{plan.priceNote && ` ${plan.priceNote}`}</span>
        </p>
      </div>

      <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
        {plan.features.map(f => (
          <li key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 11, color: 'var(--text-secondary)' }}>
            <Check size={10} strokeWidth={2.5} style={{ color: plan.color, flexShrink: 0, marginTop: 1 }} />
            {f}
          </li>
        ))}
      </ul>

      {isUpgrade ? (
        <div
          title="Plan upgrades are not available in-app yet. Contact support to change your plan."
          style={{ width: '100%', padding: '7px 0', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)', fontSize: 11, fontWeight: 600, cursor: 'default', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontFamily: 'var(--font-sans)', userSelect: 'none' }}
        >
          Upgrade <ArrowUpRight size={10} strokeWidth={2.5} />
        </div>
      ) : isCurrent ? null : (
        <div style={{ width: '100%', padding: '7px 0', textAlign: 'center', fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <Lock size={9} strokeWidth={2} /> Downgrade
        </div>
      )}
    </div>
  );
}

// ─── Main tab ─────────────────────────────────────────────────────────────────

interface Props { org: Org; myRole: string }

export function OrgBillingTab({ org, myRole }: Props) {
  const [stats,   setStats]   = useState<OrgStats | null>(null);
  const [loading, setLoading] = useState(true);
  const isOwner = myRole === 'owner';

  useEffect(() => {
    setLoading(true);
    orgService.getStats(org.id)
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, [org.id]);

  const tier = (org.plan ?? 'free') as PlanTier;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* Header notice for non-owners */}
      {!isOwner && (
        <div style={{ padding: '11px 14px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)', fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Lock size={11} strokeWidth={1.8} />
          Only org owners can manage billing and upgrade the plan.
        </div>
      )}

      {/* Top row: current plan + usage */}
      <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
        <div style={{ flex: '0 0 320px' }}>
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '40px 24px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-xl)', color: 'var(--text-muted)', fontSize: 13 }}>
              <Spinner size={16} /> Loading usage…
            </div>
          ) : (
            <CurrentPlanCard org={org} stats={stats} />
          )}
        </div>

        {/* Included features list */}
        <div style={{ flex: 1, padding: '24px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-xl)' }}>
          <p style={{ margin: '0 0 14px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
            What&apos;s included
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {PLANS[tier].features.map(f => (
              <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-secondary)' }}>
                <div style={{ width: 18, height: 18, borderRadius: 99, background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Check size={9} strokeWidth={2.5} style={{ color: 'var(--accent-primary)' }} />
                </div>
                {f}
              </div>
            ))}
          </div>
          {tier !== 'enterprise' && (
            <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border-subtle)', fontSize: 12, color: 'var(--text-muted)' }}>
              Need more? Compare plans below and upgrade to unlock higher limits.
            </div>
          )}
        </div>
      </div>

      {/* Plan comparison */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Compare plans
          </h3>
          {!isOwner && (
            <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Lock size={10} strokeWidth={1.8} /> Contact your org owner to upgrade
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          {PLAN_ORDER.map(t => <PlanCard key={t} tier={t} current={tier} />)}
        </div>
      </div>

      {/* Enterprise CTA */}
      <div style={{ padding: '20px 24px', background: 'linear-gradient(135deg, rgba(245,158,11,0.06), rgba(245,158,11,0.02))', border: '1px solid rgba(245,158,11,0.18)', borderRadius: 'var(--radius-xl)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <p style={{ margin: '0 0 3px', fontSize: 13, fontWeight: 700, color: '#f59e0b' }}>Enterprise plan</p>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>Unlimited everything, dedicated support, SLA, and custom integrations. Let&apos;s talk.</p>
        </div>
        <a
          href="mailto:sales@rkavach.com"
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 'var(--radius-md)', color: '#f59e0b', fontSize: 12, fontWeight: 600, cursor: 'pointer', flexShrink: 0, fontFamily: 'var(--font-sans)', textDecoration: 'none' }}
        >
          Contact sales <ArrowUpRight size={11} strokeWidth={2.5} />
        </a>
      </div>

    </div>
  );
}

export default OrgBillingTab;
