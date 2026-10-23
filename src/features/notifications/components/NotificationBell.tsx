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
import { Bell, CheckCheck, Trash2, BellOff, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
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

  const notifications: Notification[] = useMemo(() => listData?.items ?? [], [listData?.items]);

  // Compute unread count directly from the loaded notifications list
  const unreadListCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  // Effective unread count: when notification list is loaded, unreadListCount is authoritative;
  // otherwise fallback to polled unreadCount from backend.
  const effectiveUnreadCount = useMemo(() => {
    if (listData && Array.isArray(listData.items)) {
      return unreadListCount;
    }
    return unreadCount;
  }, [listData, unreadListCount, unreadCount]);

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
          return (
            t.includes('org') ||
            t.includes('invite') ||
            t.includes('member') ||
            t.includes('plan') ||
            t.includes('quota')
          );
        });
      default:
        return notifications;
    }
  }, [notifications, tab]);

  const TABS: { id: Tab; label: string }[] = [
    { id: 'all', label: 'All' },
    {
      id: 'unread',
      label: `Unread${effectiveUnreadCount > 0 ? ` (${effectiveUnreadCount})` : ''}`,
    },
    { id: 'reports', label: 'Reports' },
    { id: 'scans', label: 'Scans' },
    { id: 'invites', label: 'Invites' },
  ];

  const handleMarkRead = (id: string) => {
    markReadMutation.mutate(id);
  };

  const handleMarkAllRead = () => {
    if (effectiveUnreadCount > 0 && !markAllReadMutation.isPending) {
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
    <div ref={wrapRef} className="relative">
      {/* Bell toggle button */}
      <button
        className={open ? 'sh-icon-btn sh-icon-btn--active' : 'sh-icon-btn'}
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications${effectiveUnreadCount > 0 ? `, ${effectiveUnreadCount} unread` : ''}`}
        aria-expanded={open}
      >
        <span className="sh-bell-icon" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
          <Bell size={16} strokeWidth={1.75} />
        </span>
        {effectiveUnreadCount > 0 && (
          <span className="sh-notif-badge">
            {effectiveUnreadCount > 99 ? '99+' : effectiveUnreadCount}
          </span>
        )}
      </button>

      {/* Mobile backdrop for outside dismiss */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-[999] sm:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Popover dropdown panel — Viewport-aware fixed on mobile, absolute on desktop */}
      {open && (
        <div
          role="dialog"
          aria-label="Activity center"
          aria-modal="true"
          className="fixed left-3 right-3 top-16 sm:left-auto sm:right-0 sm:top-[calc(100%+8px)] sm:absolute sm:w-[440px] max-h-[85vh] sm:max-h-[540px] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-strong)] shadow-2xl overflow-hidden flex flex-col z-[1000] animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
            <div className="flex items-center justify-between p-3 sm:p-4 gap-2 flex-wrap sm:flex-nowrap">
              <div className="flex items-center gap-2 flex-shrink-0">
                <Bell size={16} className="text-[var(--accent-primary)]" strokeWidth={2} />
                <span className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                  Notifications
                </span>
                {effectiveUnreadCount > 0 && (
                  <span className="text-[10px] font-bold font-mono text-[var(--accent-primary-text)] bg-[var(--accent-subtle)] border border-[var(--accent-border)] rounded-full px-2 py-0.5">
                    {effectiveUnreadCount} new
                  </span>
                )}
              </div>

              {/* Action Buttons: Mark All Read & Clear All */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                {effectiveUnreadCount > 0 && (
                  <button
                    className="sh-notif-btn sh-notif-btn--mark-read text-xs"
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
                    className="sh-notif-btn sh-notif-btn--delete-all text-xs"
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
            <div className="flex gap-1 px-3 sm:px-4 -mb-px overflow-x-auto no-scrollbar">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  type="button"
                  className={`px-3 py-2 text-xs font-semibold whitespace-nowrap transition-all border-b-2 cursor-pointer ${
                    tab === t.id
                      ? 'border-[var(--accent-primary)] text-[var(--accent-primary-text)] font-bold'
                      : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* List Content */}
          <div className="flex-1 overflow-y-auto min-h-0 divide-y divide-[var(--border-subtle)]">
            {loading ? (
              <div className="p-8 flex flex-col items-center justify-center gap-2.5 text-center">
                <div className="w-5 h-5 rounded-full border-2 border-[var(--border-default)] border-t-[var(--accent-primary)] animate-spin" />
                <span className="text-xs text-[var(--text-muted)]">Loading notifications…</span>
              </div>
            ) : isError ? (
              <div className="ptk-modal-in p-8 sm:p-10 flex flex-col items-center justify-center gap-3 text-center">
                <div className="w-12 h-12 rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-dim)] flex items-center justify-center text-[var(--danger-text)]">
                  <AlertCircle size={20} strokeWidth={1.75} />
                </div>
                <div className="space-y-1">
                  <p className="m-0 text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    Failed to load notifications
                  </p>
                  <p className="m-0 text-xs text-[var(--text-muted)]">
                    Please try again or check your connection.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-2 bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-[var(--text-primary)] text-xs font-bold rounded-xl border border-[var(--border-default)] transition-all duration-150 cursor-pointer hover:-translate-y-px"
                >
                  <RefreshCw size={12} />
                  <span>Retry</span>
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-8 sm:p-10 flex flex-col items-center justify-center gap-2.5 text-center">
                <div className="w-12 h-12 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-muted)] shadow-2xs">
                  <BellOff size={20} strokeWidth={1.5} />
                </div>
                <p className="m-0 text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                  {tab === 'unread' ? 'All caught up' : `No ${tab} notifications`}
                </p>
                <p className="m-0 text-xs text-[var(--text-muted)] leading-relaxed max-w-xs">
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
            <div className="p-3 sm:px-4 sm:py-2.5 border-t border-[var(--border-default)] bg-[var(--bg-elevated)] flex items-center justify-between">
              <span className="text-[11px] text-[var(--text-muted)] font-mono">
                {filtered.length} of {notifications.length} notification{notifications.length === 1 ? '' : 's'}
              </span>
              <Link
                href="/dashboard/scans"
                onClick={() => setOpen(false)}
                className="text-xs font-bold text-[var(--accent-primary-text)] hover:underline no-underline"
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
