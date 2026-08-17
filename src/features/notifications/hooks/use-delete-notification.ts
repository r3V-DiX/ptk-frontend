/**
 * src/features/notifications/hooks/use-delete-notification.ts
 *
 * Mutation hook to delete a single notification.
 * Updates cache and invalidates unread count + notification list.
 */

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { orgStore } from '@/lib/store/orgStore';
import { notificationsService } from '../services/notifications.service';
import { notificationKeys } from './use-notifications';
import type { DeleteNotificationResponse } from '../types';

export function useDeleteNotification() {
  const queryClient = useQueryClient();

  return useMutation<DeleteNotificationResponse, Error, string>({
    mutationFn: (notificationId: string) => notificationsService.deleteNotification(notificationId),
    onSuccess: () => {
      const orgId = orgStore.getOrgId() ?? '';
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      if (orgId) {
        queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount(orgId) });
      }
    },
  });
}
