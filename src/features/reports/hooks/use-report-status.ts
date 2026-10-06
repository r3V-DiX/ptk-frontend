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
import { useWebSocket } from '@/contexts/websocket-context';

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
  const { isConnected, subscribe } = useWebSocket();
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
      const isProcessing = data?.status === 'QUEUED' || data?.status === 'RUNNING';

      // Zero polling when idle or in terminal states (READY, FAILED, BLOCKED, NONE)
      if (!isProcessing) return false;

      // When WebSocket is connected, push events drive invalidation instantly.
      // A gentle 10s safety fallback while active guarantees it never hangs on dropped packets.
      if (isConnected) return 10_000;

      // Offline fallback: poll actively at pollInterval (2500ms)
      return pollInterval;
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

  // Real-time WebSocket lifecycle subscription for active report generation
  useEffect(() => {
    if (!isConnected || !scanId) return;

    const handlePayload = (payload: any) => {
      const data = payload?.data || payload;
      const eventType = data?.event || data?.type;
      const targetScanId = data?.scan_id || data?.scanId || data?.id;

      if (
        (eventType === 'report:status_changed' ||
          eventType === 'report:ready' ||
          eventType === 'report:failed') &&
        (!targetScanId || targetScanId === scanId)
      ) {
        queryClient.invalidateQueries({
          queryKey: REPORT_QUERY_KEYS.status(effectiveOrgId, scanId),
        });
      }
    };

    const unsubScan = subscribe(`scan:${scanId}`, handlePayload);
    const unsubOrg = effectiveOrgId ? subscribe(`org:${effectiveOrgId}`, handlePayload) : () => {};

    return () => {
      unsubScan();
      unsubOrg();
    };
  }, [isConnected, scanId, effectiveOrgId, subscribe, queryClient]);

  // Reconnect Resynchronization
  const wasConnectedRef = useRef(isConnected);
  useEffect(() => {
    if (!wasConnectedRef.current && isConnected && scanId) {
      queryClient.invalidateQueries({
        queryKey: REPORT_QUERY_KEYS.status(effectiveOrgId, scanId),
      });
    }
    wasConnectedRef.current = isConnected;
  }, [isConnected, scanId, effectiveOrgId, queryClient]);

  // Tab visibility wake-up: re-sync if returning to tab while job was processing
  useEffect(() => {
    const handleVisibility = () => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState === 'visible' &&
        scanId &&
        (currentStatus === 'QUEUED' || currentStatus === 'RUNNING')
      ) {
        queryClient.invalidateQueries({
          queryKey: REPORT_QUERY_KEYS.status(effectiveOrgId, scanId),
        });
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
      return () => document.removeEventListener('visibilitychange', handleVisibility);
    }
  }, [scanId, effectiveOrgId, currentStatus, queryClient]);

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
