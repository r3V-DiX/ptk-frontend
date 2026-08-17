/**
 * src/features/notifications/components/NotificationItem.tsx
 *
 * Notification row component for Pentoolkit V2 (FE-V2-NOTIFICATIONS-1).
 * Renders server-authoritative notification data with safe report actions
 * and read/unread indicators.
 */

'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck,
  FileText,
  FileX,
  Lock,
  ShieldAlert,
  UserPlus,
  Users,
  UserX,
  XCircle,
} from 'lucide-react';
import { timeAgo } from '@/lib/utils/time';
import type { Notification } from '../types';

interface NotificationItemProps {
  notification: Notification;
  onMarkRead: (id: string) => void;
  onCloseDropdown?: () => void;
}

function getNotificationVisuals(notification: Notification) {
  const type = notification.type;
  const sev = notification.severity;

  switch (type) {
    case 'report_ready':
      return {
        icon: FileCheck,
        color: 'var(--status-success)',
        bg: 'var(--status-success-bg)',
      };
    case 'report_failed':
      return {
        icon: FileX,
        color: 'var(--status-error)',
        bg: 'var(--status-error-bg)',
      };
    case 'report_blocked':
      return {
        icon: ShieldAlert,
        color: 'var(--status-warning)',
        bg: 'var(--status-warning-bg)',
      };
    case 'scan_completed':
      return {
        icon: CheckCircle2,
        color: 'var(--status-success)',
        bg: 'var(--status-success-bg)',
      };
    case 'scan_failed':
      return {
        icon: XCircle,
        color: 'var(--status-error)',
        bg: 'var(--status-error-bg)',
      };
    case 'critical_finding':
      return {
        icon: AlertTriangle,
        color: 'var(--sev-critical-text)',
        bg: 'var(--sev-critical-bg)',
      };
    case 'org_member_removed':
      return {
        icon: UserX,
        color: 'var(--sev-medium-text)',
        bg: 'var(--sev-medium-bg)',
      };
    case 'org_invite_sent':
    case 'org_invite_accepted':
      return {
        icon: UserPlus,
        color: 'var(--accent-primary)',
        bg: 'var(--accent-subtle)',
      };
    case 'org_member_joined':
      return {
        icon: Users,
        color: 'var(--accent-primary)',
        bg: 'var(--accent-subtle)',
      };
    default:
      if (sev === 'error' || sev === 'critical') {
        return {
          icon: AlertTriangle,
          color: 'var(--status-error)',
          bg: 'var(--status-error-bg)',
        };
      }
      if (sev === 'warning') {
        return {
          icon: ShieldAlert,
          color: 'var(--status-warning)',
          bg: 'var(--status-warning-bg)',
        };
      }
      return {
        icon: FileText,
        color: 'var(--accent-primary)',
        bg: 'var(--accent-subtle)',
      };
  }
}

export function NotificationItem({
  notification,
  onMarkRead,
  onCloseDropdown,
}: NotificationItemProps) {
  const router = useRouter();
  const { icon: Icon, color, bg } = getNotificationVisuals(notification);

  const scanId =
    notification.scan_id ||
    (notification.meta?.scan_id as string | undefined) ||
    (notification.resource_type === 'scan' ? notification.resource_id : null);

  const inviteUrl =
    (notification.meta?.invite_url as string | undefined) ||
    (notification.meta?.token ? `/join?token=${notification.meta.token}` : null);

  const isReportNotification =
    notification.type === 'report_ready' ||
    notification.type === 'report_failed' ||
    notification.type === 'report_blocked' ||
    notification.resource_type === 'report' ||
    !!notification.meta?.report_id;

  const isOrgNotification =
    notification.type === 'org_invite_sent' ||
    notification.type === 'org_invite_accepted' ||
    notification.type === 'org_member_joined' ||
    notification.type === 'org_member_removed';

  const handleClick = () => {
    if (!notification.read) {
      onMarkRead(notification.id);
    }
    if (onCloseDropdown) {
      onCloseDropdown();
    }

    // Safe navigation
    if (inviteUrl) {
      router.push(inviteUrl);
    } else if (scanId) {
      router.push(`/dashboard/scans/${encodeURIComponent(scanId)}`);
    } else if (isReportNotification) {
      router.push('/dashboard/reports');
    } else if (isOrgNotification) {
      router.push('/dashboard/org-settings');
    }
  };

  const displayText = notification.body || notification.message;

  return (
    <div
      className="notif-row"
      onClick={handleClick}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 12,
        padding: '13px 16px',
        borderBottom: '1px solid var(--border-subtle)',
        borderLeft: notification.read ? '3px solid transparent' : `3px solid ${color}`,
        backgroundColor: notification.read ? 'transparent' : 'var(--bg-subtle, rgba(255,255,255,0.02))',
        cursor: scanId || isOrgNotification ? 'pointer' : 'default',
        position: 'relative',
        transition: 'background-color 0.15s ease',
      }}
    >
      <div
        style={{
          width: 34,
          height: 34,
          borderRadius: 'var(--radius-md, 6px)',
          backgroundColor: bg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          marginTop: 1,
        }}
      >
        <Icon size={16} style={{ color }} strokeWidth={1.75} />
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <p
            style={{
              margin: 0,
              fontSize: 13,
              fontWeight: notification.read ? 400 : 600,
              color: 'var(--text-primary)',
              lineHeight: 1.4,
              flex: 1,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
            }}
          >
            {notification.title}
          </p>
          {!notification.read && (
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                backgroundColor: color,
                flexShrink: 0,
                marginTop: 5,
              }}
            />
          )}
        </div>

        {displayText && (
          <p
            style={{
              margin: '3px 0 0',
              fontSize: 12,
              color: 'var(--text-muted)',
              lineHeight: 1.5,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {displayText}
          </p>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
          {notification.created_at && (
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {timeAgo(notification.created_at)}
            </span>
          )}
          {scanId && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 500,
                color: 'var(--accent-primary)',
                textDecoration: 'none',
              }}
            >
              View scan →
            </span>
          )}
          {isOrgNotification && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 500,
                color: 'var(--accent-primary)',
                textDecoration: 'none',
              }}
            >
              View org →
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default NotificationItem;
