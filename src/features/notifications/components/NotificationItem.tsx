/**
 * src/features/notifications/components/NotificationItem.tsx
 *
 * Notification row component for Pentoolkit V2 (FE-V2-NOTIFICATIONS-1).
 * Renders server-authoritative notification data with safe report actions,
 * read/unread indicators, and hover mark-as-read and delete buttons.
 */

'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck,
  FileText,
  FileX,
  Layers3,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  UserX,
  XCircle,
  Megaphone,
} from 'lucide-react';
import { timeAgo } from '@/lib/utils/time';
import type { Notification } from '../types';
import { AnnouncementReadModal } from './AnnouncementReadModal';

interface NotificationItemProps {
  notification: Notification;
  onMarkRead: (id: string) => void;
  onDelete?: (id: string) => void;
  onCloseDropdown?: () => void;
}

function getNotificationVisuals(notification: Notification) {
  const type = String(notification.type || '').toLowerCase();
  const sev = String(notification.severity || '').toLowerCase();

  switch (type) {
    case 'system_announcement':
      return {
        icon: Megaphone,
        color: sev === 'security' ? '#ef4444' : sev === 'maintenance' ? '#f59e0b' : '#a855f7',
        bg: sev === 'security' ? 'rgba(239, 68, 68, 0.14)' : sev === 'maintenance' ? 'rgba(245, 158, 11, 0.14)' : 'rgba(168, 85, 247, 0.14)',
      };
    case 'org_plan_updated':
      return {
        icon: Sparkles,
        color: sev === 'info' ? 'var(--accent-primary, #38bdf8)' : 'var(--status-success, #4ade80)',
        bg: 'var(--accent-subtle, rgba(56, 189, 248, 0.12))',
      };
    case 'org_quota_updated':
      return {
        icon: CreditCard,
        color: 'var(--status-warning, #fbbf24)',
        bg: 'var(--status-warning-bg, rgba(251, 191, 36, 0.12))',
      };
    case 'scheduled_scan_blocked':
      return {
        icon: Clock,
        color: 'var(--status-warning, #fbbf24)',
        bg: 'var(--status-warning-bg, rgba(251, 191, 36, 0.12))',
      };
    case 'report_ready':
      return {
        icon: FileCheck,
        color: 'var(--status-success, #4ade80)',
        bg: 'var(--status-success-bg, rgba(74, 222, 128, 0.12))',
      };
    case 'report_failed':
      return {
        icon: FileX,
        color: 'var(--status-error, #f87171)',
        bg: 'var(--status-error-bg, rgba(248, 113, 113, 0.12))',
      };
    case 'report_blocked':
      return {
        icon: ShieldAlert,
        color: 'var(--status-warning, #fbbf24)',
        bg: 'var(--status-warning-bg, rgba(251, 191, 36, 0.12))',
      };
    case 'scan_completed':
      if (
        notification.resource_type === 'bulk_scan' ||
        notification.meta?.bulk_scan_id ||
        notification.meta?.batch_id
      ) {
        if (sev === 'warning' || sev === 'error') {
          return {
            icon: Layers3,
            color: 'var(--status-warning, #fbbf24)',
            bg: 'var(--status-warning-bg, rgba(251, 191, 36, 0.12))',
          };
        }
        return {
          icon: Layers3,
          color: 'var(--status-info, #818cf8)',
          bg: 'rgba(129, 140, 248, 0.14)',
        };
      }
      if (sev === 'critical') {
        return {
          icon: AlertTriangle,
          color: 'var(--sev-critical-text, #f87171)',
          bg: 'var(--sev-critical-bg, rgba(248, 113, 113, 0.15))',
        };
      }
      if (sev === 'warning') {
        return {
          icon: ShieldAlert,
          color: 'var(--status-warning, #fbbf24)',
          bg: 'var(--status-warning-bg, rgba(251, 191, 36, 0.12))',
        };
      }
      if (sev === 'info') {
        return {
          icon: CheckCircle2,
          color: 'var(--status-info, #38bdf8)',
          bg: 'var(--status-info-bg, rgba(56, 189, 248, 0.12))',
        };
      }
      return {
        icon: CheckCircle2,
        color: 'var(--status-success, #4ade80)',
        bg: 'var(--status-success-bg, rgba(74, 222, 128, 0.12))',
      };
    case 'scan_failed':
      return {
        icon: XCircle,
        color: 'var(--status-error, #f87171)',
        bg: 'var(--status-error-bg, rgba(248, 113, 113, 0.12))',
      };
    case 'critical_finding':
      return {
        icon: AlertTriangle,
        color: 'var(--sev-critical-text, #f87171)',
        bg: 'var(--sev-critical-bg, rgba(248, 113, 113, 0.15))',
      };
    case 'org_member_removed':
      return {
        icon: UserX,
        color: 'var(--sev-medium-text, #fb923c)',
        bg: 'var(--sev-medium-bg, rgba(251, 146, 60, 0.12))',
      };
    case 'org_invite_sent':
    case 'org_invite_accepted':
      return {
        icon: UserPlus,
        color: 'var(--accent-primary, #38bdf8)',
        bg: 'var(--accent-subtle, rgba(56, 189, 248, 0.12))',
      };
    case 'org_member_joined':
      return {
        icon: Users,
        color: 'var(--accent-primary, #38bdf8)',
        bg: 'var(--accent-subtle, rgba(56, 189, 248, 0.12))',
      };
    default:
      if (sev === 'error' || sev === 'critical') {
        return {
          icon: AlertTriangle,
          color: 'var(--status-error, #f87171)',
          bg: 'var(--status-error-bg, rgba(248, 113, 113, 0.12))',
        };
      }
      if (sev === 'warning') {
        return {
          icon: ShieldAlert,
          color: 'var(--status-warning, #fbbf24)',
          bg: 'var(--status-warning-bg, rgba(251, 191, 36, 0.12))',
        };
      }
      return {
        icon: FileText,
        color: 'var(--accent-primary, #38bdf8)',
        bg: 'var(--accent-subtle, rgba(56, 189, 248, 0.12))',
      };
  }
}

