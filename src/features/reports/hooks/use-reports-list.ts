/**
 * src/features/reports/hooks/use-reports-list.ts
 *
 * TanStack Query hook for GET /api/v2/reports (Chunk 3 — Reports Dashboard
 * Redesign frontend data layer). Mirrors the conventions already
 * established in this feature's use-report-status.ts: org-scoped query
 * keys via sessionStore.getActiveOrgId(), the raw query result spread
 * alongside named convenience fields.
 *
 * Server-side pagination and filtering only — this hook never fetches more
 * than one page, never slices results client-side, and never re-derives
 * summary/analytics numbers from the list (see reports-list.service.ts's
 * docs on why GET /api/v2/reports/summary is the sole source for those).
 */

import { useQuery } from '@tanstack/react-query';
import { listReports } from '../services/reports.service';
import type { ReportsListQuery, ReportsListResponse } from '../types';
import { DEFAULT_REPORTS_LIST_QUERY } from '../types';
import { sessionStore } from '@/lib/store/sessionStore';
import { useWebSocket } from '@/contexts/websocket-context';

export const REPORTS_LIST_QUERY_KEYS = {
  list: (orgId: string, query: Partial<ReportsListQuery>) =>
    ['reports-list', orgId, query] as const,
};

export interface UseReportsListOptions {
  enabled?: boolean;
  orgId?: string | null;
}

/**
 * `query` is intentionally `Partial<ReportsListQuery>` — callers only need
 * to supply the filters they care about; DEFAULT_REPORTS_LIST_QUERY fills
 * the rest, both here (for the query key) and in listReports() itself (for
 * the actual request), so a caller passing `{}` and one passing
 * `{ limit: 20, offset: 0, sort: 'newest' }` hit the identical cache entry.
 */
export function useReportsList(
  query: Partial<ReportsListQuery> = {},
  options?: UseReportsListOptions
) {
  const { isConnected } = useWebSocket();
  const effectiveOrgId = options?.orgId !== undefined ? options.orgId : (sessionStore.getActiveOrgId() ?? 'personal');
  const resolvedQuery: Partial<ReportsListQuery> = { ...DEFAULT_REPORTS_LIST_QUERY, ...query };

  const result = useQuery<ReportsListResponse, Error>({
    queryKey: REPORTS_LIST_QUERY_KEYS.list(effectiveOrgId || 'personal', resolvedQuery),
    queryFn: () => listReports(resolvedQuery),
    enabled: options?.enabled ?? true,
    staleTime: 5_000,
    refetchOnWindowFocus: false,
    refetchInterval: (query) => {
      // Zero HTTP polling when WebSocket is connected (useReportsRealtime pushes invalidations)
      if (isConnected) return false;

      // Offline fallback: if any report row is currently RUNNING or QUEUED, poll every 3 seconds
      // until it reaches a terminal state (READY, FAILED, BLOCKED).
      const items = query.state.data?.items;
      if (items && items.some((item) => item.latest_status === 'RUNNING' || item.latest_status === 'QUEUED')) {
        return 3_000;
      }
      return false;
    },
  });

  return {
    ...result,
    reports: result.data?.items ?? [],
    pagination: result.data?.pagination ?? {
      total: 0,
      limit: resolvedQuery.limit ?? DEFAULT_REPORTS_LIST_QUERY.limit,
      offset: resolvedQuery.offset ?? DEFAULT_REPORTS_LIST_QUERY.offset,
      has_more: false,
    },
    // isLoading: true only on the very first fetch (no cached data yet) —
    // drives skeleton states. isRefreshing: a fetch is in flight but stale
    // data is already visible (filter/sort change, background refetch) —
    // drives a subtle indicator instead of blanking the table.
    isLoading: result.isLoading,
    isRefreshing: result.isFetching && !result.isLoading,
    error: result.error,
    refresh: result.refetch,
  };
}
