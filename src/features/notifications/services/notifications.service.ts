/**
 * src/features/notifications/services/notifications.service.ts
 *
 * Authoritative V2 Notification Service for Pentoolkit (FE-V2-NOTIFICATIONS-1).
 * Communicates exclusively with server-authoritative V2 endpoints:
 *   - GET  /api/v2/notifications
 *   - GET  /api/v2/notifications/unread-count
 *   - POST /api/v2/notifications/{id}/read
 *   - POST /api/v2/notifications/read-all
 *
 * All authorization and tenant scoping is handled server-side.
 */

import { ptkClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/config/api.config';
import type {
  ListNotificationsOptions,
  MarkAllReadResponse,
  MarkReadResponse,
  NotificationListResponse,
  UnreadCountResponse,
} from '../types';

export class NotificationsService {
  /**
   * List notifications for active organization and recipient context.
   */
  static async listNotifications(
    options: ListNotificationsOptions = {}
  ): Promise<NotificationListResponse> {
    const response = await ptkClient.get<any>(
      API_ENDPOINTS.NOTIFICATIONS_V2.LIST,
      {
        params: {
          unread_only: options.unread_only ?? false,
          limit: options.limit ?? 50,
          offset: options.offset ?? 0,
        },
      }
    );

    const payload = response.data?.data ?? response.data;
    if (payload && Array.isArray(payload.items)) {
      return {
        items: payload.items,
        total: payload.total ?? payload.items.length,
        unread_count: payload.unread_count ?? 0,
      };
    }

    if (Array.isArray(payload)) {
      return {
        items: payload,
        total: payload.length,
        unread_count: payload.filter((n: { read?: boolean }) => !n.read).length,
      };
    }

    return {
      items: [],
      total: 0,
      unread_count: 0,
    };
  }

  /**
   * Get unread notification count for active context.
   */
  static async getUnreadCount(): Promise<UnreadCountResponse> {
    const response = await ptkClient.get<any>(
      API_ENDPOINTS.NOTIFICATIONS_V2.UNREAD_COUNT
    );
    const data = response.data?.data ?? response.data;
    const count = typeof data?.unread_count === 'number'
      ? data.unread_count
      : (typeof data === 'number' ? data : 0);
    return {
      unread_count: count,
    };
  }

  /**
   * Mark a single notification as read.
   */
  static async markAsRead(notificationId: string): Promise<MarkReadResponse> {
    if (!notificationId) {
      throw new Error('notificationId is required');
    }
    const endpoint = API_ENDPOINTS.NOTIFICATIONS_V2.MARK_READ(notificationId);
    const response = await ptkClient.post<any>(endpoint);
    const data = response.data?.data ?? response.data;
    return data ?? { success: true, id: notificationId };
  }

  /**
   * Mark all unread notifications in active context as read.
   */
  static async markAllAsRead(): Promise<MarkAllReadResponse> {
    const endpoint = API_ENDPOINTS.NOTIFICATIONS_V2.MARK_ALL_READ;
    const response = await ptkClient.post<any>(endpoint);
    const data = response.data?.data ?? response.data;
    return data ?? { success: true, updated_count: 0 };
  }

  /**
   * Delete a single notification.
   */
  static async deleteNotification(notificationId: string): Promise<{ success: boolean; id: string }> {
    if (!notificationId) {
      throw new Error('notificationId is required');
    }
    const endpoint = `/api/v2/notifications/${encodeURIComponent(notificationId)}`;
    const response = await ptkClient.delete<any>(endpoint);
    const data = response.data?.data ?? response.data;
    return data ?? { success: true, id: notificationId };
  }

  /**
   * Delete all notifications in active context.
   */
  static async deleteAllNotifications(): Promise<{ success: boolean; deleted_count: number }> {
    const endpoint = '/api/v2/notifications';
    const response = await ptkClient.delete<any>(endpoint);
    const data = response.data?.data ?? response.data;
    return data ?? { success: true, deleted_count: 0 };
  }
}

export const notificationsService = NotificationsService;
