/**
 * src/features/notifications/components/NotificationBell.tsx
 *
 * Notification Bell & Activity Center Popover for Pentoolkit V2 (FE-V2-NOTIFICATIONS-1).
 * Features:
 *   - Polled unread count badge (non-aggressive, background-paused)
 *   - Server-authoritative V2 notification list
 *   - Visual read/unread distinction and single / mark-all-read mutations
 *   - Safe deep-linking to scans, reports, and organization settings
 */

'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, BellOff, AlertCircle } from 'lucide-react';
import { useNotifications } from '../hooks/use-notifications';
import { useUnreadNotificationCount } from '../hooks/use-unread-notification-count';
import { useMarkNotificationRead } from '../hooks/use-mark-notification-read';
import { useMarkAllNotificationsRead } from '../hooks/use-mark-all-notifications-read';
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
        return notifications.filter(
          (n) =>
            n.type === 'report_ready' ||
            n.type === 'report_failed' ||
            n.type === 'report_blocked'
        );
      case 'scans':
        return notifications.filter(
          (n) =>
            n.type === 'scan_completed' ||
            n.type === 'scan_failed' ||
            n.type === 'critical_finding'
        );
      case 'invites':
        return notifications.filter(
          (n) =>
            n.type === 'org_invite_sent' ||
            n.type === 'org_invite_accepted' ||
            n.type === 'org_member_joined' ||
            n.type === 'org_member_removed'
        );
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
    markAllReadMutation.mutate();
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
        <Bell size={15} strokeWidth={1.5} />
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
            width: 420,
            background: 'var(--bg-card)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-lg, 8px)',
            boxShadow: 'var(--shadow-dropdown)',
            overflow: 'hidden',
            animation: 'sh-drop-in var(--duration-150, 150ms) var(--ease-standard)',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '14px 16px 0',
              borderBottom: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-elevated)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bell size={15} color="var(--text-secondary)" strokeWidth={1.5} />
                <span
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: 'var(--text-primary)',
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
                      color: 'var(--accent-primary)',
                      backgroundColor: 'var(--accent-subtle)',
                      border: '1px solid var(--accent-border)',
                      borderRadius: 'var(--radius-pill, 9999px)',
                      padding: '2px 8px',
                      letterSpacing: '0.02em',
                    }}
                  >
                    {unreadCount} new
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                {unreadCount > 0 && (
                  <button
                    className="sh-dd-action"
                    onClick={handleMarkAllRead}
                    disabled={markAllReadMutation.isPending}
                    title="Mark all as read"
                    style={{ cursor: 'pointer' }}
                  >
                    <CheckCheck size={11} /> Mark all read
                  </button>
                )}
              </div>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: 1, marginBottom: -1, overflowX: 'auto' }}>
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                    border: 'none',
                    borderBottom:
                      tab === t.id
                        ? '2px solid var(--accent-primary)'
                        : '2px solid transparent',
                    background: 'transparent',
                    color:
                      tab === t.id
                        ? 'var(--accent-primary)'
                        : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: tab === t.id ? 600 : 400,
                    transition: 'color var(--duration-150) var(--ease-standard)',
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
              scrollbarColor: 'var(--border-default) transparent',
            }}
          >
            {loading ? (
              <div
                style={{
                  padding: '32px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    border: '2px solid var(--border-default)',
                    borderTopColor: 'var(--accent-primary)',
                    animation: 'sh-spin 0.7s linear infinite',
                  }}
                />
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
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
                <AlertCircle size={20} color="var(--status-error)" />
                <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                  Failed to load notifications
                </p>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                  Please try again or select a valid organization context.
                </p>
              </div>
            ) : filtered.length === 0 ? (
              <div
                style={{
                  padding: '40px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 10,
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-default)',
                    backgroundColor: 'var(--bg-elevated)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <BellOff size={18} color="var(--text-muted)" strokeWidth={1.5} />
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                  }}
                >
                  {tab === 'unread' ? 'All caught up' : `No ${tab} notifications`}
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: 12,
                    color: 'var(--text-muted)',
                    lineHeight: 1.6,
                    maxWidth: 240,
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
                borderTop: '1px solid var(--border-default)',
                backgroundColor: 'var(--bg-elevated)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Showing {notifications.length} notifications
              </span>
              <Link
                href="/dashboard/scans"
                onClick={() => setOpen(false)}
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: 'var(--accent-primary)',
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
