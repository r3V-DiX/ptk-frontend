'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { ptkClient } from '@/lib/api/client';
import { orgStore } from '@/lib/store/orgStore';
import { sessionStore } from '@/lib/store/sessionStore';

export interface AppNotification {
  id: string;
  org_id?: string | null;
  type: 'scan_completed' | 'scan_failed' | 'critical_finding'
      | 'org_invite_sent' | 'org_invite_accepted' | 'org_member_joined'
      | 'org_member_removed';
  title: string;
  body: string | null;
  scan_id: string | null;
  meta: Record<string, unknown>;
  read: boolean;
  created_at: string | null;
}

interface NotificationsState {
  notifications: AppNotification[];
  unread_count: number;
  loading: boolean;
  newNotification: AppNotification | null;
  /** Live EventSource connection state (false until the first connect). */
  isConnected: boolean;
}

const PTK_BASE = process.env.NEXT_PUBLIC_PTK_URL || 'http://localhost:8000';
const BASE_RECONNECT_MS = 2_000;
const MAX_RECONNECT_MS  = 30_000;

export function useNotifications() {
  const [state, setState] = useState<NotificationsState>({
    notifications: [],
    unread_count:  0,
    loading:       true,
    newNotification: null,
    isConnected:   false,
  });

  const seenIdsRef     = useRef<Set<string>>(new Set());
  const esRef          = useRef<EventSource | null>(null);
  const reconnectDelay = useRef(BASE_RECONNECT_MS);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fetch history from REST so the bell populates immediately on load
  const fetchHistory = useCallback(async () => {
    try {
      const { data } = await ptkClient.get('/api/v1/notifications/?limit=50');
      if (!data?.ok) return;
      const notifications: AppNotification[] = data.notifications ?? [];
      notifications.forEach(n => seenIdsRef.current.add(n.id));
      setState(prev => ({
        ...prev,
        notifications,
        unread_count: data.unread_count ?? 0,
        loading: false,
      }));
    } catch {
      setState(prev => ({ ...prev, loading: false }));
    }
  }, []);

  const connect = useCallback(() => {
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }

    const url = new URL(`${PTK_BASE}/api/v1/notifications/stream`);
    const token = sessionStore.getBearerToken();
    if (token) {
      url.searchParams.set('token', token);
    }
    const es = new EventSource(url.toString(), {
      withCredentials: true,
    });
    esRef.current = es;

    es.addEventListener('connected', () => {
      reconnectDelay.current = BASE_RECONNECT_MS;
      setState(prev => ({ ...prev, isConnected: true }));
    });

    es.addEventListener('notification', (e: MessageEvent) => {
      try {
        const notif: AppNotification = JSON.parse(e.data);

        // Workspace filter: drop operational notifications that belong to a
        // different org than the one currently active.
        // org_id == null means account/global — always allow through.
        if (notif.org_id != null && notif.org_id !== orgStore.getOrgId()) {
          return;
        }

        const isNew = !seenIdsRef.current.has(notif.id);
        seenIdsRef.current.add(notif.id);

        // If the user was removed from the org they're currently viewing,
        // clear the active org so ptkClient stops sending X-Org-ID for that org,
        // then dispatch a custom event so the shell can show the removal banner.
        if (notif.type === 'org_member_removed') {
          const removedOrgId = notif.meta?.org_id as string | undefined;
          if (removedOrgId && typeof window !== 'undefined') {
            if (orgStore.getOrgId() === removedOrgId) {
              orgStore.setOrgId(null);
            }
            window.dispatchEvent(new CustomEvent('org-access-revoked', {
              detail: { org_id: removedOrgId, org_name: notif.meta?.org_name ?? 'the organization' },
            }));
          }
        }

        setState(prev => {
          const exists = prev.notifications.some(n => n.id === notif.id);
          const notifications = exists
            ? prev.notifications
            : [notif, ...prev.notifications].slice(0, 50);
          return {
            ...prev,
            notifications,
            unread_count: prev.unread_count + (isNew && !notif.read ? 1 : 0),
            newNotification: isNew && !notif.read ? notif : prev.newNotification,
          };
        });
      } catch {
        // malformed payload — ignore
      }
    });

    es.onerror = () => {
      es.close();
      esRef.current = null;
      setState(prev => ({ ...prev, isConnected: false }));
      // readyState 2 = CLOSED after an error — check HTTP status via a quick
      // REST ping to distinguish 401 (don't reconnect) from network/503 (retry).
      ptkClient.get('/api/v1/notifications/count').catch((err: any) => {
        // ptkClient normalizes errors: status lives at err.error.status_code
        const status = err?.error?.status_code ?? err?.response?.status ?? 0;
        if (status === 401) return; // session gone — session guard will fire the modal
        // Exponential backoff before reconnecting
        reconnectTimer.current = setTimeout(() => {
          reconnectDelay.current = Math.min(reconnectDelay.current * 2, MAX_RECONNECT_MS);
          connect();
        }, reconnectDelay.current);
      }).then(() => {
        // count succeeded — server is up, reconnect immediately
        reconnectTimer.current = setTimeout(() => {
          reconnectDelay.current = Math.min(reconnectDelay.current * 2, MAX_RECONNECT_MS);
          connect();
        }, reconnectDelay.current);
      });
    };
  }, []);

  useEffect(() => {
    fetchHistory();
    connect();
    return () => {
      esRef.current?.close();
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    };
  }, [fetchHistory, connect]);

  const dismissToast = useCallback(() => {
    setState(prev => ({ ...prev, newNotification: null }));
  }, []);

  const markRead = useCallback(async (ids?: string[]) => {
    try {
      await ptkClient.post('/api/v1/notifications/mark-read', ids ? { ids } : {});
      setState(prev => ({
        ...prev,
        notifications: prev.notifications.map(n =>
          !ids || ids.includes(n.id) ? { ...n, read: true } : n
        ),
        unread_count: ids ? Math.max(0, prev.unread_count - ids.length) : 0,
      }));
    } catch {
      // non-fatal
    }
  }, []);

  const deleteNotification = useCallback(async (id: string) => {
    try {
      await ptkClient.delete(`/api/v1/notifications/${id}`);
      setState(prev => {
        const next = prev.notifications.filter(n => n.id !== id);
        const removed = prev.notifications.find(n => n.id === id);
        return {
          ...prev,
          notifications: next,
          unread_count: removed && !removed.read ? Math.max(0, prev.unread_count - 1) : prev.unread_count,
        };
      });
    } catch {
      // non-fatal
    }
  }, []);

  const deleteAll = useCallback(async () => {
    try {
      await ptkClient.delete('/api/v1/notifications/');
      setState(prev => ({ ...prev, notifications: [], unread_count: 0 }));
    } catch {
      // non-fatal
    }
  }, []);

  return { ...state, dismissToast, markRead, deleteNotification, deleteAll, refresh: fetchHistory };
}
