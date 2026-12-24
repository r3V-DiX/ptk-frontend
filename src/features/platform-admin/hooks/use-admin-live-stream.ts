// Path: src/features/platform-admin/hooks/use-admin-live-stream.ts
// Authoritative Real-Time WebSocket Streaming Hooks for Platform Admin (FE-V2-ADMIN-WS-STREAM)

'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWebSocket } from '@/contexts/websocket-context';
import { platformAdminKeys } from './use-platform-admin';
import type {
  PlatformScanItem,
  PlatformHealth,
  PaginatedResult,
  PlatformAnnouncement,
  RunnerTestResult,
  PlatformRunnersHealth,
} from '../types';

/**
 * Helper hook for reconnect and tab visibility resynchronization.
 * In real-time dashboards with paused polling, when the WebSocket connection
 * reconnects after an outage or the tab becomes visible after background sleep,
 * triggers query cache invalidations to catch up on missed server events.
 */
function useReconnectAndVisibilitySync(isConnected: boolean, onSync: () => void) {
  const wasConnectedRef = useRef(isConnected);

  useEffect(() => {
    if (!wasConnectedRef.current && isConnected) {
      onSync();
    }
    wasConnectedRef.current = isConnected;
  }, [isConnected, onSync]);

  useEffect(() => {
    const handleVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible' && isConnected) {
        onSync();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
      return () => document.removeEventListener('visibilitychange', handleVisibility);
    }
  }, [isConnected, onSync]);
}

export interface ScanProgressFrame {
  event?: string;
  scan_id?: string;
  id?: string;
  status?: string;
  progress_percent?: number;
  percent?: number;
  current_tool?: string;
  completed_tools?: number;
  total_tools?: number;
  findings_count?: number;
  duration_seconds?: number;
  target?: string;
  user_id?: string;
  org_id?: string;
  tools?: string[];
  started_at?: string;
  completed_at?: string;
  created_at?: string;
  timestamp?: string;
  [key: string]: unknown;
}

export interface HealthUpdateFrame {
  event?: string;
  data?: PlatformHealth;
  [key: string]: unknown;
}

/**
 * Hook to stream cluster-wide scan lifecycle events over WebSocket (`admin:fleet:scans`).
 * Dynamically updates TanStack Query scan caches (`platformAdminKeys.scans(...)`) in real-time.
 */
