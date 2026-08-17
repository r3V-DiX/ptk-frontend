'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  SquaresFour,
  Gear,
  Users,
  Warning,
  CreditCard,
  Crown,
  Shield,
  Buildings,
  ArrowsLeftRight,
  Copy,
  Check,
  Code,
  ShieldCheck,
  Keyboard,
  X,
  TrendUp,
} from '@phosphor-icons/react';
import { Spinner } from '@/components/ui/design-system';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { orgService, type Org, type OrgStats } from '../services/org.service';
import { orgStore } from '@/lib/store/orgStore';
import { useOrgs } from '../hooks/useOrgs';
import { useV2Capabilities, V2_PERMISSIONS } from '@/features/auth/hooks/useV2Permissions';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/contexts/auth-context';
import { OrgOverviewTab } from './OrgOverviewTab';
import { OrgGeneralTab  } from './OrgGeneralTab';
import { OrgMembersTab  } from './OrgMembersTab';
import { OrgDangerTab   } from './OrgDangerTab';
import { OrgBillingTab  } from './OrgBillingTab';

type Tab = 'overview' | 'general' | 'members' | 'billing' | 'danger';

const VALID_TABS: Tab[] = ['overview', 'general', 'members', 'billing', 'danger'];

const TAB_SHORTCUTS: Record<string, Tab> = {
  '1': 'overview',
  '2': 'general',
  '3': 'members',
  '4': 'billing',
  '5': 'danger',
};

// ─── Sub-components & Badges ──────────────────────────────────────────────────

function OrgAvatar({ name, size = 42 }: { name: string; size?: number }) {
  const initial = (name || '?')[0].toUpperCase();
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 'var(--radius-md)',
        background: 'linear-gradient(135deg, var(--bg-elevated), var(--bg-card))',
        border: '1px solid var(--border-default)',
        boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        color: 'var(--accent-primary)',
        fontWeight: 800,
        fontSize: size * 0.44,
        fontFamily: 'var(--font-sans)',
        position: 'relative',
      }}
    >
      {initial}
      <span
        style={{
          position: 'absolute',
          bottom: -2,
          right: -2,
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: '#34d399',
          border: '1.5px solid var(--bg-base)',
        }}
        title="Active Organization Context"
      />
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const isOwner = role === 'owner';
  const isAdmin = role === 'admin';
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '3px 9px',
        borderRadius: 'var(--radius-pill)',
        fontSize: 11,
        fontWeight: 600,
        textTransform: 'capitalize',
        color: isOwner ? '#f59e0b' : isAdmin ? 'var(--accent-primary)' : 'var(--text-secondary)',
        background: isOwner ? 'rgba(245,158,11,0.1)' : isAdmin ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
        border: `1px solid ${isOwner ? 'rgba(245,158,11,0.25)' : isAdmin ? 'var(--accent-border)' : 'var(--border-default)'}`,
      }}
    >
      {isOwner && <Crown size={12} weight="fill" />}
      {isAdmin && <Shield size={12} weight="fill" />}
      {role}
    </span>
  );
}

function PlanBadge({ plan, planName }: { plan: string; planName?: string }) {
  const isFree = plan.toLowerCase() === 'free' && (!planName || planName.toLowerCase().includes('free'));
  const label = planName || plan;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '3px 9px',
        borderRadius: 'var(--radius-sm)',
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        color: !isFree ? 'var(--accent-primary)' : 'var(--text-muted)',
        background: !isFree ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
        border: `1px solid ${!isFree ? 'var(--accent-border)' : 'var(--border-default)'}`,
      }}
    >
      {label}
    </span>
  );
}

// ─── Policy Inspector Modal ───────────────────────────────────────────────────

function PolicyInspectorModal({ policy, org, onClose }: { policy: unknown; org: Org; onClose: () => void }) {
  const toast = useToast();
  const jsonStr = useMemo(() => JSON.stringify({ organization: org, server_policy: policy }, null, 2), [policy, org]);
  const [copied, setCopied] = useState(false);

  const copyJson = () => {
    navigator.clipboard.writeText(jsonStr);
    setCopied(true);
    toast.success('Policy JSON copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 720,
          maxHeight: '85vh',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderBottom: '1px solid var(--border-default)',
            background: 'var(--bg-elevated)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Code size={16} weight="bold" style={{ color: 'var(--accent-primary)' }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
              Server Policy & Entitlement Inspector
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={copyJson}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                color: 'var(--text-primary)',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {copied ? <Check size={12} weight="bold" /> : <Copy size={12} />}
              {copied ? 'Copied' : 'Copy JSON'}
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: 4,
                display: 'flex',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Code body */}
        <div style={{ padding: 16, overflowY: 'auto', flex: 1, background: '#0a0d12' }}>
          <pre
            style={{
              margin: 0,
              fontFamily: 'var(--font-mono)',
              fontSize: 12,
              lineHeight: 1.5,
              color: '#38bdf8',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
            }}
          >
            {jsonStr}
          </pre>
        </div>
      </div>
    </div>
  );
}

