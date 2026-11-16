'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { listScans, type Scan } from '@/features/scans/services/scans.service';
import type { ScanStatusResponse } from '@/features/scans/hooks/use-scan-polling';
import { getToolDisplayName } from '@/lib/config/tools';
import { useWebSocket } from '@/contexts/websocket-context';
import { useAuth } from '@/contexts/auth-context';
import { logger } from '@/lib/utils/logger';

import {
  type MiniTrackerScan,
  cleanHost,
  formatDuration,
  getScanType,
  mapRawState,
  deriveElapsed,
  deriveActivity,
  extractProgressPercent,
  transformScan,
} from './tracker-helpers';

export {
  type MiniTrackerScan,
  cleanHost,
  formatDuration,
  getScanType,
  mapRawState,
  deriveElapsed,
  deriveActivity,
  extractProgressPercent,
  transformScan,
};

const STORAGE_KEY_ACTIVE_SCANS = 'ptk-active-scans-cache';

function readCachedScans(): MiniTrackerScan[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY_ACTIVE_SCANS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore
  }
  return [];
}

function writeCachedScans(items: MiniTrackerScan[]) {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(STORAGE_KEY_ACTIVE_SCANS, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function useMiniScanTracker() {
  const pathname = usePathname();
  const { subscribe, isConnected } = useWebSocket();
  const { activeOrgId, isAuthenticated } = useAuth();

  const [scans, setScans] = useState<MiniTrackerScan[]>(readCachedScans);
  const [loading, setLoading] = useState(false);
  const scansRef = useRef<MiniTrackerScan[]>([]);
  scansRef.current = scans;

  // The tracker must be hidden on /dashboard/scans and all nested routes
  const isScansPage = useMemo(() => {
    if (!pathname) return false;
    return pathname === '/dashboard/scans' || pathname.startsWith('/dashboard/scans/');
  }, [pathname]);

  const runningCount = useMemo(() => {
    return scans.filter((s) => s.state === 'running').length;
  }, [scans]);

  // Fetch scans list
  const refreshScans = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const res = await listScans({ limit: 12, offset: 0 });
      const items = res.items || [];
      const transformed = items.map(transformScan);
      setScans(transformed);
      writeCachedScans(transformed);
    } catch (err) {
      logger.warn('[MiniScanTracker] Failed to refresh scans', { err });
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // Initial load & org context switch
  useEffect(() => {
    if (isAuthenticated) {
      refreshScans();
    }
  }, [isAuthenticated, activeOrgId, refreshScans]);

  // Immediately refresh scans whenever navigating to a non-scans page (e.g. from /dashboard/scans to /dashboard/targets)
  useEffect(() => {
    if (isAuthenticated && !isScansPage) {
      refreshScans();
    }
  }, [pathname, isScansPage, isAuthenticated, refreshScans]);

  // WebSocket subscriptions for all active/running scans
  useEffect(() => {
    if (!isConnected) return;

    const running = scans.filter((s) => s.state === 'running');
    if (running.length === 0) return;

    const unsubs: Array<() => void> = [];

    running.forEach((scan) => {
      const unsub = subscribe(`scan:${scan.id}`, (payload: unknown) => {
        if (!payload || typeof payload !== 'object') return;
        const record = payload as Record<string, unknown>;
        const data: Partial<ScanStatusResponse> =
          record.data !== undefined && typeof record.data === 'object'
            ? (record.data as Partial<ScanStatusResponse>)
            : (record as Partial<ScanStatusResponse>);
        const rawStatus = data.status;
        if (!rawStatus) return;

        setScans((prev) => {
          const updated = prev.map((item) => {
            if (item.id !== scan.id) return item;
            const updatedRaw = (rawStatus as string).toLowerCase();
            const updatedState = mapRawState(updatedRaw);
            const resolvedPct = extractProgressPercent(data.progress) ?? (updatedState === 'done' ? 100 : item.pct);
            const updatedElapsed = deriveElapsed(
              data.started_at ?? item.startedAt,
              data.completed_at ?? item.completedAt,
              data.duration_seconds ?? item.durationSeconds,
              updatedState
            );

            let updatedActivity = item.activity;
            if (updatedState === 'done') {
              updatedActivity = `Completed in ${updatedElapsed}`;
            } else if (updatedState === 'failed') {
              updatedActivity = data.error || item.error || 'Connection timeout or execution error';
            } else if (updatedState === 'cancelled') {
              updatedActivity = 'Cancelled by user';
            } else {
              const currentTool = typeof data.progress === 'object' ? data.progress?.current_tool : undefined;
              if (currentTool) {
                updatedActivity = `Testing with ${getToolDisplayName(currentTool)}`;
              }
            }

            return {
              ...item,
              state: updatedState,
              rawStatus: updatedRaw,
              pct: Math.min(100, Math.max(0, resolvedPct)),
              activity: updatedActivity,
              elapsed: updatedElapsed,
              startedAt: data.started_at ?? item.startedAt,
              completedAt: data.completed_at ?? item.completedAt,
              durationSeconds: data.duration_seconds ?? item.durationSeconds,
              error: data.error ?? item.error,
            };
          });
          writeCachedScans(updated);
          return updated;
        });
      });
      unsubs.push(unsub);
    });

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [isConnected, scans, subscribe]);

  // Global event listener for newly started scans elsewhere in the app
  useEffect(() => {
    const handleScanStarted = (e: Event) => {
      const customEvent = e as CustomEvent<{ scan?: Scan; id?: string }>;
      const detail = customEvent.detail;
      if (detail && detail.scan) {
        const transformed = transformScan(detail.scan);
        transformed.state = 'running';
        setScans((prev) => {
          const next = [transformed, ...prev.filter((s) => s.id !== transformed.id)];
          writeCachedScans(next);
          return next;
        });
      }
      refreshScans();
    };

    window.addEventListener('ptk:scan-started', handleScanStarted);
    return () => {
      window.removeEventListener('ptk:scan-started', handleScanStarted);
    };
  }, [refreshScans]);

  // Window focus listener: refresh scan list when user returns to tab
  useEffect(() => {
    const onFocus = () => {
      if (!isScansPage && isAuthenticated) {
        refreshScans();
      }
    };
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
    };
  }, [isScansPage, isAuthenticated, refreshScans]);

  // Polling loop:
  // - If isScansPage: NO POLLING (Scans page owns polling).
  // - When entering a non-scans page: fetch immediately (0ms).
  // - If running scans: poll every 3 seconds.
  // - If idle: poll every 15 seconds.
  useEffect(() => {
    if (isScansPage || !isAuthenticated) return;

    // Immediate execution upon entering non-scans route
    refreshScans();

    const intervalMs = runningCount > 0 ? 3000 : 15000;
    const timer = setInterval(() => {
      refreshScans();
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isScansPage, isAuthenticated, runningCount, refreshScans]);

  // Running elapsed timer tick: every 1s, increment elapsed time for active scans
  useEffect(() => {
    if (runningCount === 0 || isScansPage) return;

    const timer = setInterval(() => {
      setScans((prev) =>
        prev.map((scan) => {
          if (scan.state !== 'running' || !scan.startedAt) return scan;
          const diffSec = Math.max(0, Math.floor((Date.now() - new Date(scan.startedAt).getTime()) / 1000));
          const formatted = formatDuration(diffSec);
          return {
            ...scan,
            elapsed: formatted,
          };
        })
      );
    }, 1000);

    return () => clearInterval(timer);
  }, [runningCount, isScansPage]);

  return {
    scans,
    runningCount,
    isScansPage,
    loading,
    refreshScans,
  };
}
