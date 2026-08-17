/**
 * src/features/notifications/hooks/use-delete-notification.ts
 *
 * Mutation hook to delete a single notification.
 * Performs optimistic updates on list and unread count caches for instant UI feedback.
 */

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { orgStore } from '@/lib/store/orgStore';
import { notificationsService } from '../services/notifications.service';
import { notificationKeys } from './use-notifications';
import type {
  DeleteNotificationResponse,
  NotificationListResponse,
  UnreadCountResponse,
} from '../types';

export function useDeleteNotification() {
  const queryClient = useQueryClient();

  return useMutation<
    DeleteNotificationResponse,
    Error,
    string,
    { previousLists: [readonly unknown[], NotificationListResponse | undefined][]; previousCount?: UnreadCountResponse }
  >({
    mutationFn: (notificationId: string) => notificationsService.deleteNotification(notificationId),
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

      // Check if target was unread to decrement counter
      let wasUnread = false;
      for (const [, list] of previousLists) {
        const item = list?.items?.find((n) => n.id === notificationId);
        if (item && !item.read) {
          wasUnread = true;
          break;
        }
      }

      // Optimistically remove from all notification lists
      queryClient.setQueriesData<NotificationListResponse>(
        { queryKey: notificationKeys.all },
        (old) => {
          if (!old || !Array.isArray(old.items)) return old;
          const filteredItems = old.items.filter((n) => n.id !== notificationId);
          return {
            ...old,
            items: filteredItems,
            total: Math.max(0, (old.total ?? old.items.length) - 1),
            unread_count: wasUnread
              ? Math.max(0, (old.unread_count ?? 1) - 1)
              : old.unread_count ?? 0,
          };
        }
      );

      // Optimistically decrement unread counter if needed
      if (wasUnread && orgId) {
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
