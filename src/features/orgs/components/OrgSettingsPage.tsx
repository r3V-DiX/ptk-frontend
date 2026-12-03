'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  SquaresFour,
  Gear,
  Users,
  Warning,
  CreditCard,
  Buildings,
  ArrowsLeftRight,
  Copy,
  Check,
  Code,
  X,
} from '@phosphor-icons/react';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { orgService, type Org, type OrgStats } from '../services/org.service';
import { orgStore } from '@/lib/store/orgStore';
import { useOrgs } from '../hooks/useOrgs';
import { useV2Capabilities } from '@/features/auth/hooks/useV2Permissions';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/contexts/auth-context';
import { OrgHeader } from './OrgHeader';
import { OrgOverviewTab } from './OrgOverviewTab';
import { OrgGeneralTab } from './OrgGeneralTab';
import { OrgMembersTab } from './OrgMembersTab';
import { OrgDangerTab } from './OrgDangerTab';
import { OrgBillingTab } from './OrgBillingTab';

type Tab = 'overview' | 'general' | 'members' | 'billing' | 'danger';

const VALID_TABS: Tab[] = ['overview', 'general', 'members', 'billing', 'danger'];

const TAB_SHORTCUTS: Record<string, Tab> = {
  '1': 'overview',
  '2': 'general',
  '3': 'members',
  '4': 'billing',
  '5': 'danger',
};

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
    <div className="fixed inset-0 z-[var(--z-dialog)] bg-[var(--bg-overlay)] backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className="w-full flex flex-col overflow-hidden max-w-2xl max-h-[85vh] bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl shadow-xl"
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-3 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]"
        >
          <div className="flex items-center gap-2">
            <Code size={16} weight="bold" className="text-[var(--accent-primary)]" />
            <span className="text-xs font-bold text-[var(--text-primary)]">
              Server Policy &amp; Entitlements Inspector
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyJson}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] text-xs font-medium cursor-pointer"
            >
              {copied ? <Check size={12} weight="bold" /> : <Copy size={12} />}
              {copied ? 'Copied' : 'Copy JSON'}
            </button>
            <button
              type="button"
              aria-label="Close policy inspector"
              onClick={onClose}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-1"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Code body */}
        <div className="p-4 overflow-y-auto flex-1 bg-[var(--bg-primary)]">
          <pre className="m-0 font-mono text-xs leading-relaxed text-[var(--accent-primary-text)] whitespace-pre-wrap break-all">
            {jsonStr}
          </pre>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function OrgSettingsPage() {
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
  const [showPolicyModal, setShowPolicyModal] = useState(false);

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
    const url = new URL(window.location.href);
    url.searchParams.set('tab', valid);
    window.history.replaceState(null, '', url.pathname + url.search);
  }, [isOwner, canManageMembers]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;

      if (TAB_SHORTCUTS[e.key]) {
        const targetTab = TAB_SHORTCUTS[e.key];
        if (targetTab === 'members' && !canManageMembers) return;
        if (targetTab === 'danger' && !isOwner) return;
        e.preventDefault();
        handleTabChange(targetTab);
        toast.info(`Switched to ${targetTab.toUpperCase()} tab`);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canManageMembers, handleTabChange, isOwner, toast]);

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
      <SkeletonContainer label="Loading organization workspace" className="org-sett-root space-y-5">
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Skeleton width={44} height={44} radius={10} />
            <div className="space-y-2">
              <Skeleton width={190} height={18} />
              <Skeleton width={140} height={12} />
            </div>
          </div>
          <div className="flex gap-2">
            <Skeleton width={110} height={34} radius={8} />
            <Skeleton width={96} height={34} radius={8} />
          </div>
        </div>
        <div className="org-sett-grid">
          <div className="org-sett-nav p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] space-y-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} width="100%" height={36} radius={8} />
            ))}
          </div>
          <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 space-y-4">
            <Skeleton width={180} height={18} />
            {[0, 1, 2].map((i) => (
              <div key={i} className="space-y-2">
                <Skeleton width={110} height={12} />
                <Skeleton width="100%" height={40} radius={8} />
              </div>
            ))}
          </div>
        </div>
      </SkeletonContainer>
    );
  }

  if (!orgId) {
    return (
      <div className="org-sett-root max-w-xl mx-auto">
        <div className="text-center p-10 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-sm">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[var(--bg-elevated)] text-[var(--accent-primary)] mb-4">
            <Buildings size={24} weight="duotone" />
          </div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] mb-2">
            Organization Context Required
          </h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-6">
            You are currently viewing your Personal Workspace. To configure organization settings, governance policies, team members, or enterprise subscriptions, switch to an active organization workspace.
          </p>
          <div className="flex items-center justify-center flex-wrap gap-3">
            {orgs.length > 0 && (
              <button
                type="button"
                onClick={() => switchOrg(orgs[0].id)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--accent-primary)] text-[var(--text-inverse)] rounded-lg text-xs font-semibold cursor-pointer"
              >
                <ArrowsLeftRight size={14} weight="bold" />
                Switch to {orgs[0].name}
              </button>
            )}
            <a
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)] rounded-lg text-xs font-medium"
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
      <div className="org-sett-root max-w-xl mx-auto">
        <div className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--sev-high-border)] text-xs text-[var(--sev-high-text)]">
          {error ?? 'Organization not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="org-sett-root">
      {/* ── Page Header ──────────────────────────────────────────── */}
      <OrgHeader
        org={org}
        policy={policy}
        myRole={myRole}
        orgs={orgs}
        onSwitchOrg={switchOrg}
        onOpenPolicy={() => setShowPolicyModal(true)}
        canManageMembers={canManageMembers}
        isOwner={isOwner}
      />

      {/* ── Tabbed Workspace Structure ───────────────────────── */}
      <Tabs value={tab} onValueChange={handleTabChange} className="w-full">
        <div className="org-sett-grid">
          {/* Navigation Sidebar */}
          <div className="org-sett-nav flex flex-col gap-3">
            <div className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs">
              <span className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                Workspace Settings
              </span>
              <TabsList
                aria-label="Organization Settings Navigation"
                className="flex flex-col gap-1 w-full bg-transparent border-none p-0"
              >
                <TabsTrigger
                  value="overview"
                  icon={<SquaresFour size={16} />}
                  className="w-full justify-start py-2.5 px-3 text-xs font-semibold rounded-lg"
                >
                  Overview
                </TabsTrigger>

                <TabsTrigger
                  value="general"
                  icon={<Gear size={16} />}
                  className="w-full justify-start py-2.5 px-3 text-xs font-semibold rounded-lg"
                >
                  General
                </TabsTrigger>

                {canManageMembers && (
                  <TabsTrigger
                    value="members"
                    icon={<Users size={16} />}
                    badge={
                      stats?.members ? (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                          {stats.members}
                        </span>
                      ) : undefined
                    }
                    className="w-full justify-start py-2.5 px-3 text-xs font-semibold rounded-lg"
                  >
                    Members
                  </TabsTrigger>
                )}

                <TabsTrigger
                  value="billing"
                  icon={<CreditCard size={16} />}
                  className="w-full justify-start py-2.5 px-3 text-xs font-semibold rounded-lg"
                >
                  Billing &amp; Quotas
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Danger Zone Separation */}
            <div className="p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs">
              <TabsList
                aria-label="Danger Zone Navigation"
                className="flex flex-col w-full bg-transparent border-none p-0"
              >
                <TabsTrigger
                  value="danger"
                  icon={<Warning size={16} />}
                  className="w-full justify-start py-2 px-3 text-xs font-semibold rounded-lg text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical-bg)] border-transparent"
                >
                  Danger Zone
                </TabsTrigger>
              </TabsList>
            </div>
          </div>

          {/* Content Surface */}
          <div className="flex flex-col min-w-0 w-full">
            <TabsContent value="overview">
              <OrgOverviewTab org={org} onTabChange={(t) => handleTabChange(t as Tab)} />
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

            <TabsContent value="danger">
              <OrgDangerTab
                org={org}
                myRole={effectiveRole}
                onOrgGone={handleOrgGone}
                onOrgUpdated={setOrg}
              />
            </TabsContent>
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
    </div>
  );
}

export default OrgSettingsPage;