// ─── Main Overengineered Component ───────────────────────────────────────────

export function OrgSettingsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const rawTab = searchParams.get('tab') as Tab | null;
  const initialTab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'overview';

  const [tab, setTab] = useState<Tab>(initialTab);
  const [org, setOrg] = useState<Org | null>(null);
  const [stats, setStats] = useState<OrgStats | null>(null);
  const [myRole, setMyRole] = useState<string>('viewer');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);

  const orgId = orgStore.getOrgId();

  const { user } = useAuth();
  const { data: policy } = useOrganizationPolicy(orgId ?? undefined);
  const { activeRoleId, memberships } = useV2Capabilities();
  const { orgs, switchOrg } = useOrgs();

  // Resolve role from all authoritative sources
  const effectiveRole = useMemo(() => {
    if (org?.my_role) return org.my_role.toLowerCase();
    const activeM = memberships.find((m) => m.org_id === orgId && m.status === 'ACTIVE');
    if (activeM?.role_id) return activeM.role_id.replace('role_', '').toLowerCase();
    if (activeRoleId) return activeRoleId.replace('role_', '').toLowerCase();
    if (myRole) return myRole.toLowerCase();
    return 'viewer';
  }, [org?.my_role, memberships, orgId, activeRoleId, myRole]);

  const isOwner = effectiveRole === 'owner' || (Boolean(user?.id) && Boolean(org?.owner_id) && user?.id === org?.owner_id);
  const canManageMembers = isOwner || effectiveRole === 'admin';

  // Compute Governance & Security Posture Score (0-100)
  const healthScore = useMemo(() => {
    if (!org) return 100;
    let score = 50;
    if (org.website) score += 10;
    if (org.description) score += 10;
    if (org.industry) score += 10;
    if (policy && !policy.is_suspended) score += 15;
    if (stats && stats.findings_by_severity?.critical === 0) score += 5;
    return Math.min(score, 100);
  }, [org, policy, stats]);

  // Sync tab with URL query parameter
  useEffect(() => {
    if (rawTab && VALID_TABS.includes(rawTab)) {
      if (rawTab === 'danger' && !isOwner) {
        setTab('overview');
      } else if (rawTab === 'members' && !canManageMembers) {
        setTab('overview');
      } else if (rawTab !== tab) {
        setTab(rawTab);
      }
    }
  }, [rawTab, tab, isOwner, canManageMembers]);

  const handleTabChange = useCallback((newTab: string) => {
    const valid = newTab as Tab;
    if (valid === 'danger' && !isOwner) return;
    if (valid === 'members' && !canManageMembers) return;
    setTab(valid);
    const params = new URLSearchParams(window.location.search);
    params.set('tab', valid);
    router.replace(`/dashboard/org-settings?${params.toString()}`, { scroll: false });
  }, [isOwner, canManageMembers, router]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Don't trigger when user is typing in an input or textarea
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === '?') {
        e.preventDefault();
        setShowShortcutsHelp((prev) => !prev);
        return;
      }

      if (TAB_SHORTCUTS[e.key]) {
        const targetTab = TAB_SHORTCUTS[e.key];
        if (targetTab === 'members' && !canManageMembers) return;
        if (targetTab === 'danger' && !isOwner) return;
        e.preventDefault();
        handleTabChange(targetTab);
        toast.info(`Switched to ${targetTab.toUpperCase()} tab (Shortcut [${e.key}])`);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canManageMembers, handleTabChange, isOwner, toast]);

  const copySlug = () => {
    if (!org) return;
    navigator.clipboard.writeText(org.slug);
    setCopiedSlug(true);
    toast.success(`Copied slug "/${org.slug}"`);
    setTimeout(() => setCopiedSlug(false), 2000);
  };

  const load = useCallback(async () => {
    if (!orgId) {
      setError('No active organization selected.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [d, s] = await Promise.all([
        orgService.getOrg(orgId),
        orgService.getStats(orgId).catch(() => null),
      ]);
      setOrg(d);
      setStats(s);
      setMyRole(d.my_role ?? 'viewer');
    } catch {
      setError('Failed to load organization details. Please refresh.');
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleOrgGone = useCallback(() => {
    window.location.href = '/dashboard';
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 360, gap: 12, color: 'var(--text-muted)', fontSize: 13 }}>
        <Spinner size={20} /> Loading organization workspace…
      </div>
    );
  }

  if (!orgId) {
    return (
      <div className="org-sett-root" style={{ padding: '32px 24px', maxWidth: 640, margin: '0 auto' }}>
        <div
          style={{
            padding: '40px 32px',
            borderRadius: 'var(--radius-lg)',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            textAlign: 'center',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
          }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
              color: 'var(--accent-primary)',
            }}
          >
            <Buildings size={26} weight="duotone" />
          </div>
          <h2 style={{ fontSize: 19, fontWeight: 700, margin: '0 0 8px', color: 'var(--text-primary)' }}>
            Organization Context Required
          </h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 24px', lineHeight: 1.6 }}>
            You are currently viewing your Personal Workspace. To configure organization settings, governance policies, team members, or enterprise subscriptions, switch to an active organization workspace.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            {orgs.length > 0 ? (
              <button
                type="button"
                onClick={() => switchOrg(orgs[0].id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 18px',
                  background: 'var(--accent-primary)',
                  color: 'var(--text-inverse)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 13,
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                <ArrowsLeftRight size={15} weight="bold" />
                Switch to {orgs[0].name}
              </button>
            ) : null}
            <a
              href="/dashboard"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '9px 18px',
                background: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
                borderRadius: 'var(--radius-sm)',
                fontSize: 13,
                fontWeight: 500,
                border: '1px solid var(--border-default)',
                textDecoration: 'none',
              }}
            >
              Back to Dashboard
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (error || !org) {
    return (
      <div className="org-sett-root" style={{ padding: '32px 24px', maxWidth: 640, margin: '0 auto' }}>
        <div
          style={{
            padding: '20px 24px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-card)',
            border: '1px solid var(--sev-high-border)',
            color: 'var(--sev-high-text)',
            fontSize: 13,
          }}
        >
          {error ?? 'Organization not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="org-sett-root" style={{ padding: '32px 24px' }}>
      {/* ── Page Header ──────────────────────────────────────────── */}
      <div style={{ marginBottom: 28, maxWidth: 1120 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <OrgAvatar name={org.name} size={44} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h1 style={{ fontFamily: 'var(--font-sans)', margin: 0, fontSize: 21, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                  {org.name}
                </h1>
                <RoleBadge role={myRole} />
                <PlanBadge plan={org.plan} planName={policy?.plan?.name} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={copySlug}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '1px 6px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-default)',
                    color: 'var(--text-muted)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                    cursor: 'pointer',
                  }}
                  title="Click to copy slug"
                >
                  {copiedSlug ? <Check size={11} style={{ color: '#34d399' }} /> : <Copy size={11} />}
                  /{org.slug}
                </button>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>•</span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Organization Governance & Security Policies
                </span>
              </div>
            </div>
          </div>

          {/* Quick HUD Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {/* Health Score Pill */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 12px',
                borderRadius: 'var(--radius-pill)',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                fontSize: 11,
                fontWeight: 600,
                color: 'var(--text-secondary)',
              }}
              title="Calculated Organization Posture Score"
            >
              <ShieldCheck size={14} weight="fill" style={{ color: healthScore >= 80 ? '#34d399' : '#f59e0b' }} />
              <span>Posture: {healthScore}%</span>
            </div>

            {/* Inspect Policy Button */}
            <button
              type="button"
              onClick={() => setShowPolicyModal(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                color: 'var(--text-primary)',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
              }}
              title="Inspect live RBAC & server policy"
            >
              <Code size={13} />
              Policy JSON
            </button>

            {/* Keyboard shortcut guide */}
            <button
              type="button"
              onClick={() => setShowShortcutsHelp((p) => !p)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '6px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                color: 'var(--text-muted)',
                fontSize: 12,
                cursor: 'pointer',
              }}
              title="View keyboard navigation shortcuts (?)"
            >
              <Keyboard size={14} />
              <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)' }}>[1-5]</span>
            </button>

            {/* Org switcher dropdown */}
            {orgs.length > 1 && (
              <select
                aria-label="Switch organization"
                value={org.id}
                onChange={(e) => switchOrg(e.target.value)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  color: 'var(--text-primary)',
                  fontSize: 12,
                  fontFamily: 'var(--font-sans)',
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.my_role ?? 'member'})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Shortcuts micro-bar */}
        {showShortcutsHelp && (
          <div
            style={{
              marginTop: 12,
              padding: '8px 14px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 11,
              color: 'var(--text-secondary)',
            }}
          >
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <span><kbd style={{ background: 'var(--bg-card)', padding: '2px 5px', borderRadius: 3, border: '1px solid var(--border-default)' }}>1</kbd> Overview</span>
              <span><kbd style={{ background: 'var(--bg-card)', padding: '2px 5px', borderRadius: 3, border: '1px solid var(--border-default)' }}>2</kbd> General</span>
              {canManageMembers && (
                <span><kbd style={{ background: 'var(--bg-card)', padding: '2px 5px', borderRadius: 3, border: '1px solid var(--border-default)' }}>3</kbd> Members</span>
              )}
              <span><kbd style={{ background: 'var(--bg-card)', padding: '2px 5px', borderRadius: 3, border: '1px solid var(--border-default)' }}>4</kbd> Billing</span>
              {isOwner && (
                <span><kbd style={{ background: 'var(--bg-card)', padding: '2px 5px', borderRadius: 3, border: '1px solid var(--border-default)' }}>5</kbd> Danger Zone</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowShortcutsHelp(false)}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={12} />
            </button>
          </div>
        )}
      </div>

      {/* ── Tabbed Workspace Structure ───────────────────────── */}
      <Tabs value={tab} onValueChange={handleTabChange} className="w-full">
        <div className="org-sett-grid" style={{ display: 'grid', gridTemplateColumns: '210px 1fr', gap: 24, maxWidth: 1120 }}>
          <TabsList
            aria-label="Organization Settings Navigation"
            className="org-sett-nav flex flex-col gap-1 w-full bg-transparent border-none p-0 self-start sticky top-5"
          >
            <TabsTrigger value="overview" icon={<SquaresFour size={14} />} className="w-full justify-start py-2.5 px-3">
              Overview
            </TabsTrigger>
            <TabsTrigger value="general" icon={<Gear size={14} />} className="w-full justify-start py-2.5 px-3">
              General
            </TabsTrigger>
            {canManageMembers && (
              <TabsTrigger
                value="members"
                icon={<Users size={14} />}
                badge={stats?.members ? <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 99, background: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>{stats.members}</span> : undefined}
                className="w-full justify-start py-2.5 px-3"
              >
                Members
              </TabsTrigger>
            )}
            <TabsTrigger value="billing" icon={<CreditCard size={14} />} className="w-full justify-start py-2.5 px-3">
              Billing & Quotas
            </TabsTrigger>
            {isOwner && (
              <TabsTrigger value="danger" icon={<Warning size={14} />} className="w-full justify-start py-2.5 px-3 text-rose-400 hover:text-rose-300">
                Danger Zone
              </TabsTrigger>
            )}
          </TabsList>

          <div className="flex flex-col gap-4 min-w-0">
            <TabsContent value="overview">
              <OrgOverviewTab org={org} myRole={myRole} onTabChange={(t) => handleTabChange(t as Tab)} />
            </TabsContent>
            <TabsContent value="general">
              <OrgGeneralTab org={org} myRole={myRole} onUpdated={setOrg} />
            </TabsContent>
            {canManageMembers && (
              <TabsContent value="members">
                <OrgMembersTab org={org} myRole={myRole} />
              </TabsContent>
            )}
            <TabsContent value="billing">
              <OrgBillingTab org={org} myRole={myRole} />
            </TabsContent>
            {isOwner && (
              <TabsContent value="danger">
                <OrgDangerTab org={org} myRole={myRole} onOrgGone={handleOrgGone} />
              </TabsContent>
            )}
          </div>
        </div>
      </Tabs>

      {/* Policy Inspector Modal */}
      {showPolicyModal && (
        <PolicyInspectorModal
          org={org}
          policy={policy}
          onClose={() => setShowPolicyModal(false)}
        />
      )}

      <style>{`
        @media (max-width: 768px) {
          .org-sett-root { padding: 16px 12px !important; }
          .org-sett-grid { grid-template-columns: 1fr !important; gap: 16px !important; }
          .org-sett-nav {
            position: static !important;
            flex-direction: row !important;
            gap: 4px !important;
            padding-bottom: 4px !important;
            border-bottom: 1px solid var(--border-default) !important;
            overflow-x: auto !important;
          }
          .org-sett-nav button {
            flex-shrink: 0 !important;
            width: auto !important;
            padding: 7px 12px !important;
            font-size: 12px !important;
          }
        }
      `}</style>
    </div>
  );
}

export default OrgSettingsPage;
