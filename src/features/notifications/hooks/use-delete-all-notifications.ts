/**
 * src/features/notifications/hooks/use-delete-all-notifications.ts
 *
 * Mutation hook to delete all notifications in active organization context.
 * Performs optimistic updates on list and unread count caches for instant UI feedback.
 */

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { orgStore } from '@/lib/store/orgStore';
import { notificationsService } from '../services/notifications.service';
import { notificationKeys } from './use-notifications';
import type {
  DeleteAllResponse,
  NotificationListResponse,
  UnreadCountResponse,
} from '../types';

export function useDeleteAllNotifications() {
  const queryClient = useQueryClient();

  return useMutation<
    DeleteAllResponse,
    Error,
    void,
    { previousLists: [readonly unknown[], NotificationListResponse | undefined][]; previousCount?: UnreadCountResponse }
  >({
    mutationFn: () => notificationsService.deleteAllNotifications(),
    onMutate: async () => {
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

      // Optimistically clear all notification lists
      queryClient.setQueriesData<NotificationListResponse>(
        { queryKey: notificationKeys.all },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            items: [],
            total: 0,
            unread_count: 0,
          };
        }
      );

      // Optimistically reset unread counter
      if (orgId) {
        queryClient.setQueryData<UnreadCountResponse>(
          notificationKeys.unreadCount(orgId),
          () => ({ unread_count: 0 })
        );
      }

      return { previousLists, previousCount };
    },
    onError: (_err, _vars, context) => {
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
