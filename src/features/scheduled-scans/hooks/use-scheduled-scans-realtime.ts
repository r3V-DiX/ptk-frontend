// Path: src/features/scheduled-scans/hooks/use-scheduled-scans-realtime.ts
'use client';

import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWebSocket } from '@/contexts/websocket-context';
import { useAuth } from '@/contexts/auth-context';
import { scheduledScanKeys } from './use-scheduled-scans';

export interface SchedulerRealtimeEvent {
  event: string;
  schedule_id: string;
  org_id?: string;
  user_id?: string;
  scan_id?: string;
  timestamp: string;
  detail?: Record<string, unknown>;
}

/**
 * Real-time WebSocket hook that synchronizes scheduled scan state across fleet and detail views.
 * Listens to org:{org_id}:scheduler and sched:{schedule_id} channels and invalidates React Query caches.
 */
export function useScheduledScansRealtime(
  scheduleId?: string | null,
  onEvent?: (event: SchedulerRealtimeEvent) => void
) {
  const queryClient = useQueryClient();
  const { subscribe, isConnected } = useWebSocket();
  const { activeOrgId } = useAuth();
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (!isConnected) return;

    const handleEvent = (data: any) => {
      try {
        const payload: SchedulerRealtimeEvent = typeof data === 'string' ? JSON.parse(data) : data;
        if (!payload || !payload.event) return;

        if (onEventRef.current) {
          try {
            onEventRef.current(payload);
          } catch (callbackErr) {
            console.debug('[WS Scheduler] onEvent callback error:', callbackErr);
          }
        }

        // Debounce cache invalidations to avoid spamming the backend during high-frequency polling
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }

        debounceTimerRef.current = setTimeout(() => {
          queryClient.invalidateQueries({ queryKey: scheduledScanKeys.lists() });

          const targetScheduleId = payload.schedule_id || scheduleId;
          if (targetScheduleId) {
            if (payload.event === 'schedule_deleted') {
              queryClient.removeQueries({ queryKey: scheduledScanKeys.detail(targetScheduleId) });
              queryClient.removeQueries({ queryKey: scheduledScanKeys.history(targetScheduleId) });
            } else {
              queryClient.invalidateQueries({ queryKey: scheduledScanKeys.detail(targetScheduleId) });
              queryClient.invalidateQueries({ queryKey: scheduledScanKeys.history(targetScheduleId) });
            }
          }
        }, 300);
      } catch (err) {
        console.debug('[WS Scheduler] Error processing realtime frame:', err);
      }
    };

    const unsubs: (() => void)[] = [];

    // 1. Subscribe to organization fleet channel if org context is present
    if (activeOrgId) {
      unsubs.push(subscribe(`org:${activeOrgId}:scheduler`, handleEvent));
    }

    // 2. Subscribe to targeted schedule channel if scheduleId is provided
    if (scheduleId) {
      unsubs.push(subscribe(`sched:${scheduleId}`, handleEvent));
    }

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      unsubs.forEach((unsub) => unsub());
    };
  }, [isConnected, activeOrgId, scheduleId, queryClient, subscribe]);
}
