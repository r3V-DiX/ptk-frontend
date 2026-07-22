// Path: src/features/orgs/hooks/useOrgs.ts

'use client';

import { useState, useEffect, useCallback } from 'react';
import { orgService, type Org } from '../services/org.service';
import { orgStore } from '@/lib/store/orgStore';

interface UseOrgsResult {
  orgs:          Org[];
  activeOrgId:   string | null;
  activeOrg:     Org | null;
  loading:       boolean;
  error:         string | null;
  switchOrg:     (orgId: string) => void;
  refresh:       () => Promise<void>;
}

export function useOrgs(): UseOrgsResult {
  const [orgs,    setOrgs]    = useState<Org[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);
  const [activeOrgId, setActiveOrgId] = useState<string | null>(() => orgStore.getOrgId());

  const fetchOrgs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await orgService.listMyOrgs();
      setOrgs(list);

      // If no org is active yet, default to first in list
      if (!orgStore.getOrgId() && list.length > 0) {
        orgStore.setOrgId(list[0].id);
        setActiveOrgId(list[0].id);
      }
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

  const switchOrg = useCallback((orgId: string) => {
    orgStore.setOrgId(orgId);
    setActiveOrgId(orgId);
    // Full reload so all queries re-fetch with the new X-Org-ID header
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }, []);

  const activeOrg = orgs.find(o => o.id === activeOrgId) ?? null;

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