export function useAdminLiveScans() {
  const { isConnected, subscribe } = useWebSocket();
  const queryClient = useQueryClient();
  const [lastEventAt, setLastEventAt] = useState<Date | null>(null);

  useEffect(() => {
    if (!isConnected) return;

    const unsubscribe = subscribe('admin:fleet:scans', (message: unknown) => {
      if (!message || typeof message !== 'object') return;
      const frame = message as ScanProgressFrame;
      const scanId = frame.scan_id || frame.id;
      if (!scanId) return;

      setLastEventAt(new Date());

      // Optimistically update all matching platformAdminKeys.scans queries in TanStack cache
      const scanQueries = queryClient.getQueryCache().findAll({ queryKey: ['platform-admin', 'scans'] });

      for (const query of scanQueries) {
        const queryKey = query.queryKey;
        const params = (queryKey[2] || {}) as Record<string, unknown>;
        const filterStatus = typeof params.status === 'string' ? params.status.toLowerCase() : undefined;
        const searchParam = typeof params.search === 'string' ? params.search.toLowerCase() : undefined;
        const offset = typeof params.offset === 'number' ? params.offset : 0;

        queryClient.setQueryData<PaginatedResult<PlatformScanItem>>(queryKey, (oldData) => {
          if (!oldData || !Array.isArray(oldData.items)) return oldData;

          const existingIndex = oldData.items.findIndex((item: PlatformScanItem) => item.id === scanId);

          if (existingIndex >= 0) {
            const currentItem = oldData.items[existingIndex];
            const newStatus = (frame.status || currentItem.status).toLowerCase();

            // If the query has a status filter and the updated status no longer matches, remove from this page view
            if (filterStatus && filterStatus !== 'all' && newStatus !== filterStatus) {
              const filteredItems = oldData.items.filter((item: PlatformScanItem) => item.id !== scanId);
              return {
                ...oldData,
                total: Math.max(0, oldData.total - 1),
                items: filteredItems,
              };
            }

            // Update existing scan record in-place
            const updatedItem: PlatformScanItem = {
              ...currentItem,
              ...(frame.status ? { status: frame.status } : {}),
              ...(typeof frame.findings_count === 'number' ? { findings_count: frame.findings_count } : {}),
              ...(typeof frame.duration_seconds === 'number' ? { duration_seconds: frame.duration_seconds } : {}),
              ...(frame.completed_at ? { completed_at: frame.completed_at } : {}),
              ...(frame.started_at ? { started_at: frame.started_at } : {}),
            };

            const newItems = [...oldData.items];
            newItems[existingIndex] = updatedItem;
            return {
              ...oldData,
              items: newItems,
            };
          }

          // If it's a newly queued scan, prepend ONLY on page 0 (offset === 0)
          // and only if it matches any active search or status filter
          if (offset === 0 && (frame.event === 'scan_queued' || frame.status === 'queued')) {
            if (filterStatus && filterStatus !== 'all' && filterStatus !== 'queued') {
              return oldData;
            }
            if (searchParam && frame.target && !frame.target.toLowerCase().includes(searchParam) && !scanId.toLowerCase().includes(searchParam)) {
              return oldData;
            }

            const newItem: PlatformScanItem = {
              id: scanId,
              user_id: frame.user_id || '',
              org_id: frame.org_id || null,
              target: frame.target || 'Target Pending',
              status: frame.status || 'QUEUED',
              tools: frame.tools || [],
              findings_count: frame.findings_count || 0,
              started_at: frame.started_at || null,
              completed_at: null,
              created_at: frame.created_at || frame.timestamp || new Date().toISOString(),
              duration_seconds: null,
            };

            return {
              ...oldData,
              total: oldData.total + 1,
              items: [newItem, ...oldData.items.slice(0, (oldData.limit || 20) - 1)],
            };
          }

          return oldData;
        });
      }

      // Invalidate overview & health to synchronize scan counters
      if (frame.status === 'completed' || frame.status === 'failed' || frame.event === 'scan_queued') {
        queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
        queryClient.invalidateQueries({ queryKey: platformAdminKeys.health() });
      }
    });

    return () => {
      unsubscribe();
    };
  }, [isConnected, subscribe, queryClient]);

  const syncScans = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['platform-admin', 'scans'] });
    queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
    queryClient.invalidateQueries({ queryKey: platformAdminKeys.health() });
  }, [queryClient]);
  useReconnectAndVisibilitySync(isConnected, syncScans);

  return {
    isConnected,
    isLive: isConnected,
    lastEventAt,
  };
}

/**
 * Hook to stream cluster health updates over WebSocket (`admin:fleet:health`).
 * Directly reconciles the TanStack Query platform health cache (`platformAdminKeys.health()`).
 */
export function useAdminLiveHealth() {
  const { isConnected, subscribe } = useWebSocket();
  const queryClient = useQueryClient();
  const [lastHealthAt, setLastHealthAt] = useState<Date | null>(null);

  useEffect(() => {
    if (!isConnected) return;

    const unsubscribe = subscribe('admin:fleet:health', (message: unknown) => {
      if (!message || typeof message !== 'object') return;
      const frame = message as HealthUpdateFrame;

      if (frame.data) {
        setLastHealthAt(new Date());
        queryClient.setQueryData<PlatformHealth>(
          platformAdminKeys.health(),
          frame.data
        );
      }
    });

    return () => {
      unsubscribe();
    };
  }, [isConnected, subscribe, queryClient]);

  const syncHealth = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: platformAdminKeys.health() });
  }, [queryClient]);
  useReconnectAndVisibilitySync(isConnected, syncHealth);

  return {
    isConnected,
    isLive: isConnected,
    lastHealthAt,
  };
}

