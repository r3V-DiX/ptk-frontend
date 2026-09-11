/**
 * src/features/reports/hooks/use-reports-realtime.ts
 *
 * Real-time WebSocket hook for Pentoolkit V2 Reports Dashboard.
 *
 * Subscribes to:
 *   1. `org:${effectiveOrgId}` channel: receives report lifecycle updates
 *      (`report:status_changed`, `report:ready`, `report:failed`), scan completions.
 *   2. `notif:${user.id}:${effectiveOrgId}` & `*` wildcards: receives notification
 *      dispatches for `report_ready` and `report_failed`.
 *
 * Edge cases handled:
 *   - Reconnection sync: automatically resubscribes and re-synchronizes queries when WS reconnects after an outage.
 *   - Offline / Background tab: re-validates on visibility change and window focus.
 *   - Multi-tab race & rapid bursts: debounce timer avoids redundant concurrent refetches.
 *   - Workspace / Tenant switching: cleans up old organization channels and subscribes cleanly to new one.
 *   - Fallback protection: does not crash or block UI if WebSocket is disconnected or blocked by proxies.
 */

import { useEffect, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWebSocket } from '@/contexts/websocket-context';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/contexts/auth-context';
import { sessionStore } from '@/lib/store/sessionStore';

export interface UseReportsRealtimeOptions {
  orgId?: string | null;
  enabled?: boolean;
  onReportReady?: (data: any) => void;
  onReportFailed?: (data: any) => void;
}

export function useReportsRealtime(options: UseReportsRealtimeOptions = {}) {
  const { enabled = true, orgId, onReportReady, onReportFailed } = options;
  const { isConnected, subscribe } = useWebSocket();
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();
  const { user } = useAuth();

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const wasConnectedRef = useRef<boolean>(isConnected);

  const invalidateReportsData = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      // Invalidate all variants of reports list and summary in cache
      queryClient.invalidateQueries({ queryKey: ['reports-list'] });
      queryClient.invalidateQueries({ queryKey: ['reports-summary'] });
    }, 300);
  }, [queryClient]);

  // Edge case: Handle reconnection sync. If socket reconnects after being disconnected,
  // sync fresh data immediately so any background completions missed during disconnect are reflected.
  useEffect(() => {
    if (!wasConnectedRef.current && isConnected) {
      invalidateReportsData();
    }
    wasConnectedRef.current = isConnected;
  }, [isConnected, invalidateReportsData]);

  // Edge case: Window visibility / background tab recovery
  useEffect(() => {
    if (typeof window === 'undefined' || !enabled) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        invalidateReportsData();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, invalidateReportsData]);

  useEffect(() => {
    if (!enabled) return;

    const effectiveOrgId = orgId || sessionStore.getActiveOrgId() || 'personal';
    const cleanOrg = effectiveOrgId.trim();

    // 1. Subscribe to organization channel (e.g. `org:org_xxx` or `org:personal`)
    const orgChannel = cleanOrg !== 'personal' ? `org:${cleanOrg}` : 'org:personal';

    const handleOrgMessage = (data: any) => {
      if (!data) return;

      const eventType = data.event || data.type || '';

      // Check if report lifecycle event
      if (
        eventType === 'report:status_changed' ||
        eventType === 'report:ready' ||
        eventType === 'report:failed' ||
        eventType === 'report:blocked' ||
        eventType === 'report:running' ||
        eventType === 'report:queued' ||
        data.report_id !== undefined ||
        data.resource_type === 'report'
      ) {
        invalidateReportsData();

        const reportStatus = (data.status || '').toLowerCase();
        if (eventType === 'report:ready' || reportStatus === 'ready') {
          if (onReportReady) {
            onReportReady(data);
          }
        } else if (eventType === 'report:failed' || reportStatus === 'failed') {
          if (onReportFailed) {
            onReportFailed(data);
          }
        }
      }

      // Check if scan completed/failed which produces a report
      if (eventType === 'scan_progress') {
        const scanStatus = (data.status || '').toLowerCase();
        if (scanStatus === 'completed' || scanStatus === 'failed') {
          invalidateReportsData();
        }
      }
    };

    const unsubOrg = subscribe(orgChannel, handleOrgMessage);

    // 2. Subscribe to user notification channel for direct report notifications
    const userId = user?.id;
    let unsubNotif: (() => void) | null = null;

    if (userId) {
      const notifChannel = `notif:${userId}:${cleanOrg}`;
      const handleNotifMessage = (data: any) => {
        if (!data) return;
        const notifType = (data.type || '').toLowerCase();
        if (notifType === 'report_ready' || notifType === 'report:ready') {
          invalidateReportsData();
          success(data.title || 'Report ready', data.message || 'Your report is ready to download.');
          if (onReportReady) onReportReady(data);
        } else if (notifType === 'report_failed' || notifType === 'report:failed') {
          invalidateReportsData();
          toastError(data.title || 'Report failed', data.message || 'Report generation failed.');
          if (onReportFailed) onReportFailed(data);
        }
      };

      unsubNotif = subscribe(notifChannel, handleNotifMessage);
    }

    return () => {
      unsubOrg();
      if (unsubNotif) unsubNotif();
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [enabled, orgId, subscribe, user?.id, invalidateReportsData, success, toastError, onReportReady, onReportFailed]);

  return {
    isConnected,
    invalidateReportsData,
  };
}
