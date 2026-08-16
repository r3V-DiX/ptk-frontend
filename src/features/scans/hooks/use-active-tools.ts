/**
 * src/features/scans/hooks/use-active-tools.ts
 *
 * Authoritative scanner tools resolver bound to server-side organization policy (FE-V2-ENTITLEMENTS-2).
 * Replaces legacy /api/v1/tools dependency with organization-level policy.
 */

import { useEffectiveTools } from '@/features/entitlements/hooks/use-organization-policy';
import type { EnrichedToolDefinition } from '@/types/entitlements.types';

export interface UseActiveToolsResult {
  tools: EnrichedToolDefinition[];
  allowedToolIds: string[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * Hook to retrieve effective scanner tools for the current active organization.
 * Combines UI definitions with server-authoritative tool policy permissions.
 */
export function useActiveTools(orgId?: string | null): UseActiveToolsResult {
  const { tools, allowedToolIds, isLoading, isError, error, refetch } = useEffectiveTools(orgId);

  return {
    tools,
    allowedToolIds,
    loading: isLoading,
    error: isError ? (error?.message ?? 'Failed to load tool policies') : null,
    refetch,
  };
}

export function invalidateActiveToolsCache() {
  // TanStack Query invalidation replaces manual module caching
}