export interface AuditEventFrame {
  event?: string;
  id?: string;
  category?: string;
  action?: string;
  level?: string;
  message?: string;
  user_id?: string;
  actor_id?: string;
  user_email?: string;
  actor_email?: string;
  org_id?: string;
  organization_id?: string;
  ip_address?: string;
  path?: string;
  method?: string;
  status_code?: number;
  duration_ms?: number;
  detail?: Record<string, unknown> | null;
  created_at?: string;
  [key: string]: unknown;
}

/**
 * Hook to stream live security and administrative audit events over WebSocket (`admin:fleet:audit`).
 * Automatically prepends new audit events to matching TanStack Query caches (`platformAdminKeys.auditLogs(...)`).
 */
export function useAdminLiveAuditLogs() {
  const { isConnected, subscribe } = useWebSocket();
  const queryClient = useQueryClient();
  const [lastAuditAt, setLastAuditAt] = useState<Date | null>(null);

  useEffect(() => {
    if (!isConnected) return;

    const unsubscribe = subscribe('admin:fleet:audit', (message: unknown) => {
      if (!message || typeof message !== 'object') return;
      const frame = message as AuditEventFrame;

      setLastAuditAt(new Date());

      const newLog: import('../types').PlatformAuditLog = {
        id: frame.id || String(Date.now()),
        category: frame.category || 'admin',
        action: frame.action || 'system.event',
        level: frame.level || 'info',
        message: frame.message || frame.action || 'System action executed',
        user_id: frame.user_id || frame.actor_id || null,
        actor_id: frame.actor_id || frame.user_id || null,
        user_email: frame.user_email || frame.actor_email || null,
        actor_email: frame.actor_email || frame.user_email || null,
        org_id: frame.org_id || frame.organization_id || null,
        organization_id: frame.organization_id || frame.org_id || null,
        ip_address: frame.ip_address || null,
        path: frame.path || null,
        method: frame.method || null,
        status_code: typeof frame.status_code === 'number' ? frame.status_code : null,
        detail: frame.detail || null,
        created_at: frame.created_at || new Date().toISOString(),
      };

      // Update all active queries matching ['platform-admin', 'audit-logs']
      const auditQueries = queryClient.getQueryCache().findAll({ queryKey: ['platform-admin', 'audit-logs'] });

      for (const query of auditQueries) {
        const queryKey = query.queryKey;
        const params = (queryKey[2] || {}) as Record<string, unknown>;
        const filterCat = typeof params.category === 'string' && params.category !== 'ALL' ? params.category.toLowerCase() : undefined;
        const filterLvl = typeof params.level === 'string' && params.level !== 'ALL' ? params.level.toLowerCase() : undefined;
        const search = typeof params.search === 'string' ? params.search.toLowerCase() : undefined;
        const dateFrom = typeof params.date_from === 'string' ? params.date_from : undefined;
        const dateTo = typeof params.date_to === 'string' ? params.date_to : undefined;
        const offset = typeof params.offset === 'number' ? params.offset : 0;

        // Check if event satisfies filter criteria
        if (filterCat && newLog.category.toLowerCase() !== filterCat) continue;
        if (filterLvl && newLog.level.toLowerCase() !== filterLvl) continue;
        if (dateTo) {
          const toTime = new Date(dateTo).getTime();
          const eventTime = new Date(newLog.created_at).getTime();
          if (!isNaN(toTime) && !isNaN(eventTime) && eventTime > toTime) continue;
        }
        if (dateFrom) {
          const fromTime = new Date(dateFrom).getTime();
          const eventTime = new Date(newLog.created_at).getTime();
          if (!isNaN(fromTime) && !isNaN(eventTime) && eventTime < fromTime) continue;
        }
        if (search) {
          const haystack = `${newLog.action} ${newLog.message} ${newLog.category} ${newLog.actor_email || ''} ${newLog.user_id || ''}`.toLowerCase();
          if (!haystack.includes(search)) continue;
        }

        queryClient.setQueryData<PaginatedResult<import('../types').PlatformAuditLog>>(queryKey, (oldData) => {
          if (!oldData || !Array.isArray(oldData.items)) return oldData;

          // Prevent duplicate prepends if event was already indexed
          if (oldData.items.some((item) => item.id === newLog.id)) {
            return oldData;
          }

          // Prepend only on page 0
          if (offset === 0) {
            return {
              ...oldData,
              total: oldData.total + 1,
              items: [newLog, ...oldData.items.slice(0, (oldData.limit || 25) - 1)],
            };
          }

          return {
            ...oldData,
            total: oldData.total + 1,
          };
        });
      }
    });

    return () => {
      unsubscribe();
    };
  }, [isConnected, subscribe, queryClient]);

  const syncAuditLogs = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['platform-admin', 'audit-logs'] });
  }, [queryClient]);
  useReconnectAndVisibilitySync(isConnected, syncAuditLogs);

  return {
    isConnected,
    isLive: isConnected,
    lastAuditAt,
  };
}

