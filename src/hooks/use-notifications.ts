/**
 * src/hooks/use-notifications.ts
 *
 * Bridge hook for Pentoolkit V2 notifications (FE-V2-NOTIFICATIONS-1).
 * Exposes clean React state powered by server-authoritative V2 APIs.
 * Zero dependencies on deprecated /api/v1/notifications/* endpoints or EventSource.
 */

'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useNotifications as useV2Notifications } from '@/features/notifications/hooks/use-notifications';
import { useUnreadNotificationCount } from '@/features/notifications/hooks/use-unread-notification-count';
import { useMarkNotificationRead } from '@/features/notifications/hooks/use-mark-notification-read';
import { useMarkAllNotificationsRead } from '@/features/notifications/hooks/use-mark-all-notifications-read';
import type { Notification } from '@/features/notifications/types';

export type AppNotification = Notification;

export function useNotifications() {
  const [newNotification, setNewNotification] = useState<Notification | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initialLoadRef = useRef(true);

  const { data: countData } = useUnreadNotificationCount();
  const unread_count = countData?.unread_count ?? 0;

  const {
    data: listData,
    isLoading: loading,
    refetch,
  } = useV2Notifications({ limit: 50 });

  const notifications = listData?.items ?? [];

  // Detect newly arrived unread notifications and show toast
  useEffect(() => {
    if (notifications.length > 0) {
      if (initialLoadRef.current) {
        // Populate seen IDs on first mount
        notifications.forEach((n) => seenIdsRef.current.add(n.id));
        initialLoadRef.current = false;
        return;
      }

      // Find any brand new unread notification
      const brandNew = notifications.find((n) => !n.read && !seenIdsRef.current.has(n.id));
      if (brandNew) {
        seenIdsRef.current.add(brandNew.id);
        setNewNotification(brandNew);
      }

      // Keep seenIds up to date
      notifications.forEach((n) => seenIdsRef.current.add(n.id));
    }
  }, [notifications]);

  const markReadMutation = useMarkNotificationRead();
  const markAllReadMutation = useMarkAllNotificationsRead();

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
      // Soft-dismiss by marking as read
      await markReadMutation.mutateAsync(id);
    },
    [markReadMutation]
  );

  const deleteAll = useCallback(async () => {
    await markAllReadMutation.mutateAsync();
  }, [markAllReadMutation]);

  return {
    notifications,
    unread_count,
    loading,
    newNotification,
    isConnected: true,
    markRead,
    deleteNotification,
    deleteAll,
    dismissToast,
    refetch,
  };
}

export default useNotifications;
