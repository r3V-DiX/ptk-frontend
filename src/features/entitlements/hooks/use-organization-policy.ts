/**
 * src/features/entitlements/hooks/use-organization-policy.ts
 *
 * TanStack Query hooks for server-authoritative organization entitlements,
 * subscription plan policies, live quota tracking, and scanner tool availability.
 * (FE-V2-ENTITLEMENTS-2)
 */

import { useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { entitlementsService } from '../services/entitlements.service';
import type {
  EffectiveOrganizationPolicy,
  EffectiveToolPolicy,
  EnrichedToolDefinition,
  QuotaItem,
  ToolPresentationState,
} from '@/types/entitlements.types';
import { TOOLS } from '@/lib/config/tools';
import { sessionStore } from '@/lib/store/sessionStore';
import { useAuth } from '@/contexts/auth-context';
import { QUOTA_UPDATED_EVENT } from '@/lib/api/client';

export const ENTITLEMENTS_QUERY_KEYS = {
  all: ['organization-entitlements'] as const,
  policy: (orgId: string) => ['organization-policy', orgId] as const,
  entitlements: (orgId: string) => ['organization-entitlements-map', orgId] as const,
};

/**
 * Invalidate all entitlement and quota queries in the cache.
 */
export function invalidateOrganizationPolicy(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ENTITLEMENTS_QUERY_KEYS.all });
  queryClient.invalidateQueries({ queryKey: ['organization-policy'] });
}

/**
 * Hook to retrieve the authoritative effective organization policy.
 * Fail-closed: returns undefined policy and isError=true if fetch fails.
 * When unauthenticated (no bearer token), the query is disabled to avoid 401s.
 */
export function useOrganizationPolicy(orgId?: string | null, options?: { enabled?: boolean }) {
  const queryClient = useQueryClient();
  // If orgId is not provided, fallback to activeOrgId from sessionStore or 'personal'
  const rawOrgId = orgId ?? sessionStore.getActiveOrgId();
  const effectiveOrgId = (rawOrgId && rawOrgId.trim()) ? rawOrgId : 'personal';

  const hasAuthToken = Boolean(sessionStore.getBearerToken());
  const isExplicitlyEnabled = options?.enabled !== undefined ? options.enabled : true;

  const query = useQuery<EffectiveOrganizationPolicy, Error>({
    queryKey: ENTITLEMENTS_QUERY_KEYS.policy(effectiveOrgId),
    queryFn: async () => {
      return entitlementsService.getEffectivePolicy(effectiveOrgId);
    },
    enabled: Boolean(hasAuthToken && effectiveOrgId && effectiveOrgId.trim() && isExplicitlyEnabled),
    staleTime: 15 * 1000,          // 15 seconds for snappy updates
    refetchOnWindowFocus: true,    // Re-verify upon window focus
    retry: 1,
  });

  useEffect(() => {
    const handleQuotaUpdated = () => {
      queryClient.invalidateQueries({ queryKey: ENTITLEMENTS_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: ['organization-policy'] });
    };
    if (typeof window !== 'undefined') {
      window.addEventListener(QUOTA_UPDATED_EVENT, handleQuotaUpdated);
      return () => {
        window.removeEventListener(QUOTA_UPDATED_EVENT, handleQuotaUpdated);
      };
    }
  }, [queryClient]);

  return query;
}

/**
 * Derive enriched scanner tool definitions from the server-authoritative organization policy.
 * Tools are combined with local metadata (display names, configuration fields) while
 * strict availability and lockout reasons are driven entirely by the backend policy.
 * Platform administrators bypass all entitlement locks.
 */