export interface SchedulerTickFrame {
  event?: string;
  timestamp?: string;
  server_time_utc?: string;
  beat_health?: import('../types').SchedulerBeatHealth;
  fired?: number;
  skipped?: number;
  due_count?: number;
  duration_ms?: number;
  schedule_id?: string;
  scan_id?: string;
  target?: string;
  last_run_at?: string;
  next_run_at?: string;
  run_count?: number;
  is_active?: boolean;
  [key: string]: unknown;
}

/**
 * Hook to stream Celery Beat Scheduler Fleet Clock & SLA Monitor over WebSocket (`admin:fleet:scheduler`).
 * Synchronizes server time, live heartbeat ticks, and schedule executions with TanStack Query caches.
 */
export function useAdminLiveScheduler() {
  const { isConnected, subscribe } = useWebSocket();
  const queryClient = useQueryClient();
  const [lastTickAt, setLastTickAt] = useState<Date | null>(null);
  const [serverTimeUtc, setServerTimeUtc] = useState<string | null>(null);
  const [beatHealth, setBeatHealth] = useState<import('../types').SchedulerBeatHealth | null>(null);

  useEffect(() => {
    if (!isConnected) return;

    const unsubscribe = subscribe('admin:fleet:scheduler', (message: unknown) => {
      if (!message || typeof message !== 'object') return;
      const frame = message as SchedulerTickFrame;

      setLastTickAt(new Date());

      // 1. Heartbeat Tick: update fleet stats cache & system health beat subsystem
      if (frame.event === 'scheduler_tick') {
        if (frame.server_time_utc) {
          setServerTimeUtc(frame.server_time_utc);
        }
        if (frame.beat_health) {
          setBeatHealth(frame.beat_health);

          // Update platformAdminKeys.scheduledScansStats() in-place
          queryClient.setQueryData<import('../types').PlatformScheduledScanStats>(
            platformAdminKeys.scheduledScansStats(),
            (oldData) => {
              if (!oldData) return oldData;
              return {
                ...oldData,
                server_time_utc: frame.server_time_utc || oldData.server_time_utc,
                beat_health: frame.beat_health,
              };
            }
          );

          // Update platformAdminKeys.health() beat_scheduler subsystem
          const rawStatus = (frame.beat_health?.status || 'healthy').toLowerCase();
          const normalizedStatus: 'healthy' | 'degraded' | 'critical' | 'unknown' =
            rawStatus === 'healthy' || rawStatus === 'degraded' || rawStatus === 'critical'
              ? rawStatus
              : 'unknown';

          queryClient.setQueryData<PlatformHealth>(
            platformAdminKeys.health(),
            (oldHealth) => {
              if (!oldHealth || !oldHealth.subsystems) return oldHealth;
              return {
                ...oldHealth,
                subsystems: {
                  ...oldHealth.subsystems,
                  beat_scheduler: {
                    name: 'Celery Beat Cron Engine',
                    status: normalizedStatus,
                    message: frame.beat_health?.message || '',
                    details: {
                      healthy: frame.beat_health?.healthy ?? true,
                      last_heartbeat_at: frame.beat_health?.last_heartbeat_at || null,
                      seconds_since_last_heartbeat: frame.beat_health?.seconds_since_last_heartbeat ?? 0,
                    },
                  },
                },
              };
            }
          );
        }
      }

      // 2. Schedule Event (fired / auto_paused / deferred)
      if (frame.schedule_id) {
        const schedId = frame.schedule_id;

        // Update active queries for scheduled scans list
        const schedQueries = queryClient.getQueryCache().findAll({ queryKey: ['platform-admin', 'scheduled-scans'] });
        for (const query of schedQueries) {
          queryClient.setQueryData<PaginatedResult<import('../types').PlatformScheduledScanItem>>(query.queryKey, (oldData) => {
            if (!oldData || !Array.isArray(oldData.items)) return oldData;
            const index = oldData.items.findIndex((item) => item.id === schedId);
            if (index < 0) return oldData;

            const updated = {
              ...oldData.items[index],
              ...(frame.last_run_at ? { last_run_at: frame.last_run_at } : {}),
              ...(frame.next_run_at ? { next_run_at: frame.next_run_at } : {}),
              ...(typeof frame.run_count === 'number' ? { run_count: frame.run_count } : {}),
              ...(typeof frame.is_active === 'boolean' ? { is_active: frame.is_active } : {}),
            };

            const items = [...oldData.items];
            items[index] = updated;
            return {
              ...oldData,
              items,
            };
          });
        }

        // Also invalidate stats to recalculate overdue & upcoming counters
        queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScansStats() });
      }
    });

    return () => {
      unsubscribe();
    };
  }, [isConnected, subscribe, queryClient]);

  const syncScheduler = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['platform-admin', 'scheduled-scans'] });
    queryClient.invalidateQueries({ queryKey: platformAdminKeys.scheduledScansStats() });
    queryClient.invalidateQueries({ queryKey: platformAdminKeys.health() });
  }, [queryClient]);
  useReconnectAndVisibilitySync(isConnected, syncScheduler);

  return {
    isConnected,
    isLive: isConnected,
    lastTickAt,
    serverTimeUtc,
    beatHealth,
  };
}

