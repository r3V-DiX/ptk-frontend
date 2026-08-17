'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard, Settings, Users, AlertTriangle, CreditCard,
  Crown, Shield, Globe, Calendar, Building2, ArrowRight,
} from 'lucide-react';
import { Spinner } from '@/components/ui/design-system';
import { orgService, type Org } from '../services/org.service';
import { orgStore } from '@/lib/store/orgStore';
import { useOrgs } from '../hooks/useOrgs';
import { useV2Capabilities, V2_PERMISSIONS } from '@/features/auth/hooks/useV2Permissions';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { OrgOverviewTab } from './OrgOverviewTab';
import { OrgGeneralTab  } from './OrgGeneralTab';
import { OrgMembersTab  } from './OrgMembersTab';
import { OrgDangerTab   } from './OrgDangerTab';
import { OrgBillingTab  } from './OrgBillingTab';

type Tab = 'overview' | 'general' | 'members' | 'billing' | 'danger';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function orgHue(name: string) {
  return [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
}

function OrgAvatar({ name, size = 44 }: { name: string; size?: number }) {
  const h = orgHue(name);
  return (
    <div style={{ width: size, height: size, borderRadius: 'var(--radius-md)', background: `linear-gradient(135deg, hsl(${h},55%,13%), hsl(${h},48%,21%))`, border: `1.5px solid hsl(${h},42%,27%)`, boxShadow: `0 0 0 3px hsl(${h},40%,9%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <span style={{ fontSize: size * 0.4, fontWeight: 800, color: `hsl(${h},70%,68%)`, fontFamily: 'var(--font-sans)', letterSpacing: '-0.02em' }}>
        {(name || '?')[0].toUpperCase()}
      </span>
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const CFG: Record<string, { color: string; bg: string; border: string; Icon?: React.ElementType }> = {
    owner:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.11)', border: 'rgba(245,158,11,0.28)', Icon: Crown  },
    admin:   { color: 'var(--accent-primary-text)', bg: 'var(--accent-subtle)', border: 'var(--accent-border)', Icon: Shield },
    analyst: { color: 'var(--text-secondary)', bg: 'var(--bg-elevated)', border: 'var(--border-strong)' },
    viewer:  { color: 'var(--text-muted)',     bg: 'var(--bg-elevated)', border: 'var(--border-default)' },
  };
  const c = CFG[role] ?? CFG.viewer;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 9px', borderRadius: 99, fontSize: 10, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'capitalize', color: c.color, background: c.bg, border: `1px solid ${c.border}` }}>
      {c.Icon && <c.Icon size={8} strokeWidth={2.5} />}{role}
    </span>
  );
}

function PlanBadge({ plan, planName }: { plan: string; planName?: string }) {
  const isFree = plan.toLowerCase() === 'free' && (!planName || planName.toLowerCase().includes('free'));
  const paid = !isFree;
  const label = planName || plan;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', padding: '3px 8px', borderRadius: 4, fontSize: 9, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: paid ? 'var(--accent-primary-text)' : 'var(--text-muted)', background: paid ? 'var(--accent-subtle)' : 'var(--bg-elevated)', border: `1px solid ${paid ? 'var(--accent-border)' : 'var(--border-default)'}` }}>
      {label}
    </span>
  );
}

// ─── Nav groups ───────────────────────────────────────────────────────────────

interface NavItem { id: Tab; label: string; Icon: React.ElementType; desc: string; danger?: boolean }

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'WORKSPACE',
    items: [
      { id: 'overview', label: 'Overview', Icon: LayoutDashboard, desc: 'Health, activity and actions' },
      { id: 'general',  label: 'General',  Icon: Settings,        desc: 'Identity and settings'        },
    ],
  },
  {
    label: 'TEAM',
    items: [
      { id: 'members', label: 'Members', Icon: Users, desc: 'Team and invitations' },
    ],
  },
  {
    label: 'SUBSCRIPTION',
    items: [
      { id: 'billing', label: 'Billing', Icon: CreditCard, desc: 'Plan, usage and upgrades' },
    ],
  },
  {
    label: 'DANGER',
    items: [
      { id: 'danger', label: 'Danger zone', Icon: AlertTriangle, desc: 'Transfer, leave or delete', danger: true },
    ],
  },
];

function SidebarNav({ active, onChange, myRole, org, canReadMembers }: { active: Tab; onChange: (t: Tab) => void; myRole: string; org: Org; canReadMembers: boolean }) {
  const { data: policy } = useOrganizationPolicy(org.id);
  const h       = orgHue(org.name);
  const created = org.created_at ? new Date(org.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : null;

  // V2 permission-based gating (UX/visibility only): hide Members tab for
  // viewers (no member.read) — fall back to legacy myRole for compatibility
  const filteredGroups = NAV_GROUPS.map(g => ({
    ...g,
    items: g.items.filter(n => !(n.id === 'members' && !canReadMembers)),
  })).filter(g => g.items.length > 0);

  return (
    <aside style={{ width: 240, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>

      {/* Workspace identity card */}
      <div style={{ padding: '20px 18px 16px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-xl)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg, hsl(${h},65%,46%), hsl(${(h + 45) % 360},58%,50%))` }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <OrgAvatar name={org.name} size={44} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.03em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.2 }}>{org.name}</p>
            <p style={{ margin: '3px 0 0', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>/{org.slug}</p>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, paddingBottom: 12, borderBottom: '1px solid var(--border-subtle)', marginBottom: 12 }}>
          <RoleBadge role={myRole} />
          <PlanBadge plan={org.plan} planName={policy?.plan?.name} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {created      && <Meta Icon={Calendar}  label={`Since ${created}`} />}
          {org.website  && <Meta Icon={Globe}     label={org.website.replace(/^https?:\/\//, '')} />}
          {org.industry && <Meta Icon={Building2} label={org.industry} />}
        </div>
      </div>

      {/* Grouped navigation */}
      <nav style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-xl)', overflow: 'hidden' }}>
        {filteredGroups.map((group, gi) => (
          <div key={group.label}>
            {/* Group label */}
            <div style={{ padding: '8px 16px 4px', fontSize: 9, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', borderTop: gi > 0 ? '1px solid var(--border-subtle)' : 'none', marginTop: gi > 0 ? 4 : 0 }}>
              {group.label}
            </div>
            {group.items.map((item) => {
              const isActive    = item.id === active;
              const accentColor = item.danger ? '#f87171' : 'var(--accent-primary)';
              const textColor   = item.danger
                ? (isActive ? '#f87171' : 'var(--text-muted)')
                : (isActive ? 'var(--accent-primary-text)' : 'var(--text-secondary)');
              return (
                <button key={item.id} onClick={() => onChange(item.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: 11, width: '100%', padding: '9px 16px 9px 13px', background: isActive ? (item.danger ? 'rgba(248,113,113,0.06)' : 'var(--accent-subtle)') : 'none', border: 'none', borderLeft: `3px solid ${isActive ? accentColor : 'transparent'}`, cursor: 'pointer', textAlign: 'left', color: textColor, fontFamily: 'var(--font-sans)', transition: 'background 0.1s, border-color 0.1s' }}
                  onMouseEnter={e => { if (!isActive) { const el = e.currentTarget as HTMLElement; el.style.background = 'var(--bg-elevated)'; el.style.borderLeftColor = 'var(--border-strong)'; } }}
                  onMouseLeave={e => { if (!isActive) { const el = e.currentTarget as HTMLElement; el.style.background = 'none'; el.style.borderLeftColor = 'transparent'; } }}
                >
                  <div style={{ width: 26, height: 26, borderRadius: 'var(--radius-sm)', background: isActive ? (item.danger ? 'rgba(248,113,113,0.1)' : 'var(--accent-subtle)') : 'var(--bg-elevated)', border: `1px solid ${isActive ? (item.danger ? 'rgba(248,113,113,0.22)' : 'var(--accent-border)') : 'var(--border-default)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'background 0.1s' }}>
                    <item.Icon size={12} strokeWidth={1.6} style={{ color: textColor }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: isActive ? 600 : 400, lineHeight: 1.25, color: textColor }}>{item.label}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 1, lineHeight: 1 }}>{item.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <OtherOrgsSwitcher currentOrgId={org.id} />
    </aside>
  );
}

function Meta({ Icon, label }: { Icon: React.ElementType; label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <Icon size={10} strokeWidth={1.6} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
      <span style={{ fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
    </div>
  );
}

function OtherOrgsSwitcher({ currentOrgId }: { currentOrgId: string }) {
  const { orgs, switchOrg } = useOrgs();
  const others = orgs.filter(o => o.id !== currentOrgId);
  if (!others.length) return null;
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-xl)', overflow: 'hidden' }}>
      <p style={{ margin: 0, padding: '9px 14px 7px', fontSize: 9, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', borderBottom: '1px solid var(--border-subtle)' }}>Switch workspace</p>
      {others.map(o => {
        const h = orgHue(o.name);
        return (
          <button key={o.id} onClick={() => switchOrg(o.id)}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', padding: '9px 14px', background: 'none', border: 'none', borderTop: '1px solid var(--border-subtle)', cursor: 'pointer', textAlign: 'left', transition: 'background 0.1s' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'none'; }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
              <div style={{ width: 24, height: 24, borderRadius: 'var(--radius-sm)', flexShrink: 0, background: `hsl(${h},50%,15%)`, border: `1.5px solid hsl(${h},42%,24%)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 9, fontWeight: 800, color: `hsl(${h},65%,65%)` }}>{o.name[0].toUpperCase()}</span>
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.25 }}>{o.name}</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'capitalize', lineHeight: 1 }}>{o.my_role ?? 'member'}</div>
              </div>
            </div>
            <ArrowRight size={10} strokeWidth={2} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          </button>
        );
      })}
    </div>
  );
}

// ─── Tab page headers ─────────────────────────────────────────────────────────

const TAB_META: Record<Tab, { label: string; desc: string }> = {
  overview: { label: 'Overview',    desc: 'Workspace health, resource counts, and recent activity'                                     },
  general:  { label: 'General',     desc: 'Organization name, branding, and public identity'                                           },
  members:  { label: 'Members',     desc: 'Active team members, roles, and pending invitations'                                        },
  billing:  { label: 'Billing',     desc: 'Current plan, usage limits, and upgrade options'                                            },
  danger:   { label: 'Danger zone', desc: 'Irreversible actions — transfer ownership, leave, or delete this organization'              },
};

function PageHeader({ tab }: { tab: Tab }) {
  const { label, desc } = TAB_META[tab];
  if (tab === 'overview') return null; // Overview renders its own hero
  return (
    <div style={{ marginBottom: 26 }}>
      <h1 style={{ margin: '0 0 5px', fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.04em', fontFamily: 'var(--font-sans)', lineHeight: 1.1 }}>{label}</h1>
      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>{desc}</p>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function OrgSettingsPage() {
  const [org,     setOrg]     = useState<Org | null>(null);
  const [myRole,  setMyRole]  = useState<string>('viewer');
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);
  const [tab,     setTab]     = useState<Tab>('overview');
  const orgId = orgStore.getOrgId();

  const { can } = useV2Capabilities();

  const canReadMembers = can(V2_PERMISSIONS.MEMBER_READ) || myRole !== 'viewer';

  const load = useCallback(async () => {
    if (!orgId) { setError('No active organization selected.'); setLoading(false); return; }
    setLoading(true); setError(null);
    try { const d = await orgService.getOrg(orgId); setOrg(d); setMyRole(d.my_role ?? 'viewer'); }
    catch { setError('Failed to load organization details. Please refresh.'); }
    finally { setLoading(false); }
  }, [orgId]);

  useEffect(() => { load(); }, [load]);
  const handleOrgGone = useCallback(() => { window.location.href = '/dashboard'; }, []);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 320, gap: 12, color: 'var(--text-muted)', fontSize: 13 }}>
      <Spinner size={18} /> Loading organization…
    </div>
  );

  if (!orgId) {
    return (
      <div style={{ maxWidth: 520, margin: '48px auto', padding: '0 16px', textAlign: 'center' }}>
        <div style={{ padding: '32px 24px', borderRadius: 'var(--radius-xl)', background: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
          <Building2 size={36} style={{ color: 'var(--text-muted)', marginBottom: 12 }} />
          <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 8px', color: 'var(--text-primary)' }}>Organization Context Required</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 20px', lineHeight: 1.5 }}>
            You are currently viewing your Personal Workspace. To access organization settings and team management, switch to an organization context using the switcher above.
          </p>
          <a
            href="/dashboard"
            style={{ display: 'inline-flex', padding: '8px 18px', background: 'var(--accent-primary)', color: 'var(--text-inverse)', borderRadius: 'var(--radius-md)', fontSize: 13, fontWeight: 600, textDecoration: 'none' }}
          >
            Back to Dashboard
          </a>
        </div>
      </div>
    );
  }

  if (error || !org) return (
    <div style={{ maxWidth: 520, margin: '48px auto', padding: '0 16px' }}>
      <div style={{ padding: '20px 24px', borderRadius: 'var(--radius-lg)', background: 'var(--bg-card)', border: '1px solid var(--sev-high-border)', color: 'var(--sev-high-text)', fontSize: 13 }}>
        {error ?? 'Organization not found.'}
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 28, padding: '0 0 72px' }}>
      <SidebarNav active={tab} onChange={setTab} myRole={myRole} org={org} canReadMembers={canReadMembers} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <PageHeader tab={tab} />
        {tab === 'overview' && <OrgOverviewTab org={org} myRole={myRole} onTabChange={(t) => setTab(t as Tab)} />}
        {tab === 'general'  && <OrgGeneralTab  org={org} myRole={myRole} onUpdated={setOrg} />}
        {tab === 'members'  && canReadMembers && <OrgMembersTab  org={org} myRole={myRole} />}
        {tab === 'billing'  && <OrgBillingTab  org={org} myRole={myRole} />}
        {tab === 'danger'   && <OrgDangerTab   org={org} myRole={myRole} onOrgGone={handleOrgGone} />}
      </div>
    </div>
  );
}

export default OrgSettingsPage;
