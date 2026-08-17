/**
 * src/features/notifications/hooks/use-unread-notification-count.ts
 *
 * Lightweight polling hook for unread notification count.
 * Polls every 20 seconds while window is active; stops polling in background.
 */

'use client';

import { useQuery } from '@tanstack/react-query';
import { orgStore } from '@/lib/store/orgStore';
import { notificationsService } from '../services/notifications.service';
import { notificationKeys } from './use-notifications';
import type { UnreadCountResponse } from '../types';

export function useUnreadNotificationCount() {
  const orgId = orgStore.getOrgId() ?? '';

  return useQuery<UnreadCountResponse, Error>({
    queryKey: notificationKeys.unreadCount(orgId),
    queryFn: () => notificationsService.getUnreadCount(),
    enabled: Boolean(orgId),
    refetchInterval: 20_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    staleTime: 10_000,
  });
}