export interface RunnerStatusFrame {
  event?: string;
  runner_id?: string;
  tool?: string;
  data?: RunnerTestResult;
  results?: RunnerTestResult[];
  total?: number;
  all_passed?: boolean;
  timestamp?: string;
  [key: string]: unknown;
}

/**
 * Hook to stream live Docker Runner & Tool Container Telemetry over WebSocket (`admin:runners:status`).
 * Instantly synchronizes runner test execution diagnostics and runner health cache.
 */
export function useAdminLiveRunners() {
  const { isConnected, subscribe } = useWebSocket();
  const queryClient = useQueryClient();
  const [lastEventAt, setLastEventAt] = useState<Date | null>(null);
  const [lastTestResult, setLastTestResult] = useState<RunnerTestResult | null>(null);

  useEffect(() => {
    if (!isConnected) return;

    const unsubscribe = subscribe('admin:runners:status', (message: unknown) => {
      if (!message || typeof message !== 'object') return;
      const frame = message as RunnerStatusFrame;

      setLastEventAt(new Date());

      if (frame.event === 'runner_test' && frame.data) {
        setLastTestResult(frame.data);
        queryClient.invalidateQueries({ queryKey: platformAdminKeys.runnersHealth() });
        queryClient.invalidateQueries({ queryKey: platformAdminKeys.tools() });
      } else if (frame.event === 'runner_fleet_test') {
        queryClient.invalidateQueries({ queryKey: platformAdminKeys.runnersHealth() });
        queryClient.invalidateQueries({ queryKey: platformAdminKeys.tools() });
      }
    });

    return () => {
      unsubscribe();
    };
  }, [isConnected, subscribe, queryClient]);

  const syncRunners = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: platformAdminKeys.runnersHealth() });
    queryClient.invalidateQueries({ queryKey: platformAdminKeys.tools() });
  }, [queryClient]);
  useReconnectAndVisibilitySync(isConnected, syncRunners);

  return {
    isConnected,
    isLive: isConnected,
    lastEventAt,
    lastTestResult,
  };
}

