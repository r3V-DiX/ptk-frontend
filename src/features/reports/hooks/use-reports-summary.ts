/**
 * src/features/reports/hooks/use-reports-summary.ts
 *
 * TanStack Query hook for GET /api/v2/reports/summary (Chunk 3 — Reports
 * Dashboard Redesign frontend data layer). Mirrors use-reports-list.ts's
 * and use-report-status.ts's conventions: org-scoped query keys via
 * sessionStore.getActiveOrgId(), raw query result spread alongside named
 * convenience fields.
 *
 * Every value this hook exposes comes directly from the backend response —
 * nothing here computes totals, severity breakdowns, or trend points from
 * any other data source. The backend is the single source of truth for
 * Reports analytics (see the Chunk 2B report for why: duplicate Report
 * rows per scan make naive client-side aggregation double-count).
 */

import { useQuery } from '@tanstack/react-query';
import { getReportsSummary } from '../services/reports.service';
import type { ReportsSummary, ReportsSummaryRange } from '../types';
import { DEFAULT_REPORTS_SUMMARY_RANGE } from '../types';
import { sessionStore } from '@/lib/store/sessionStore';

export const REPORTS_SUMMARY_QUERY_KEYS = {
  summary: (orgId: string, range: ReportsSummaryRange) =>
    ['reports-summary', orgId, range] as const,
};

export interface UseReportsSummaryOptions {
  enabled?: boolean;
  orgId?: string | null;
}

export function useReportsSummary(
  range: ReportsSummaryRange = DEFAULT_REPORTS_SUMMARY_RANGE,
  options?: UseReportsSummaryOptions
) {
  const effectiveOrgId = options?.orgId !== undefined ? options.orgId : (sessionStore.getActiveOrgId() ?? 'personal');

  const result = useQuery<ReportsSummary, Error>({
    queryKey: REPORTS_SUMMARY_QUERY_KEYS.summary(effectiveOrgId || 'personal', range),
    queryFn: () => getReportsSummary(range),
    enabled: options?.enabled ?? true,
    // Matches the backend's own short Redis cache TTL for this endpoint
    // (~30s) — no point treating the frontend copy as fresher than the
    // data it was actually served from.
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  return {
    ...result,
    summary: result.data,
    isLoading: result.isLoading,
    isRefreshing: result.isFetching && !result.isLoading,
    error: result.error,
    refresh: result.refetch,
  };
}
