'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, CheckCircle2, XCircle, AlertTriangle, BellOff, UserPlus, Users, UserX, Trash2 } from 'lucide-react';
import { useNotificationContext } from '@/contexts/notification-context';
import { timeAgo } from '@/lib/utils/time';
import type { AppNotification } from '@/hooks/use-notifications';

// ─── Types ────────────────────────────────────────────────────────────────────

type Tab = 'all' | 'unread' | 'scans' | 'findings' | 'invites';

// ─── Notification row ─────────────────────────────────────────────────────────
// Severity/status-token driven — no hardcoded colors, hover states via
// shell.css (.notif-row / .notif-actions).

function NotifRow({ n, onMarkRead, onDelete }: { n: AppNotification; onMarkRead: (id: string) => void; onDelete: (id: string) => void }) {
  const isRemoved = n.type === 'org_member_removed';
  const isInvite  = n.type === 'org_invite_sent' || n.type === 'org_invite_accepted' || n.type === 'org_member_joined';
  const isCrit    = n.type === 'critical_finding';
  const isOk      = n.type === 'scan_completed';

  const Icon  = isRemoved ? UserX
    : isInvite ? (n.type === 'org_member_joined' ? Users : UserPlus)
    : isCrit ? AlertTriangle : isOk ? CheckCircle2 : XCircle;
  const color = isRemoved ? 'var(--sev-medium-text)'
    : isInvite ? 'var(--accent-primary)'
    : isCrit ? 'var(--sev-critical-text)' : isOk ? 'var(--status-success)' : 'var(--status-error)';
  const bg    = isRemoved ? 'var(--sev-medium-bg)'
    : isInvite ? 'var(--accent-subtle)'
    : isCrit ? 'var(--sev-critical-bg)' : isOk ? 'var(--status-success-bg)' : 'var(--status-error-bg)';

  return (
    <div className="notif-row" style={{
      display: 'flex', alignItems: 'flex-start', gap: 12,
      padding: '13px 16px',
      borderBottom: '1px solid var(--border-subtle)',
      borderLeft: n.read ? '3px solid transparent' : `3px solid ${color}`,
      position: 'relative',
    }}>
      <div style={{
        width: 34, height: 34, borderRadius: 'var(--radius-md)',
        backgroundColor: bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0, marginTop: 1,
      }}>
        <Icon size={15} style={{ color }} strokeWidth={1.5} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <p style={{
            margin: 0, fontSize: 13, fontWeight: n.read ? 400 : 600,
            color: 'var(--text-primary)', lineHeight: 1.4, flex: 1,
            overflow: 'hidden', textOverflow: 'ellipsis',
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
          }}>
            {n.title}
          </p>
          {!n.read && <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: color, flexShrink: 0, marginTop: 5 }} />}
        </div>
        {n.body && (
          <p style={{
            margin: '3px 0 0', fontSize: 12, color: 'var(--text-muted)',
            lineHeight: 1.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {n.body}
          </p>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{timeAgo(n.created_at)}</span>
          {n.scan_id && (
            <Link href={`/dashboard/scans/${n.scan_id}`} style={{ fontSize: 11, fontWeight: 500, color: 'var(--accent-primary)', textDecoration: 'none' }}>
              View scan →
            </Link>
          )}
          {(isInvite || isRemoved) && (n.meta?.org_id as string) && (
            <Link href="/dashboard/org-settings" style={{ fontSize: 11, fontWeight: 500, color: 'var(--accent-primary)', textDecoration: 'none' }}>
              View org →
            </Link>
          )}
        </div>
      </div>
      <div className="notif-actions" style={{ display: 'flex', gap: 2, flexShrink: 0, marginTop: 2, opacity: 0 }}>
        {!n.read && (
          <button onClick={e => { e.stopPropagation(); onMarkRead(n.id); }} title="Mark as read" aria-label="Mark as read">
            <CheckCheck size={13} />
          </button>
        )}
        <button onClick={e => { e.stopPropagation(); onDelete(n.id); }} title="Dismiss" aria-label="Dismiss notification">
          <Trash2 size={12} />
        </button>
      </div>
    </div>
  );
}

// ─── NotificationBell (Activity Center) ──────────────────────────────────────

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [tab,  setTab]  = useState<Tab>('all');
  const wrapRef = useRef<HTMLDivElement>(null);
  const { notifications, unread_count, loading, markRead, deleteNotification, deleteAll } = useNotificationContext();

  useEffect(() => {
    const onMouse = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false); };
    const onKey   = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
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
      case 'unread':   return notifications.filter(n => !n.read);
      case 'scans':    return notifications.filter(n => n.type === 'scan_completed' || n.type === 'scan_failed');
      case 'findings': return notifications.filter(n => n.type === 'critical_finding');
      case 'invites':  return notifications.filter(n => n.type === 'org_invite_sent' || n.type === 'org_invite_accepted' || n.type === 'org_member_joined' || n.type === 'org_member_removed');
      default:         return notifications;
    }
  }, [notifications, tab]);

  const unreadInTab = useMemo(() => filtered.filter(n => !n.read).length, [filtered]);

  const TABS: { id: Tab; label: string }[] = [
    { id: 'all',      label: 'All'      },
    { id: 'unread',   label: `Unread${unread_count > 0 ? ` (${unread_count})` : ''}` },
    { id: 'scans',    label: 'Scans'    },
    { id: 'findings', label: 'Findings' },
    { id: 'invites',  label: 'Invites'  },
  ];

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>

      {/* ── Bell button ── */}
      <button
        className={open ? 'sh-icon-btn sh-icon-btn--active' : 'sh-icon-btn'}
        onClick={() => setOpen(v => !v)}
        aria-label={`Activity center${unread_count > 0 ? `, ${unread_count} unread` : ''}`}
        aria-expanded={open}
      >
        <Bell size={15} strokeWidth={1.5} />
        {unread_count > 0 && (
          <span className="sh-notif-badge">
            {unread_count > 99 ? '99+' : unread_count}
          </span>
        )}
      </button>

      {/* ── Dropdown panel ── */}
      {open && (
        <div role="dialog" aria-label="Activity center" aria-modal="true"
          style={{
            position: 'absolute', top: 'calc(100% + 8px)', right: 0, zIndex: 'var(--z-popover)',
            width: 420,
            background: 'var(--bg-card)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-dropdown)',
            overflow: 'hidden',
            animation: 'sh-drop-in var(--duration-150) var(--ease-standard)',
          }}
        >
          {/* Header */}
          <div style={{ padding: '14px 16px 0', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bell size={15} color="var(--text-secondary)" strokeWidth={1.5} />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                  Notifications
                </span>
                {unread_count > 0 && (
                  <span style={{
                    fontSize: 10, fontWeight: 700,
                    color: 'var(--accent-primary)',
                    backgroundColor: 'var(--accent-subtle)',
                    border: '1px solid var(--accent-border)',
                    borderRadius: 'var(--radius-pill)', padding: '2px 8px',
                    letterSpacing: '0.02em',
                  }}>
                    {unread_count} new
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {unreadInTab > 0 && (
                  <button className="sh-dd-action" onClick={() => markRead()} title="Mark all as read">
                    <CheckCheck size={11} /> Mark all read
                  </button>
                )}
                {notifications.length > 0 && (
                  <button className="sh-dd-action sh-dd-action--danger" onClick={() => deleteAll()} title="Clear all notifications">
                    <Trash2 size={11} /> Clear all
                  </button>
                )}
              </div>
            </div>

            {/* Tab bar */}
            <div style={{ display: 'flex', gap: 1, marginBottom: -1 }}>
              {TABS.map(t => (
                <button key={t.id} onClick={() => setTab(t.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                    border: 'none',
                    borderBottom: tab === t.id ? '2px solid var(--accent-primary)' : '2px solid transparent',
                    background: 'transparent',
                    color: tab === t.id ? 'var(--accent-primary)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontSize: 12, fontWeight: tab === t.id ? 600 : 400,
                    transition: 'color var(--duration-150) var(--ease-standard)',
                    fontFamily: 'var(--font-sans)',
                    whiteSpace: 'nowrap',
                  }}
                >{t.label}</button>
              ))}
            </div>
          </div>

          {/* List */}
          <div style={{ maxHeight: 420, overflowY: 'auto', scrollbarWidth: 'thin', scrollbarColor: 'var(--border-default) transparent' }}>
            {loading ? (
              <div style={{ padding: '32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 20, height: 20, borderRadius: '50%', border: '2px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', animation: 'sh-spin 0.7s linear infinite' }} />
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Loading…</span>
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ padding: '40px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}>
                <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <BellOff size={18} color="var(--text-muted)" strokeWidth={1.5} />
                </div>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                  {tab === 'unread' ? 'All caught up' : `No ${tab} notifications`}
                </p>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6, maxWidth: 240 }}>
                  {tab === 'unread' ? "You're all up to date."
                    : tab === 'invites' ? 'Invite and membership events appear here.'
                    : 'Scan and finding events appear here.'}
                </p>
              </div>
            ) : (
              filtered.map(n => <NotifRow key={n.id} n={n} onMarkRead={id => markRead([id])} onDelete={deleteNotification} />)
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div style={{
              padding: '10px 16px',
              borderTop: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-elevated)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Showing last {notifications.length} events
              </span>
              <Link href="/dashboard/scans" onClick={() => setOpen(false)}
                style={{ fontSize: 12, fontWeight: 500, color: 'var(--accent-primary)', textDecoration: 'none' }}>
                All scans →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