export function NotificationItem({
  notification,
  onMarkRead,
  onDelete,
  onCloseDropdown,
}: NotificationItemProps) {
  const router = useRouter();
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const { icon: Icon, color, bg } = getNotificationVisuals(notification);

  const isAnnouncement =
    notification.type === 'system_announcement' ||
    notification.resource_type === 'announcement' ||
    !!notification.meta?.announcement_id;

  const isBulkScan =
    notification.resource_type === 'bulk_scan' ||
    Boolean(notification.meta?.bulk_scan_id) ||
    Boolean(notification.meta?.batch_id);

  const bulkScanId =
    (notification.resource_type === 'bulk_scan' ? notification.resource_id : null) ||
    (notification.meta?.bulk_scan_id as string | undefined) ||
    (notification.meta?.batch_id as string | undefined) ||
    null;

  const scanId =
    !isAnnouncement && !isBulkScan
      ? notification.scan_id ||
        (notification.meta?.scan_id as string | undefined) ||
        (notification.resource_type === 'scan' ? notification.resource_id : null)
      : null;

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

  const isBillingNotification =
    notification.type === 'org_plan_updated' ||
    notification.type === 'org_quota_updated' ||
    notification.resource_type === 'billing_plan';

  const isScheduledScan =
    notification.type === 'scheduled_scan_blocked' ||
    notification.resource_type === 'scheduled_scan';

  const handleClick = () => {
    if (!notification.read) {
      onMarkRead(notification.id);
    }

    if (isAnnouncement) {
      setShowAnnouncementModal(true);
      return;
    }

    if (onCloseDropdown) {
      onCloseDropdown();
    }

    // Safe navigation
    if (inviteUrl) {
      router.push(inviteUrl);
    } else if (isBulkScan) {
      if (bulkScanId) {
        router.push(`/dashboard/scans/bulk/${encodeURIComponent(bulkScanId)}`);
      } else {
        router.push('/dashboard/bulk-scans');
      }
    } else if (scanId) {
      router.push(`/dashboard/scans/${encodeURIComponent(scanId)}`);
    } else if (isScheduledScan) {
      const scheduleId = notification.resource_id || notification.meta?.scheduled_scan_id;
      if (scheduleId) {
        router.push(`/dashboard/scheduled-scans/${encodeURIComponent(String(scheduleId))}`);
      } else {
        router.push('/dashboard/scheduled-scans');
      }
    } else if (isBillingNotification) {
      router.push('/dashboard/billing');
    } else if (isReportNotification) {
      router.push('/dashboard/reports');
    } else if (isOrgNotification) {
      router.push('/dashboard/org-settings');
    }
  };

  const handleActionClick = (e: React.MouseEvent, action: () => void) => {
    e.preventDefault();
    e.stopPropagation();
    action();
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
        padding: '12px 16px',
        borderBottom: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.04))',
        borderLeft: notification.read ? '3px solid transparent' : `3px solid ${color}`,
        backgroundColor: notification.read ? 'transparent' : 'var(--bg-subtle, rgba(255, 255, 255, 0.02))',
        cursor:
          scanId ||
          isBulkScan ||
          isOrgNotification ||
          isReportNotification ||
          isScheduledScan ||
          isBillingNotification ||
          inviteUrl ||
          isAnnouncement
            ? 'pointer'
            : 'default',
        position: 'relative',
      }}
    >
      {/* Visual icon badge */}
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 'var(--radius-md, 7px)',
          backgroundColor: bg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          marginTop: 1,
        }}
      >
        <Icon size={15} style={{ color }} strokeWidth={1.8} />
      </div>

      {/* Main body content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <p
            style={{
              margin: 0,
              fontSize: 13,
              fontWeight: notification.read ? 400 : 600,
              color: 'var(--text-primary, #ffffff)',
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

          {/* Unread indicator / action buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            {!notification.read && (
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  backgroundColor: color,
                  flexShrink: 0,
                }}
              />
            )}

            <div className="notif-actions">
              {!notification.read && (
                <button
                  type="button"
                  className="notif-row-action-btn notif-row-action-btn--check"
                  title="Mark as read"
                  onClick={(e) => handleActionClick(e, () => onMarkRead(notification.id))}
                >
                  <Check size={13} strokeWidth={2.2} />
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  className="notif-row-action-btn notif-row-action-btn--delete"
                  title="Delete notification"
                  onClick={(e) => handleActionClick(e, () => onDelete(notification.id))}
                >
                  <Trash2 size={13} strokeWidth={1.75} />
                </button>
              )}
            </div>
          </div>
        </div>

        {displayText && (
          <p
            style={{
              margin: '3px 0 0',
              fontSize: 12,
              color: 'var(--text-muted, #94a3b8)',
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
            <span style={{ fontSize: 11, color: 'var(--text-muted, #64748b)' }}>
              {timeAgo(notification.created_at)}
            </span>
          )}

          {/* Workspace Scope Pill */}
          {notification.org_id && notification.org_id !== 'personal' ? (
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                padding: '1px 6px',
                borderRadius: 4,
                backgroundColor: 'rgba(56, 189, 248, 0.1)',
                color: 'var(--accent-primary, #38bdf8)',
                border: '1px solid rgba(56, 189, 248, 0.2)',
                lineHeight: '14px',
              }}
            >
              {notification.org_name || 'Org'}
            </span>
          ) : (
            <span
              style={{
                fontSize: 10,
                fontWeight: 500,
                padding: '1px 6px',
                borderRadius: 4,
                backgroundColor: 'rgba(148, 163, 184, 0.1)',
                color: 'var(--text-muted, #94a3b8)',
                border: '1px solid rgba(148, 163, 184, 0.2)',
                lineHeight: '14px',
              }}
            >
              Personal
            </span>
          )}

          {scanId && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 500,
                color: 'var(--accent-primary, #38bdf8)',
                textDecoration: 'none',
              }}
            >
              View scan →
            </span>
          )}
          {isBulkScan && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 500,
                color: 'var(--accent-primary, #818cf8)',
                textDecoration: 'none',
              }}
            >
              View batch →
            </span>
          )}
          {isScheduledScan && !scanId && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 500,
                color: 'var(--accent-primary, #38bdf8)',
                textDecoration: 'none',
              }}
            >
              View schedule →
            </span>
          )}
          {isBillingNotification && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 500,
                color: 'var(--accent-primary, #38bdf8)',
                textDecoration: 'none',
              }}
            >
              View billing →
            </span>
          )}
          {isOrgNotification && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 500,
                color: 'var(--accent-primary, #38bdf8)',
                textDecoration: 'none',
              }}
            >
              View org →
            </span>
          )}
          {isReportNotification && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 500,
                color: 'var(--accent-primary, #38bdf8)',
                textDecoration: 'none',
              }}
            >
              View reports →
            </span>
          )}
          {isAnnouncement && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: 'var(--accent-primary, #a855f7)',
                textDecoration: 'none',
              }}
            >
              Read announcement →
            </span>
          )}
        </div>
      </div>

      {/* In-App Announcement Reader Modal */}
      {isAnnouncement && (
        <AnnouncementReadModal
          notification={notification}
          open={showAnnouncementModal}
          onClose={() => setShowAnnouncementModal(false)}
        />
      )}
    </div>
  );
}

export default NotificationItem;
