'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { listScans, type Scan } from '@/features/scans/services/scans.service';
import { bulkScansAPI, type BulkScanCreateResponse } from '@/features/bulk-scans/services/bulk-scans.service';
import { useEntitlement } from '@/features/entitlements/hooks/use-organization-policy';
import type { ScanStatusResponse } from '@/features/scans/hooks/use-scan-polling';
import { getToolDisplayName } from '@/lib/config/tools';
import { useWebSocket } from '@/contexts/websocket-context';
import { useAuth } from '@/contexts/auth-context';
import { logger } from '@/lib/utils/logger';

import { useAgentRunTracker } from './use-agent-run-tracker';
import { useRunProgressVersion } from '@/features/ai-pentest/hooks/use-run-progress';
import { withAssessmentProgress } from './agent-run-helpers';
import {
  type MiniTrackerScan,
  type MiniTrackerBulk,
  type MiniTrackerItem,
  type MiniTrackerTarget,
  buildTargetRows,
  compareByCreatedDesc,
  keepProgressMonotonic,
  transformBulk,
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
  type MiniTrackerBulk,
  type MiniTrackerItem,
  type MiniTrackerTarget,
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
const STORAGE_KEY_ACTIVE_BULKS = 'ptk-active-bulk-scans-cache';
const SCANS_LIMIT = 12;
const SCANS_LIMIT_MAX = 100;
const BULKS_LIMIT = 6;
const CHILD_FETCH_LIMIT = 200;
const CURRENT_TARGETS_LIMIT = 3;

export interface BulkTargetsView {
  rows: MiniTrackerTarget[];
  total: number;
  current: string[];
  currentTotal: number;
}

interface DetailScope {
  panelOpen: boolean;
  expandedBulkIds: string[];
}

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

function readCachedBulks(): MiniTrackerBulk[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY_ACTIVE_BULKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore
  }
  return [];
}

