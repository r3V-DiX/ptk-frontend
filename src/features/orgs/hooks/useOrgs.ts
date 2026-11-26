// Path: src/features/orgs/hooks/useOrgs.ts

'use client';

import { useState, useEffect, useCallback } from 'react';
import { orgService, type Org } from '../services/org.service';
import { orgStore } from '@/lib/store/orgStore';
import { sessionStore } from '@/lib/store/sessionStore';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { startContextSwitch } from '@/components/shell/ContextSwitchOverlay';
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';

/** Destination identity supplied by callers that know it is fresher than `orgs`
 *  (e.g. an org created a moment ago, not yet in the cached list). */
export interface SwitchOrgHint {
  name: string;
  logoUrl?: string | null;
}

interface UseOrgsResult {
  orgs:          Org[];
  activeOrgId:   string | null;
  activeOrg:     Org | null;
  loading:       boolean;
  error:         string | null;
  switchOrg:     (orgId: string | null, hint?: SwitchOrgHint) => Promise<void>;
  refresh:       () => Promise<void>;
}

export function useOrgs(): UseOrgsResult {
  const { user } = useAuth();
  const [orgs,    setOrgs]    = useState<Org[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);
  const [activeOrgId, setActiveOrgId] = useState<string | null>(() => sessionStore.getActiveOrgId());

  const fetchOrgs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await orgService.listV2Orgs();
      setOrgs(list);
      setActiveOrgId(sessionStore.getActiveOrgId());
    } catch (e: unknown) {
      const msg = (e as { message?: string })?.message ?? 'Failed to load organizations';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrgs();
  }, [fetchOrgs]);

  const activeOrg = orgs.find(o => o.id === activeOrgId) ?? null;

  const switchOrg = useCallback(async (orgId: string | null, hint?: SwitchOrgHint) => {
    const identityId = sessionStore.getIdentityId();
    // Personal identity (profile photo / full name) for the Personal side of
    // the handoff. Absent identity falls back to the generic Home glyph.
    const personalName = getFullName(user).trim();
    const personal = {
      name: 'Personal Workspace',
      logoUrl: user?.profileImage ?? null,
      avatarName: personalName || undefined,
      kind: 'personal' as const,
    };
    // Start the visual transition immediately; it runs in parallel with the
    // API call below and resolves once the overlay is fully visible.
    // Destination identity: caller hint (fresh) > cached list.
    const target = orgId === null ? null : orgs.find((o) => o.id === orgId);
    const transition = startContextSwitch(
      orgId === null
        ? { ...personal, from: activeOrg ? { name: activeOrg.name, logoUrl: activeOrg.logo_url, kind: 'org' } : null }
        : {
            name: hint?.name ?? target?.name ?? 'Organization',
            logoUrl: hint ? hint.logoUrl : target?.logo_url,
            kind: 'org',
            from: activeOrg
              ? { name: activeOrg.name, logoUrl: activeOrg.logo_url, kind: 'org' }
              : personal,
          },
    );
    if (orgId === null) {
      // Switch back to Personal Workspace context
      sessionStore.applyContext({
        active_org_id: null,
        active_workspace_id: null,
      });
      orgStore.setOrgId(null);
      orgStore.setWorkspaceId(null);
    } else if (identityId) {
      try {
        const ctx = await authServiceV2.selectV2Organization({
          identity_id: identityId,
          org_id: orgId,
          remembered_workspace_id: null,
        });
        sessionStore.applyContext({
          active_org_id: ctx.active_org_id ?? orgId,
          active_workspace_id: ctx.active_workspace_id ?? null,
        });
      } catch {
        sessionStore.applyContext({
          active_org_id: orgId,
          active_workspace_id: null,
        });
      }
      orgStore.setOrgId(orgId);
    }
    setActiveOrgId(orgId);
    await transition;
    if (typeof window !== 'undefined') {
      if (orgId === null && window.location.pathname.startsWith('/dashboard/org-settings')) {
        window.location.href = '/dashboard';
      } else {
        window.location.reload();
      }
    }
  }, [orgs, activeOrg, user]);

  return {
    orgs,
    activeOrgId,
    activeOrg,
    loading,
    error,
    switchOrg,
    refresh: fetchOrgs,
  };
}

export default useOrgs;
