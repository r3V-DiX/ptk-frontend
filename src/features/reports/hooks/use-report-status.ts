/**
 * src/features/reports/hooks/use-report-status.ts
 *
 * TanStack Query hook for polling V2 asynchronous report lifecycle status.
 * (FE-V2-REPORTS-1)
 */

import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getReportStatus } from '../services/reports.service';
import type { ReportStatusData } from '../types';
import { sessionStore } from '@/lib/store/sessionStore';

export const REPORT_QUERY_KEYS = {
  status: (orgId: string, scanId: string) => ['report-status', orgId, scanId] as const,
};

export interface UseReportStatusOptions {
  enabled?: boolean;
  refetchIntervalMs?: number;
}

export function useReportStatus(
  scanId: string | undefined | null,
  orgId?: string | null,
  options?: UseReportStatusOptions
) {
  const queryClient = useQueryClient();
  const effectiveOrgId = (orgId ?? sessionStore.getActiveOrgId()) || '';
  const pollInterval = options?.refetchIntervalMs ?? 2500;
  const previousStatusRef = useRef<string | null>(null);

  const query = useQuery<ReportStatusData, Error>({
    queryKey: REPORT_QUERY_KEYS.status(effectiveOrgId, scanId ?? ''),
    queryFn: async () => {
      if (!scanId) {
        throw new Error('Scan ID is required to fetch report status');
      }
      return getReportStatus(scanId);
    },
    enabled: Boolean(
      (options?.enabled ?? true) &&
        scanId &&
        scanId.trim() &&
        effectiveOrgId &&
        effectiveOrgId.trim()
    ),
    refetchInterval: (queryState) => {
      const data = queryState.state.data;
      if (!data) return pollInterval;
      // Poll exclusively while in active processing states
      if (data.status === 'QUEUED' || data.status === 'RUNNING') {
        return pollInterval;
      }
      // Stop polling on terminal states (READY, FAILED, BLOCKED, NONE)
      return false;
    },
    staleTime: 1000,
    refetchOnWindowFocus: false,
    retry: (failureCount, error) => {
      // Do not retry on 401/403 client policy failures
      const msg = error.message || '';
      if (msg.includes('403') || msg.includes('401') || msg.includes('404')) {
        return false;
      }
      return failureCount < 2;
    },
  });

  const currentStatus = query.data?.status;

  // React to status transitions to READY
  useEffect(() => {
    if (
      currentStatus === 'READY' &&
      previousStatusRef.current &&
      previousStatusRef.current !== 'READY'
    ) {
      if (scanId) {
        queryClient.invalidateQueries({ queryKey: ['scan', scanId] });
      }
      queryClient.invalidateQueries({ queryKey: ['scans'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.invalidateQueries({ queryKey: ['reports-list'] });
      queryClient.invalidateQueries({ queryKey: ['reports-summary'] });
    }
    previousStatusRef.current = currentStatus ?? null;
  }, [currentStatus, scanId, queryClient]);

  const isQueued = currentStatus === 'QUEUED';
  const isRunning = currentStatus === 'RUNNING';
  const isReady = currentStatus === 'READY';
  const isFailed = currentStatus === 'FAILED';
  const isBlocked = currentStatus === 'BLOCKED';
  const isProcessing = isQueued || isRunning;

  return {
    ...query,
    statusData: query.data,
    reportStatus: currentStatus ?? 'NONE',
    isQueued,
    isRunning,
    isReady,
    isFailed,
    isBlocked,
    isProcessing,
    hasReport: query.data?.has_report ?? false,
    reportUrl: query.data?.report_url ?? null,
    reportGeneratedAt: query.data?.report_generated_at ?? null,
    isStale: query.data?.findings_modified_after_report ?? false,
  };
}
