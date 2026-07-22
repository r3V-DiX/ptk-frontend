'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, CheckCircle2, XCircle, AlertTriangle, BellOff, Filter } from 'lucide-react';
import { useNotificationContext } from '@/contexts/notification-context';
import { timeAgo } from '@/lib/utils/time';
import type { AppNotification } from '@/hooks/use-notifications';

// ─── Types ────────────────────────────────────────────────────────────────────

type Tab = 'all' | 'unread' | 'scans' | 'findings';

// ─── Notification row ─────────────────────────────────────────────────────────

function NotifRow({ n, onMarkRead }: { n: AppNotification; onMarkRead: (id: string) => void }) {
  const isCrit = n.type === 'critical_finding';
  const isOk   = n.type === 'scan_completed';
  const Icon   = isCrit ? AlertTriangle : isOk ? CheckCircle2 : XCircle;
  const color  = isCrit ? 'var(--sev-critical-text)' : isOk ? '#22c55e' : '#ef4444';
  const bg     = isCrit ? 'var(--sev-critical-bg)'   : isOk ? 'rgba(34,197,94,0.10)' : 'rgba(239,68,68,0.10)';

  return (
    <div className="notif-row" style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '11px 14px', borderBottom: '1px solid var(--border-subtle)', borderLeft: n.read ? '2px solid transparent' : `2px solid ${color}`, background: 'transparent', transition: 'background 120ms ease', position: 'relative' }}>
      <div style={{ width: 28, height: 28, borderRadius: 'var(--radius-md)', backgroundColor: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
        <Icon size={12} style={{ color }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
          <p style={{ margin: 0, fontSize: 12, fontWeight: n.read ? 400 : 600, color: 'var(--text-primary)', lineHeight: 1.4, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
            {n.title}
          </p>
          {!n.read && <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: color, flexShrink: 0, marginTop: 4 }} />}
        </div>
        {n.body && <p style={{ margin: '2px 0 0', fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.body}</p>}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
          <span style={{ fontSize: 9, color: 'var(--text-muted)', letterSpacing: '0.02em' }}>{timeAgo(n.created_at)}</span>
          {n.scan_id && <Link href={`/dashboard/scans/${n.scan_id}`} style={{ fontSize: 10, fontWeight: 500, color: 'var(--accent-primary)', textDecoration: 'none' }}>View scan →</Link>}
        </div>
      </div>
      {!n.read && (
        <button onClick={e => { e.stopPropagation(); onMarkRead(n.id); }} title="Mark as read" className="notif-mark-btn"
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', color: 'var(--text-muted)', flexShrink: 0, borderRadius: 'var(--radius-xs)', opacity: 0, transition: 'opacity 120ms ease', marginTop: 2 }}>
          <CheckCheck size={11} />
        </button>
      )}
    </div>
  );
}

// ─── NotificationBell (Activity Center) ──────────────────────────────────────

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [tab,  setTab]  = useState<Tab>('all');
  const wrapRef = useRef<HTMLDivElement>(null);
  const { notifications, unread_count, loading, markRead } = useNotificationContext();

  useEffect(() => {
    const h = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false); };
    if (open) document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);

  const filtered = useMemo(() => {
    switch (tab) {
      case 'unread':   return notifications.filter(n => !n.read);
      case 'scans':    return notifications.filter(n => n.type === 'scan_completed' || n.type === 'scan_failed');
      case 'findings': return notifications.filter(n => n.type === 'critical_finding');
      default:         return notifications;
    }
  }, [notifications, tab]);

  const unreadInTab = useMemo(() => filtered.filter(n => !n.read).length, [filtered]);

  const TABS: { id: Tab; label: string }[] = [
    { id: 'all',      label: 'All'      },
    { id: 'unread',   label: `Unread${unread_count > 0 ? ` (${unread_count})` : ''}` },
    { id: 'scans',    label: 'Scans'    },
    { id: 'findings', label: 'Findings' },
  ];

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      {/* Bell button */}
      <button
        onClick={() => setOpen(v => !v)}
        aria-label={`Activity center${unread_count > 0 ? `, ${unread_count} unread` : ''}`}
        aria-expanded={open}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 8, border: open ? '1px solid var(--accent-border)' : 'none', backgroundColor: open ? 'var(--accent-subtle)' : 'transparent', color: open ? 'var(--accent-primary)' : 'var(--text-secondary)', cursor: 'pointer', flexShrink: 0, position: 'relative', transition: 'background 0.18s ease, color 0.18s ease' }}
        onMouseEnter={e => { if (!open) { (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; } }}
        onMouseLeave={e => { if (!open) { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; } }}
      >
        <Bell size={14} strokeWidth={1.5} />
        {unread_count > 0 && (
          <span style={{ position: 'absolute', top: -4, right: -4, minWidth: 16, height: 16, padding: '0 3px', borderRadius: 999, backgroundColor: '#ef4444', color: '#fff', fontSize: 8, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid var(--bg-card)' }}>
            {unread_count > 99 ? '99+' : unread_count}
          </span>
        )}
      </button>

      {open && (
        <div role="dialog" aria-label="Activity center"
          style={{ position: 'absolute', top: 'calc(100% + 10px)', right: 0, zIndex: 200, width: 380, background: 'var(--bg-card)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-lg)', boxShadow: '0 16px 48px rgba(0,0,0,0.45), 0 0 0 1px rgba(99,102,241,0.06)', overflow: 'hidden', animation: 'shell-drop 0.14s cubic-bezier(0.16,1,0.3,1)' }}
        >
          {/* Header */}
          <div style={{ padding: '11px 14px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>Activity</span>
                {unread_count > 0 && <span style={{ fontSize: 9, fontWeight: 700, color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', borderRadius: 99, padding: '2px 6px', letterSpacing: '0.04em' }}>{unread_count} NEW</span>}
              </div>
              <div style={{ display: 'flex', gap: 5 }}>
                {unreadInTab > 0 && (
                  <button onClick={() => markRead()} title="Mark visible as read"
                    style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'none', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: 10, fontWeight: 500, color: 'var(--text-muted)', padding: '3px 7px', transition: 'all 120ms ease' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'none'; (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}
                  >
                    <CheckCheck size={10} /> Mark all read
                  </button>
                )}
                <button title="Filter" style={{ width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-muted)', transition: 'all 120ms ease' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'none'; }}
                >
                  <Filter size={10} strokeWidth={1.5} />
                </button>
              </div>
            </div>
            {/* Tab bar */}
            <div style={{ display: 'flex', gap: 2 }}>
              {TABS.map(t => (
                <button key={t.id} onClick={() => setTab(t.id)}
                  style={{ padding: '4px 9px', borderRadius: 'var(--radius-sm)', border: 'none', background: tab === t.id ? 'var(--accent-subtle)' : 'transparent', color: tab === t.id ? 'var(--accent-primary)' : 'var(--text-muted)', cursor: 'pointer', fontSize: 11, fontWeight: tab === t.id ? 600 : 400, transition: 'all 120ms ease', fontFamily: 'var(--font-sans)' }}
                >{t.label}</button>
              ))}
            </div>
          </div>

          {/* List */}
          <div style={{ maxHeight: 360, overflowY: 'auto', scrollbarWidth: 'thin', scrollbarColor: 'var(--border-default) transparent' }}>
            {loading ? (
              <div style={{ padding: '24px', display: 'flex', justifyContent: 'center' }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Loading…</span>
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ padding: '32px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
                <div style={{ width: 38, height: 38, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <BellOff size={15} color="var(--text-muted)" />
                </div>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 500, color: 'var(--text-primary)' }}>
                  {tab === 'unread' ? 'All caught up' : `No ${tab} notifications`}
                </p>
                <p style={{ margin: 0, fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {tab === 'unread' ? 'No unread notifications — you\'re on top of it.' : 'Notifications from scans and findings appear here.'}
                </p>
              </div>
            ) : (
              filtered.map(n => <NotifRow key={n.id} n={n} onMarkRead={id => markRead([id])} />)
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div style={{ padding: '7px 14px', borderTop: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 9, color: 'var(--text-muted)', letterSpacing: '0.04em', textTransform: 'uppercase' }}>Last {notifications.length} events</span>
              <Link href="/dashboard/scans" onClick={() => setOpen(false)} style={{ fontSize: 10, fontWeight: 500, color: 'var(--accent-primary)', textDecoration: 'none' }}>View all scans →</Link>
            </div>
          )}
        </div>
      )}

      <style>{`
        .notif-row:hover { background: var(--bg-hover) !important; }
        .notif-row:hover .notif-mark-btn { opacity: 1 !important; }
        .notif-mark-btn:hover { color: var(--accent-primary) !important; background: var(--accent-subtle) !important; }
      `}</style>
    </div>
  );
}