export function useEffectiveTools(orgId?: string | null) {
  const { data: policy, isLoading, isError, error, refetch } = useOrganizationPolicy(orgId);
  let isPlatformAdmin = false;
  try {
    const auth = useAuth();
    isPlatformAdmin = Boolean(auth.isPlatformAdmin || auth.user?.isPlatformAdmin);
  } catch {
    // Outside AuthProvider
  }

  const enrichedTools: EnrichedToolDefinition[] = useMemo(() => {
    // If policy is not yet loaded, map static TOOLS to loading/pending safe defaults
    const policyTools = policy?.tools ?? {};
    const planTier = (policy?.plan?.tier ?? 'free').toLowerCase();
    const isSuspended = policy?.is_suspended ?? false;

    return TOOLS.map((def) => {
      // Platform admins have universal access
      if (isPlatformAdmin) {
        return {
          id: def.id,
          label: def.label,
          displayName: def.displayName,
          desc: def.desc,
          color: def.color,
          configurable: def.configurable,
          allowed: true,
          reason: null,
          presentationState: 'AVAILABLE' as ToolPresentationState,
          stateDescription: 'Available (Platform Admin)',
          rateLimitPerMinute: 600,
          fields: def.fields ?? [],
        };
      }

      const toolPolicy: EffectiveToolPolicy | undefined = policyTools[def.id];

      // If backend explicitly provided policy for this tool
      let allowed = false;
      let reason = toolPolicy?.reason ?? null;
      let rateLimit = toolPolicy?.rate_limit_per_minute ?? 60;
      let presentationState: ToolPresentationState = 'AVAILABLE';
      let stateDescription = 'Available';

      if (isSuspended) {
        allowed = false;
        reason = 'ORG_SUSPENDED';
        presentationState = 'ORG_SUSPENDED';
        stateDescription = 'Organization is suspended';
      } else if (!policy) {
        // Policy loading or unavailable: fail closed (cannot select unverified tools)
        allowed = false;
        presentationState = 'PRO_REQUIRED';
        stateDescription = 'Validating tool availability...';
      } else if (toolPolicy) {
        allowed = toolPolicy.allowed;
        reason = toolPolicy.reason;

        if (allowed) {
          presentationState = 'AVAILABLE';
          stateDescription = 'Available';
        } else if (reason === 'TOOL_DISABLED') {
          presentationState = 'DISABLED';
          stateDescription = 'Disabled by platform administrator';
        } else if (reason === 'TOOL_MAINTENANCE') {
          presentationState = 'MAINTENANCE';
          stateDescription = 'Temporarily under maintenance';
        } else if (reason === 'ENTITLEMENT_REQUIRED') {
          if (planTier === 'free') {
            presentationState = 'PRO_REQUIRED';
            stateDescription = 'Requires Pro plan';
          } else {
            presentationState = 'ENTERPRISE_REQUIRED';
            stateDescription = 'Requires Enterprise plan';
          }
        } else {
          presentationState = 'PRO_REQUIRED';
          stateDescription = 'Unavailable on current plan';
        }
      } else {
        // Tool not present in backend policy map -> default deny
        allowed = false;
        reason = 'ENTITLEMENT_REQUIRED';
        presentationState = 'PRO_REQUIRED';
        stateDescription = 'Unavailable on current plan';
      }

      return {
        id: def.id,
        label: def.label,
        displayName: def.displayName,
        desc: def.desc,
        color: def.color,
        configurable: def.configurable,
        fields: def.fields,
        allowed,
        reason,
        presentationState,
        stateDescription,
        rateLimitPerMinute: rateLimit,
      };
    });
  }, [policy, isPlatformAdmin]);

  const allowedToolIds = useMemo(
    () => enrichedTools.filter((t) => t.allowed).map((t) => t.id),
    [enrichedTools]
  );

  return {
    tools: enrichedTools,
    allowedToolIds,
    policy,
    isLoading: isPlatformAdmin ? false : isLoading,
    isError: isPlatformAdmin ? false : isError,
    error,
    refetch,
  };
}

/**
 * Check whether a specific feature is entitled for the active or given organization.
 * Platform administrators always have all features unlocked.
 */
export function useEntitlement(feature: string, orgId?: string | null) {
  const { data: policy, isLoading, isError } = useOrganizationPolicy(orgId);
  let isPlatformAdmin = false;
  try {
    const auth = useAuth();
    isPlatformAdmin = Boolean(auth.isPlatformAdmin || auth.user?.isPlatformAdmin);
  } catch {
    // Outside AuthProvider
  }

  const isEntitled = useMemo(() => {
    if (isPlatformAdmin) return true;
    if (!policy || !policy.entitlements) return false;
    return Boolean(policy.entitlements[feature]);
  }, [policy, feature, isPlatformAdmin]);

  return {
    isEntitled,
    isLoading: isPlatformAdmin ? false : isLoading,
    isError: isPlatformAdmin ? false : isError,
    plan: policy?.plan,
  };
}

/**
 * Retrieve live quota status for a named quota category.
 */
export function useQuota(quotaKey: string, orgId?: string | null) {
  const { data: policy, isLoading, isError } = useOrganizationPolicy(orgId);
  let isPlatformAdmin = false;
  try {
    const auth = useAuth();
    isPlatformAdmin = Boolean(auth.isPlatformAdmin || auth.user?.isPlatformAdmin);
  } catch {
    // Outside AuthProvider
  }

  const quota: QuotaItem | null = useMemo(() => {
    if (isPlatformAdmin) {
      return {
        limit: null,
        used: 0,
        remaining: 999999,
      } as QuotaItem;
    }
    if (!policy || !policy.quotas) return null;
    return policy.quotas[quotaKey] ?? null;
  }, [policy, quotaKey, isPlatformAdmin]);

  return {
    quota,
    isLoading: isPlatformAdmin ? false : isLoading,
    isError: isPlatformAdmin ? false : isError,
  };
}
