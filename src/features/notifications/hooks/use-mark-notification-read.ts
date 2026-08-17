/**
 * src/features/notifications/hooks/use-mark-notification-read.ts
 *
 * Mutation hook to mark a single notification as read.
 * Performs optimistic updates on list and unread count caches for instant UI feedback.
 */

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { orgStore } from '@/lib/store/orgStore';
import { notificationsService } from '../services/notifications.service';
import { notificationKeys } from './use-notifications';
import type {
  MarkReadResponse,
  NotificationListResponse,
  UnreadCountResponse,
} from '../types';

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation<
    MarkReadResponse,
    Error,
    string,
    { previousLists: [readonly unknown[], NotificationListResponse | undefined][]; previousCount?: UnreadCountResponse }
  >({
    mutationFn: (notificationId: string) => notificationsService.markAsRead(notificationId),
    onMutate: async (notificationId: string) => {
      const orgId = orgStore.getOrgId() ?? '';
      await queryClient.cancelQueries({ queryKey: notificationKeys.all });
      if (orgId) {
        await queryClient.cancelQueries({ queryKey: notificationKeys.unreadCount(orgId) });
      }

      // Snapshot previous data
      const previousLists = queryClient.getQueriesData<NotificationListResponse>({
        queryKey: notificationKeys.all,
      });
      const previousCount = orgId
        ? queryClient.getQueryData<UnreadCountResponse>(notificationKeys.unreadCount(orgId))
        : undefined;

      const nowIso = new Date().toISOString();

      // Optimistically update notification in all lists
      queryClient.setQueriesData<NotificationListResponse>(
        { queryKey: notificationKeys.all },
        (old) => {
          if (!old || !Array.isArray(old.items)) return old;
          const updatedItems = old.items.map((n) =>
            n.id === notificationId ? { ...n, read: true, read_at: nowIso } : n
          );
          return {
            ...old,
            items: updatedItems,
            unread_count: Math.max(0, (old.unread_count ?? 1) - 1),
          };
        }
      );

      // Optimistically decrement unread counter
      if (orgId) {
        queryClient.setQueryData<UnreadCountResponse>(
          notificationKeys.unreadCount(orgId),
          (old) => ({
            unread_count: Math.max(0, (old?.unread_count ?? 1) - 1),
          })
        );
      }

      return { previousLists, previousCount };
    },
    onError: (_err, _id, context) => {
      if (context?.previousLists) {
        for (const [key, data] of context.previousLists) {
          queryClient.setQueryData(key, data);
        }
      }
      const orgId = orgStore.getOrgId() ?? '';
      if (orgId && context?.previousCount !== undefined) {
        queryClient.setQueryData(notificationKeys.unreadCount(orgId), context.previousCount);
      }
    },
    onSettled: () => {
      const orgId = orgStore.getOrgId() ?? '';
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      if (orgId) {
        queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount(orgId) });
      }
    },
  });
}
