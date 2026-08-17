/**
 * src/features/notifications/hooks/use-delete-all-notifications.ts
 *
 * Mutation hook to delete all notifications in active organization context.
 * Invalidates notification list and unread count queries.
 */

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { orgStore } from '@/lib/store/orgStore';
import { notificationsService } from '../services/notifications.service';
import { notificationKeys } from './use-notifications';
import type { DeleteAllResponse } from '../types';

export function useDeleteAllNotifications() {
  const queryClient = useQueryClient();

  return useMutation<DeleteAllResponse, Error, void>({
    mutationFn: () => notificationsService.deleteAllNotifications(),
    onSuccess: () => {
      const orgId = orgStore.getOrgId() ?? '';
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      if (orgId) {
        queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount(orgId) });
      }
    },
  });
}
