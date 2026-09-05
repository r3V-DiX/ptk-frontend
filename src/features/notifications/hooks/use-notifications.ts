/**
 * src/features/notifications/hooks/use-notifications.ts
 *
 * TanStack Query hook for fetching V2 notification list.
 * Scoped by active organization context. Disabled when no org context is present.
 */

'use client';

import { useQuery } from '@tanstack/react-query';
import { orgStore } from '@/lib/store/orgStore';
import { notificationsService } from '../services/notifications.service';
import type { ListNotificationsOptions, NotificationListResponse } from '../types';

export const notificationKeys = {
  all: ['notifications'] as const,
  lists: () => [...notificationKeys.all, 'list'] as const,
  list: (orgId: string, options?: ListNotificationsOptions) =>
    [...notificationKeys.lists(), orgId, options ?? {}] as const,
  unreadCount: (orgId: string) => ['notifications-unread-count', orgId] as const,
};

export function useNotifications(options: ListNotificationsOptions = {}) {
  const orgId = orgStore.getOrgId() ?? '';

  return useQuery<NotificationListResponse, Error>({
    queryKey: notificationKeys.list(orgId, options),
    queryFn: () => notificationsService.listNotifications(options),
    enabled: Boolean(orgId),
    staleTime: 10_000,
    refetchInterval: 30_000,
    retry: 1,
    retryDelay: 3_000,
    refetchOnWindowFocus: false,
  });
}