export interface AnnouncementBroadcastFrame {
  event?: string;
  announcement_id?: string;
  id?: string;
  title?: string;
  body?: string;
  severity?: string;
  target_type?: string;
  cta_label?: string;
  cta_url?: string;
  created_at?: string;
  recipients_count?: number;
  status?: string;
  send_email?: boolean;
  send_in_app?: boolean;
  created_by_email?: string;
  inapp_sent_count?: number;
  emails_sent_count?: number;
  emails_failed_count?: number;
  sent_at?: string;
  deleted?: boolean;
  [key: string]: unknown;
}

/**
 * Hook to stream Centralized Platform Announcements & Administrative Broadcasts (`admin:broadcast`).
 * Optimistically prepends new broadcasts, updates delivery metrics, and synchronizes history caches.
 */
export function useAdminLiveAnnouncements() {
  const { isConnected, subscribe } = useWebSocket();
  const queryClient = useQueryClient();
  const [lastEventAt, setLastEventAt] = useState<Date | null>(null);
  const [latestAnnouncement, setLatestAnnouncement] = useState<PlatformAnnouncement | null>(null);

  useEffect(() => {
    if (!isConnected) return;

    const unsubscribe = subscribe('admin:broadcast', (message: unknown) => {
      if (!message || typeof message !== 'object') return;
      const frame = message as AnnouncementBroadcastFrame;
      const annId = frame.announcement_id || frame.id;
      if (!annId) return;

      setLastEventAt(new Date());

      // 1. New Announcement Broadcast
      if (frame.event === 'announcement_broadcast') {
        const newAnnouncement: PlatformAnnouncement = {
          id: annId,
          title: frame.title || 'Platform Announcement',
          body: frame.body || '',
          severity: (frame.severity as any) || 'info',
          target_type: (frame.target_type as any) || 'ALL_USERS',
          target_user_ids: [],
          status: frame.status || 'QUEUED',
          recipients_count: frame.recipients_count || 0,
          inapp_sent_count: 0,
          emails_sent_count: 0,
          emails_failed_count: 0,
          send_email: frame.send_email ?? true,
          send_in_app: frame.send_in_app ?? true,
          created_by_user_id: '',
          created_by_email: frame.created_by_email || 'Platform Security Team',
          created_at: frame.created_at || new Date().toISOString(),
          sent_at: null,
          cta_label: frame.cta_label,
          cta_url: frame.cta_url,
        };

        setLatestAnnouncement(newAnnouncement);

        // Prepend to announcement queries in cache
        const queries = queryClient.getQueryCache().findAll({ queryKey: ['platform-admin', 'announcements'] });
        for (const query of queries) {
          queryClient.setQueryData<PaginatedResult<PlatformAnnouncement>>(query.queryKey, (oldData) => {
            if (!oldData) {
              return {
                items: [newAnnouncement],
                total: 1,
                limit: 50,
                offset: 0,
                has_more: false,
              };
            }
            if (!Array.isArray(oldData.items)) {
              return oldData;
            }
            if (oldData.items.some((item) => item.id === annId)) {
              return oldData;
            }
            return {
              ...oldData,
              total: oldData.total + 1,
              items: [newAnnouncement, ...oldData.items],
            };
          });
        }
      }

      // 2. Announcement Completed (delivery stats update)
      if (frame.event === 'announcement_completed') {
        const queries = queryClient.getQueryCache().findAll({ queryKey: ['platform-admin', 'announcements'] });
        for (const query of queries) {
          queryClient.setQueryData<PaginatedResult<PlatformAnnouncement>>(query.queryKey, (oldData) => {
            if (!oldData || !Array.isArray(oldData.items)) return oldData;
            const index = oldData.items.findIndex((item) => item.id === annId);
            if (index < 0) return oldData;

            const updated = {
              ...oldData.items[index],
              status: frame.status || 'SENT',
              inapp_sent_count: frame.inapp_sent_count ?? oldData.items[index].inapp_sent_count,
              emails_sent_count: frame.emails_sent_count ?? oldData.items[index].emails_sent_count,
              emails_failed_count: frame.emails_failed_count ?? oldData.items[index].emails_failed_count,
              sent_at: frame.sent_at || oldData.items[index].sent_at,
            };

            const items = [...oldData.items];
            items[index] = updated;
            return {
              ...oldData,
              items,
            };
          });
        }
      }

      // 3. Announcement Deleted
      if (frame.event === 'announcement_deleted' || frame.deleted) {
        const queries = queryClient.getQueryCache().findAll({ queryKey: ['platform-admin', 'announcements'] });
        for (const query of queries) {
          queryClient.setQueryData<PaginatedResult<PlatformAnnouncement>>(query.queryKey, (oldData) => {
            if (!oldData || !Array.isArray(oldData.items)) return oldData;
            const filtered = oldData.items.filter((item) => item.id !== annId);
            return {
              ...oldData,
              total: Math.max(0, oldData.total - 1),
              items: filtered,
            };
          });
        }
      }
    });

    return () => {
      unsubscribe();
    };
  }, [isConnected, subscribe, queryClient]);

  const syncAnnouncements = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['platform-admin', 'announcements'] });
  }, [queryClient]);
  useReconnectAndVisibilitySync(isConnected, syncAnnouncements);

  return {
    isConnected,
    isLive: isConnected,
    lastEventAt,
    latestAnnouncement,
  };
}

