/**
 * src/features/notifications/components/NotificationBell.tsx
 *
 * Notification Bell & Activity Center Popover for Pentoolkit V2 (FE-V2-NOTIFICATIONS-1).
 * Features:
 *   - Polled unread count badge (non-aggressive, background-paused, animated)
 *   - Server-authoritative V2 notification list
 *   - "Mark all read" and "Clear all / Delete all" bulk action controls
 *   - Single notification read & delete actions with micro-animations
 *   - Safe deep-linking to scans, reports, and organization settings
 */

'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, Trash2, BellOff, AlertCircle, Loader2 } from 'lucide-react';
import { useNotifications } from '../hooks/use-notifications';
import { useUnreadNotificationCount } from '../hooks/use-unread-notification-count';
import { useMarkNotificationRead } from '../hooks/use-mark-notification-read';
import { useMarkAllNotificationsRead } from '../hooks/use-mark-all-notifications-read';
import { useDeleteNotification } from '../hooks/use-delete-notification';
import { useDeleteAllNotifications } from '../hooks/use-delete-all-notifications';
import { NotificationItem } from './NotificationItem';
import type { Notification } from '../types';

type Tab = 'all' | 'unread' | 'reports' | 'scans' | 'invites';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('all');
  const wrapRef = useRef<HTMLDivElement>(null);

  // Unread count hook (polled every 20s while active)
  const { data: countData } = useUnreadNotificationCount();
  const unreadCount = countData?.unread_count ?? 0;

  // Notification list hook (fetched when component is active / dropdown open)
  const {
    data: listData,
    isLoading: loading,
    isError,
    refetch,
  } = useNotifications({
    limit: 50,
  });

  const notifications: Notification[] = listData?.items ?? [];

  // Mutations
  const markReadMutation = useMarkNotificationRead();
  const markAllReadMutation = useMarkAllNotificationsRead();
  const deleteMutation = useDeleteNotification();
  const deleteAllMutation = useDeleteAllNotifications();

  // Refetch when dropdown opens
  useEffect(() => {
    if (open) {
      refetch();
    }
  }, [open, refetch]);

  // Click-outside and Escape key handlers
  useEffect(() => {
    const onMouse = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', onMouse);
      document.addEventListener('keydown', onKey);
    }
    return () => {
      document.removeEventListener('mousedown', onMouse);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const filtered = useMemo(() => {
    switch (tab) {
      case 'unread':
        return notifications.filter((n) => !n.read);
      case 'reports':
        return notifications.filter((n) => {
          const t = String(n.type || '').toLowerCase();
          return t.includes('report');
        });
      case 'scans':
        return notifications.filter((n) => {
          const t = String(n.type || '').toLowerCase();
          return (
            t === 'scan_completed' ||
            t === 'scan_failed' ||
            t === 'critical_finding' ||
            t === 'scheduled_scan_blocked' ||
            t.includes('scan')
          );
        });
      case 'invites':
        return notifications.filter((n) => {
          const t = String(n.type || '').toLowerCase();
          return t.includes('org') || t.includes('invite') || t.includes('member');
        });
      default:
        return notifications;
    }
  }, [notifications, tab]);

  const TABS: { id: Tab; label: string }[] = [
    { id: 'all', label: 'All' },
    {
      id: 'unread',
      label: `Unread${unreadCount > 0 ? ` (${unreadCount})` : ''}`,
    },
    { id: 'reports', label: 'Reports' },
    { id: 'scans', label: 'Scans' },
    { id: 'invites', label: 'Invites' },
  ];

  const handleMarkRead = (id: string) => {
    markReadMutation.mutate(id);
  };

  const handleMarkAllRead = () => {
    if (unreadCount > 0 && !markAllReadMutation.isPending) {
      markAllReadMutation.mutate();
    }
  };

  const handleDeleteNotification = (id: string) => {
    deleteMutation.mutate(id);
  };

  const handleDeleteAll = () => {
    if (notifications.length > 0 && !deleteAllMutation.isPending) {
      deleteAllMutation.mutate();
    }
  };

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      {/* Bell toggle button */}
      <button
        className={open ? 'sh-icon-btn sh-icon-btn--active' : 'sh-icon-btn'}
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
      >
        <span className="sh-bell-icon" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
          <Bell size={16} strokeWidth={1.75} />
        </span>
        {unreadCount > 0 && (
          <span className="sh-notif-badge">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Popover dropdown panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Activity center"
          aria-modal="true"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            zIndex: 'var(--z-popover, 1000)',
            width: 440,
            maxWidth: 'calc(100vw - 24px)',
            background: 'var(--bg-card, #0f131a)',
            border: '1px solid var(--border-strong, rgba(255, 255, 255, 0.12))',
            borderRadius: 'var(--radius-lg, 10px)',
            boxShadow: '0 20px 40px -12px rgba(0, 0, 0, 0.6), 0 0 1px 1px rgba(255, 255, 255, 0.05)',
            overflow: 'hidden',
            animation: 'sh-drop-in var(--duration-150, 150ms) var(--ease-standard)',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '14px 16px 0',
              borderBottom: '1px solid var(--border-default, rgba(255, 255, 255, 0.08))',
              backgroundColor: 'var(--bg-elevated, #161b24)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <Bell size={15} color="var(--accent-primary, #38bdf8)" strokeWidth={1.75} />
                <span
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: 'var(--text-primary, #ffffff)',
                    letterSpacing: '-0.02em',
                  }}
                >
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: 'var(--accent-primary, #38bdf8)',
                      backgroundColor: 'var(--accent-subtle, rgba(56, 189, 248, 0.12))',
                      border: '1px solid var(--accent-border, rgba(56, 189, 248, 0.3))',
                      borderRadius: 'var(--radius-pill, 9999px)',
                      padding: '1px 7px',
                      letterSpacing: '0.02em',
                    }}
                  >
                    {unreadCount} new
                  </span>
                )}
              </div>

              {/* Action Buttons: Mark All Read & Clear All */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {unreadCount > 0 && (
                  <button
                    className="sh-notif-btn sh-notif-btn--mark-read"
                    onClick={handleMarkAllRead}
                    disabled={markAllReadMutation.isPending}
                    title="Mark all notifications as read"
                    type="button"
                  >
                    {markAllReadMutation.isPending ? (
                      <Loader2 size={12} className="sh-spin" />
                    ) : (
                      <CheckCheck size={12} strokeWidth={2} />
                    )}
                    <span>Mark all read</span>
                  </button>
                )}

                {notifications.length > 0 && (
                  <button
                    className="sh-notif-btn sh-notif-btn--delete-all"
                    onClick={handleDeleteAll}
                    disabled={deleteAllMutation.isPending}
                    title="Delete all notifications"
                    type="button"
                  >
                    {deleteAllMutation.isPending ? (
                      <Loader2 size={12} className="sh-spin" />
                    ) : (
                      <Trash2 size={12} strokeWidth={1.75} />
                    )}
                    <span>Clear all</span>
                  </button>
                )}
              </div>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: 1, marginBottom: -1, overflowX: 'auto', scrollbarWidth: 'none' }}>
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  type="button"
                  style={{
                    padding: '7px 12px',
                    borderRadius: 'var(--radius-sm, 6px) var(--radius-sm, 6px) 0 0',
                    border: 'none',
                    borderBottom:
                      tab === t.id
                        ? '2px solid var(--accent-primary, #38bdf8)'
                        : '2px solid transparent',
                    background: 'transparent',
                    color:
                      tab === t.id
                        ? 'var(--accent-primary, #38bdf8)'
                        : 'var(--text-muted, #94a3b8)',
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: tab === t.id ? 600 : 400,
                    transition: 'all var(--duration-150, 150ms) var(--ease-standard)',
                    fontFamily: 'var(--font-sans)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* List Content */}
          <div
            style={{
              maxHeight: 420,
              overflowY: 'auto',
              scrollbarWidth: 'thin',
              scrollbarColor: 'var(--border-default, rgba(255, 255, 255, 0.1)) transparent',
            }}
          >
            {loading ? (
              <div
                style={{
                  padding: '36px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    border: '2px solid var(--border-default, rgba(255, 255, 255, 0.1))',
                    borderTopColor: 'var(--accent-primary, #38bdf8)',
                    animation: 'sh-spin 0.7s linear infinite',
                  }}
                />
                <span style={{ fontSize: 12, color: 'var(--text-muted, #94a3b8)' }}>
                  Loading notifications…
                </span>
              </div>
            ) : isError ? (
              <div
                style={{
                  padding: '32px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 8,
                  textAlign: 'center',
                }}
              >
                <AlertCircle size={22} color="var(--status-error, #f87171)" />
                <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-primary, #ffffff)' }}>
                  Failed to load notifications
                </p>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted, #94a3b8)' }}>
                  Please try again or select a valid organization context.
                </p>
              </div>
            ) : filtered.length === 0 ? (
              <div
                style={{
                  padding: '44px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 10,
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 'var(--radius-md, 8px)',
                    border: '1px solid var(--border-default, rgba(255, 255, 255, 0.08))',
                    backgroundColor: 'var(--bg-elevated, #161b24)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <BellOff size={20} color="var(--text-muted, #64748b)" strokeWidth={1.5} />
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--text-primary, #ffffff)',
                  }}
                >
                  {tab === 'unread' ? 'All caught up' : `No ${tab} notifications`}
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: 12,
                    color: 'var(--text-muted, #94a3b8)',
                    lineHeight: 1.5,
                    maxWidth: 260,
                  }}
                >
                  {tab === 'unread'
                    ? "You're all up to date."
                    : tab === 'reports'
                    ? 'Report lifecycle events will appear here.'
                    : tab === 'invites'
                    ? 'Invite and membership events appear here.'
                    : 'Scan and finding events appear here.'}
                </p>
              </div>
            ) : (
              filtered.map((n) => (
                <NotificationItem
                  key={n.id}
                  notification={n}
                  onMarkRead={handleMarkRead}
                  onDelete={handleDeleteNotification}
                  onCloseDropdown={() => setOpen(false)}
                />
              ))
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div
              style={{
                padding: '10px 16px',
                borderTop: '1px solid var(--border-default, rgba(255, 255, 255, 0.08))',
                backgroundColor: 'var(--bg-elevated, #161b24)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontSize: 11, color: 'var(--text-muted, #94a3b8)' }}>
                Showing {filtered.length} of {notifications.length} notification{notifications.length === 1 ? '' : 's'}
              </span>
              <Link
                href="/dashboard/scans"
                onClick={() => setOpen(false)}
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: 'var(--accent-primary, #38bdf8)',
                  textDecoration: 'none',
                }}
              >
                All scans →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
