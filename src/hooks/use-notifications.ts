/**
 * src/hooks/use-notifications.ts
 *
 * Authoritative notification hook for Pentoolkit V2 (FE-V2-NOTIFICATIONS-1).
 * Powered by persistent WebSocket real-time event streams with zero HTTP polling.
 */

'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useNotifications as useV2Notifications,
  notificationKeys,
} from '@/features/notifications/hooks/use-notifications';
import { useUnreadNotificationCount } from '@/features/notifications/hooks/use-unread-notification-count';
import { useMarkNotificationRead } from '@/features/notifications/hooks/use-mark-notification-read';
import { useMarkAllNotificationsRead } from '@/features/notifications/hooks/use-mark-all-notifications-read';
import { useDeleteNotification } from '@/features/notifications/hooks/use-delete-notification';
import { useDeleteAllNotifications } from '@/features/notifications/hooks/use-delete-all-notifications';
import { useWebSocket } from '@/contexts/websocket-context';
import { orgStore } from '@/lib/store/orgStore';
import type { Notification, NotificationListResponse, UnreadCountResponse } from '@/features/notifications/types';

export type AppNotification = Notification;

export function useNotifications() {
  const [newNotification, setNewNotification] = useState<Notification | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initialLoadRef = useRef(true);
  const queryClient = useQueryClient();
  const { isConnected, subscribe } = useWebSocket();
  const orgId = orgStore.getOrgId() || 'personal';

  const { data: countData } = useUnreadNotificationCount();
  const unread_count = countData?.unread_count ?? 0;

  const {
    data: listData,
    isLoading: loading,
    refetch,
  } = useV2Notifications({ limit: 50 });

  const notifications = listData?.items ?? [];

  // Populate seen IDs on first mount
  useEffect(() => {
    if (notifications.length > 0 && initialLoadRef.current) {
      notifications.forEach((n) => seenIdsRef.current.add(n.id));
      initialLoadRef.current = false;
    }
  }, [notifications]);

  // Real-time WebSocket event listener
  useEffect(() => {
    // Listen to all notification events dispatched over WebSocket
    const unsubscribe = subscribe('*', (frame: any) => {
      if (!frame || typeof frame !== 'object') return;

      const eventType = frame.event;
      const channel = frame.channel || '';
      const notificationData = frame.data;

      if (
        (eventType === 'notification' || channel.startsWith('notif:')) &&
        notificationData &&
        notificationData.id
      ) {
        const notif = notificationData as Notification;

        // 1. Avoid duplicate toast for already seen notifications
        if (!seenIdsRef.current.has(notif.id)) {
          seenIdsRef.current.add(notif.id);
          setNewNotification(notif);
        }

        // 2. Optimistically update TanStack Query notification list cache
        queryClient.setQueryData(
          notificationKeys.list(orgId, { limit: 50 }),
          (oldData?: NotificationListResponse) => {
            if (!oldData) {
              return {
                items: [notif],
                total: 1,
                unread_count: notif.read ? 0 : 1,
              };
            }
            // Check if already in list
            const exists = oldData.items.some((item) => item.id === notif.id);
            if (exists) {
              return {
                ...oldData,
                items: oldData.items.map((item) => (item.id === notif.id ? notif : item)),
              };
            }
            return {
              ...oldData,
              items: [notif, ...oldData.items],
              total: (oldData.total || 0) + 1,
              unread_count: notif.read ? oldData.unread_count : (oldData.unread_count || 0) + 1,
            };
          }
        );

        // 3. Optimistically increment unread badge count
        if (!notif.read) {
          queryClient.setQueryData(
            notificationKeys.unreadCount(orgId),
            (oldCount?: UnreadCountResponse) => ({
              unread_count: ((oldCount?.unread_count) || 0) + 1,
            })
          );
        }
      }
    });

    return () => {
      unsubscribe();
    };
  }, [subscribe, queryClient, orgId]);

  const markReadMutation = useMarkNotificationRead();
  const markAllReadMutation = useMarkAllNotificationsRead();
  const deleteMutation = useDeleteNotification();
  const deleteAllMutation = useDeleteAllNotifications();

  const markRead = useCallback(
    async (ids?: string[]) => {
      if (!ids || ids.length === 0) {
        await markAllReadMutation.mutateAsync();
      } else {
        for (const id of ids) {
          await markReadMutation.mutateAsync(id);
        }
      }
    },
    [markReadMutation, markAllReadMutation]
  );

  const dismissToast = useCallback(() => {
    setNewNotification(null);
  }, []);

  const deleteNotification = useCallback(
    async (id: string) => {
      await deleteMutation.mutateAsync(id);
    },
    [deleteMutation]
  );

  const deleteAll = useCallback(async () => {
    await deleteAllMutation.mutateAsync();
  }, [deleteAllMutation]);

  return {
    notifications,
    unread_count,
    loading,
    newNotification,
    isConnected,
    markRead,
    deleteNotification,
    deleteAll,
    dismissToast,
    refetch,
  };
}

export default useNotifications;