export interface FirmwareStreamFrame {
  event?: string;
  channel?: string;
  audit_id?: string;
  data?: {
    stage?: number;
    stage_name?: string;
    progress_percentage?: number;
    status?: string;
    current_stage?: string;
    error_message?: string | null;
    original_audit_id?: string;
    asset_id?: string;
    asset_filename?: string;
    org_id?: string;
    profile?: string;
    duration_seconds?: number;
    risk_score?: number;
    security_score?: number;
    security_grade?: string;
    critical_findings?: number;
    high_findings?: number;
    total_findings?: number;
    completed_at?: string | null;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

/**
 * Hook to stream cluster-wide firmware audit stage transitions, completions, and cancellations (`admin:firmware:stream`).
 * Automatically updates TanStack Query caches for platform admin firmware overview and audit listings in real-time.
 */
export function useAdminLiveFirmware() {
  const { isConnected, subscribe } = useWebSocket();
  const queryClient = useQueryClient();
  const [lastEventAt, setLastEventAt] = useState<Date | null>(null);
  const [lastAuditUpdate, setLastAuditUpdate] = useState<{ auditId: string; status: string; stage: string } | null>(null);

  useEffect(() => {
    if (!isConnected) return;

    const unsubscribe = subscribe('admin:firmware:stream', (message: unknown) => {
      if (!message || typeof message !== 'object') return;
      const frame = message as FirmwareStreamFrame;
      const auditId = frame.audit_id;
      if (!auditId || !frame.data) return;

      setLastEventAt(new Date());
      const data = frame.data;

      const newStatus = data.status || (frame.event === 'completed' ? 'completed' : frame.event === 'failed' ? 'failed' : frame.event === 'cancelled' ? 'cancelled' : 'analyzing');
      const newStage = data.current_stage || data.stage_name || 'Processing';

      setLastAuditUpdate({
        auditId,
        status: newStatus,
        stage: newStage,
      });

      // 1. Reconcile matching items across all paginated/filtered firmware audits queries
      const auditQueries = queryClient.getQueryCache().findAll({ queryKey: ['platform-admin', 'firmware', 'audits'] });
      for (const query of auditQueries) {
        queryClient.setQueryData<PaginatedResult<import('../types').PlatformFirmwareAuditItem>>(query.queryKey, (oldData) => {
          if (!oldData || !Array.isArray(oldData.items)) return oldData;
          const index = oldData.items.findIndex((item) => item.id === auditId);

          // If queued fresh audit, check if it should be prepended
          if (index < 0) {
            if (frame.event === 'queued') {
              const freshItem: import('../types').PlatformFirmwareAuditItem = {
                id: auditId,
                asset_id: data.asset_id || '',
                asset_filename: data.asset_filename || 'firmware.bin',
                org_id: data.org_id || '',
                user_id: '',
                profile: data.profile || 'standard',
                status: 'pending',
                progress_percentage: 0,
                current_stage: data.current_stage || 'Queued via Admin Re-run',
                risk_score: 0,
                security_score: 100,
                security_grade: 'A',
                total_findings: 0,
                critical_findings: 0,
                secrets_count: 0,
                total_cves: 0,
                duration_seconds: 0,
                created_at: new Date().toISOString(),
              };
              return {
                ...oldData,
                total: oldData.total + 1,
                items: [freshItem, ...oldData.items],
              };
            }
            return oldData;
          }

          const existing = oldData.items[index];
          const updated: import('../types').PlatformFirmwareAuditItem = {
            ...existing,
            status: newStatus,
            current_stage: newStage,
            progress_percentage: typeof data.progress_percentage === 'number' ? data.progress_percentage : existing.progress_percentage,
            risk_score: typeof data.risk_score === 'number' ? data.risk_score : existing.risk_score,
            security_score: typeof data.security_score === 'number' ? data.security_score : existing.security_score,
            security_grade: data.security_grade || existing.security_grade,
            critical_findings: typeof data.critical_findings === 'number' ? data.critical_findings : existing.critical_findings,
            total_findings: typeof data.total_findings === 'number' ? data.total_findings : existing.total_findings,
            duration_seconds: typeof data.duration_seconds === 'number' ? data.duration_seconds : existing.duration_seconds,
            error_message: data.error_message !== undefined ? data.error_message : existing.error_message,
            completed_at: data.completed_at !== undefined ? data.completed_at : existing.completed_at,
          };

          const items = [...oldData.items];
          items[index] = updated;
          return {
            ...oldData,
            items,
          };
        });
      }

      // 2. Invalidate overview metrics on terminal states or queued re-runs
      if (frame.event === 'completed' || frame.event === 'failed' || frame.event === 'cancelled' || frame.event === 'queued') {
        queryClient.invalidateQueries({ queryKey: platformAdminKeys.firmwareOverview() });
        queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
      }
    });

    return () => {
      unsubscribe();
    };
  }, [isConnected, subscribe, queryClient]);

  const syncFirmware = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['platform-admin', 'firmware'] });
    queryClient.invalidateQueries({ queryKey: platformAdminKeys.firmwareOverview() });
    queryClient.invalidateQueries({ queryKey: platformAdminKeys.overview() });
  }, [queryClient]);
  useReconnectAndVisibilitySync(isConnected, syncFirmware);

  return {
    isConnected,
    isLive: isConnected,
    lastEventAt,
    lastAuditUpdate,
  };
}


