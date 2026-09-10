/**
 * src/features/notifications/types.ts
 *
 * Strongly typed notification contracts for Pentoolkit V2 (FE-V2-NOTIFICATIONS-1).
 * Matches server-authoritative schema in ptk-backend/app/models/notification.py.
 */

export enum NotificationType {
  // Report lifecycle
  REPORT_READY = 'report_ready',
  REPORT_FAILED = 'report_failed',
  REPORT_BLOCKED = 'report_blocked',

  // Scan lifecycle
  SCAN_COMPLETED = 'scan_completed',
  SCAN_FAILED = 'scan_failed',
  CRITICAL_FINDING = 'critical_finding',

  // Organization & Billing lifecycle
  ORG_INVITE_SENT = 'org_invite_sent',
  ORG_INVITE_ACCEPTED = 'org_invite_accepted',
  ORG_MEMBER_JOINED = 'org_member_joined',
  ORG_MEMBER_REMOVED = 'org_member_removed',
  ORG_PLAN_UPDATED = 'org_plan_updated',
  ORG_QUOTA_UPDATED = 'org_quota_updated',

  // Scheduled scan lifecycle
  SCHEDULED_SCAN_BLOCKED = 'scheduled_scan_blocked',

  // Administrative Announcements
  SYSTEM_ANNOUNCEMENT = 'system_announcement',
}

export type NotificationSeverity = 'info' | 'warning' | 'error' | 'critical';

export interface Notification {
  id: string;
  user_id?: string | null;
  recipient_id?: string | null;
  org_id?: string | null;
  org_name?: string | null;
  scope?: 'organization' | 'personal';
  type: NotificationType | string;
  title: string;
  body?: string | null;
  message?: string | null;
  severity: NotificationSeverity;
  read: boolean;
  read_at?: string | null;
  resource_type?: string | null;
  resource_id?: string | null;
  scan_id?: string | null;
  event_key?: string | null;
  meta?: Record<string, unknown>;
  created_at?: string | null;
}

export interface NotificationListResponse {
  items: Notification[];
  total: number;
  unread_count: number;
  limit?: number;
  offset?: number;
}

export interface UnreadCountResponse {
  unread_count: number;
}

export interface MarkReadResponse {
  success: boolean;
  id: string;
}

export interface MarkAllReadResponse {
  success: boolean;
  updated_count: number;
}

export interface DeleteNotificationResponse {
  success: boolean;
  id: string;
}

export interface DeleteAllResponse {
  success: boolean;
  deleted_count: number;
}

export interface ListNotificationsOptions {
  unread_only?: boolean;
  limit?: number;
  offset?: number;
}