function writeCachedBulks(items: MiniTrackerBulk[]) {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(STORAGE_KEY_ACTIVE_BULKS, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function useMiniScanTracker({ panelOpen, expandedBulkIds }: DetailScope) {
  const pathname = usePathname();
  const { subscribe, isConnected } = useWebSocket();
  const { activeOrgId, isAuthenticated } = useAuth();

  const { isEntitled: canBulk, isLoading: bulkEntitlementLoading } = useEntitlement('bulk_scans');

  const [scans, setScans] = useState<MiniTrackerScan[]>(readCachedScans);
  const [bulks, setBulks] = useState<MiniTrackerBulk[]>(readCachedBulks);
  const [bulkTargets, setBulkTargets] = useState<Record<string, BulkTargetsView>>({});
  const [loading, setLoading] = useState(false);
  const bulksRef = useRef<MiniTrackerBulk[]>(bulks);
  const scopeRef = useRef<DetailScope>({ panelOpen, expandedBulkIds });
  const expandedKey = expandedBulkIds.join('|');

  useEffect(() => {
    bulksRef.current = bulks;
    scopeRef.current = { panelOpen, expandedBulkIds };
  });

  // The tracker must be hidden on /dashboard/scans and all nested routes
  const isScansPage = useMemo(() => {
    if (!pathname) return false;
    return pathname === '/dashboard/scans' || pathname.startsWith('/dashboard/scans/');
  }, [pathname]);

  // Scan polling and the scan elapsed timer depend on scans only; assessments have their own hook.
  const scanRunningCount = useMemo(() => {
    return (
      scans.filter((s) => s.state === 'running').length +
      bulks.filter((b) => b.state === 'running').length
    );
  }, [scans, bulks]);

  const { items: agentRuns, runningCount: agentRunningCount } = useAgentRunTracker({
    pathname,
    enabled: isAuthenticated && !isScansPage,
    workspaceKey: activeOrgId,
  });

  const runningCount = scanRunningCount + agentRunningCount;

  // An AI Pentest assessment also opens a plain scan row whose own progress is never updated (it stays at 0%).
  // That row shows the assessment's canonical progress, the same value the run page ring shows.
  const progressVersion = useRunProgressVersion();
  const items = useMemo<MiniTrackerItem[]>(() => {
    return [...scans.map(withAssessmentProgress), ...bulks, ...agentRuns].sort(compareByCreatedDesc);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- progressVersion is the store's change signal
  }, [scans, bulks, agentRuns, progressVersion]);

  // Fetch the live target list (and current targets) for bulk scans that are running or expanded
  const loadBulkTargets = useCallback(async (list: MiniTrackerBulk[]) => {
    const { panelOpen: open, expandedBulkIds: expandedIds } = scopeRef.current;
    if (!open) return;
    const wanted = list.filter((b) => b.state === 'running' || expandedIds.includes(b.id));
    if (wanted.length === 0) return;

    const results = await Promise.all(
      wanted.map(async (bulk) => {
        const expanded = expandedIds.includes(bulk.id);
        try {
          const res = await bulkScansAPI.getScans(
            bulk.id,
            expanded
              ? { limit: CHILD_FETCH_LIMIT }
              : { status: 'running', limit: CURRENT_TARGETS_LIMIT }
          );
          const current = res.items
            .filter((c) => c.status.toLowerCase() === 'running')
            .map((c) => cleanHost(c.target));
          const view: BulkTargetsView = {
            ...(expanded ? buildTargetRows(res.items, bulk.pendingTargets) : { rows: [], total: 0 }),
            current,
            currentTotal: expanded ? current.length : res.total,
          };
          return [bulk.id, view] as const;
        } catch (err) {
          logger.warn('[MiniScanTracker] Failed to load bulk targets', { bulkId: bulk.id, err });
          return null;
        }
      })
    );

    setBulkTargets((prev) => {
      const next = { ...prev };
      for (const entry of results) {
        if (entry) next[entry[0]] = entry[1];
      }
      return next;
    });
  }, []);

  // Fetch scans list
  const refreshScans = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const childBudget = bulksRef.current
        .filter((b) => b.state === 'running')
        .reduce((sum, b) => sum + b.targetCount, 0);
      const fetchBulks = async (): Promise<MiniTrackerBulk[] | null> => {
        if (!canBulk) return bulkEntitlementLoading ? null : [];
        try {
          const res = await bulkScansAPI.list({ limit: BULKS_LIMIT, offset: 0 });
          const previous = new Map(bulksRef.current.map((b) => [b.id, b]));
          return res.items.map((b) => keepProgressMonotonic(transformBulk(b), previous.get(b.id)));
        } catch (err) {
          logger.warn('[MiniScanTracker] Failed to refresh bulk scans', { err });
          return null;
        }
      };

      const [res, nextBulks] = await Promise.all([
        listScans({ limit: Math.min(SCANS_LIMIT_MAX, SCANS_LIMIT + childBudget), offset: 0 }),
        fetchBulks(),
      ]);
      // Bulk child scans are tracked under their bulk item, never as separate rows
      const transformed = (res.items || []).filter((s) => !s.bulk_scan_id).map(transformScan);
      setScans(transformed);
      writeCachedScans(transformed);
      if (nextBulks) {
        setBulks(nextBulks);
        writeCachedBulks(nextBulks);
        await loadBulkTargets(nextBulks);
      }
    } catch (err) {
      logger.warn('[MiniScanTracker] Failed to refresh scans', { err });
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, canBulk, bulkEntitlementLoading, loadBulkTargets]);

  // Initial load & org context switch
  useEffect(() => {
    if (isAuthenticated) {
      refreshScans();
    }
  }, [isAuthenticated, activeOrgId, refreshScans]);

  // Immediately refresh scans whenever navigating to a non-scans page (e.g. from /dashboard/scans to /dashboard/targets),
  // and when the panel opens or a bulk item is expanded so its target details load right away
  useEffect(() => {
    if (isAuthenticated && !isScansPage) {
      refreshScans();
    }
  }, [pathname, isScansPage, isAuthenticated, refreshScans, panelOpen, expandedKey]);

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

    const handleBulkScanStarted = (e: Event) => {
      const bulk = (e as CustomEvent<{ bulk?: BulkScanCreateResponse }>).detail?.bulk;
      const id = bulk?.bulk_scan_id ?? bulk?.id;
      if (bulk && id) {
        const created = transformBulk({
          id,
          status: bulk.status,
          total_targets: bulk.total_targets,
          completed_targets: 0,
          failed_targets: 0,
          tools: bulk.tools,
          created_at: bulk.created_at,
        });
        setBulks((prev) => {
          const next = [created, ...prev.filter((b) => b.id !== created.id)];
          writeCachedBulks(next);
          return next;
        });
      }
      refreshScans();
    };

    window.addEventListener('ptk:scan-started', handleScanStarted);
    window.addEventListener('ptk:bulk-scan-started', handleBulkScanStarted);
    return () => {
      window.removeEventListener('ptk:scan-started', handleScanStarted);
      window.removeEventListener('ptk:bulk-scan-started', handleBulkScanStarted);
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

    const intervalMs = scanRunningCount > 0 ? 3000 : 15000;
    const timer = setInterval(() => {
      refreshScans();
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isScansPage, isAuthenticated, scanRunningCount, refreshScans]);

  // Running elapsed timer tick: every 1s, increment elapsed time for active scans
  useEffect(() => {
    if (scanRunningCount === 0 || isScansPage) return;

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
      setBulks((prev) =>
        prev.map((bulk) => {
          if (bulk.state !== 'running' || !bulk.startedAt) return bulk;
          const diffSec = Math.max(0, Math.floor((Date.now() - new Date(bulk.startedAt).getTime()) / 1000));
          return { ...bulk, elapsed: formatDuration(diffSec) };
        })
      );
    }, 1000);

    return () => clearInterval(timer);
  }, [scanRunningCount, isScansPage]);

  return {
    items,
    bulkTargets,
    runningCount,
    scanRunningCount,
    isScansPage,
    loading,
    refreshScans,
  };
}
