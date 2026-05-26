'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, CheckCircle2, XCircle, BellOff } from 'lucide-react';
import { useNotifications, type AppNotification } from '@/hooks/use-notifications';

function timeAgo(iso: string | null): string {
  if (!iso) return '';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60)    return 'just now';
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function NotifRow({ n, onMarkRead }: { n: AppNotification; onMarkRead: (id: string) => void }) {
  const isSuccess  = n.type === 'scan_completed';
  const Icon       = isSuccess ? CheckCircle2 : XCircle;
  const accentColor = isSuccess ? '#22c55e' : '#ef4444';
  const iconBg      = isSuccess ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)';

  return (
    <div
      className="notif-row"
      style={{
        display:      'flex',
        alignItems:   'flex-start',
        gap:          10,
        padding:      '11px 14px',
        borderBottom: '1px solid var(--border-default)',
        borderLeft:   n.read ? '2px solid transparent' : `2px solid ${accentColor}`,
        background:   'transparent',
        transition:   'background var(--transition-fast)',
        position:     'relative',
      }}
    >
      {/* Icon badge */}
      <div style={{
        width:           30,
        height:          30,
        borderRadius:    'var(--radius-md)',
        backgroundColor: iconBg,
        display:         'flex',
        alignItems:      'center',
        justifyContent:  'center',
        flexShrink:      0,
        marginTop:       1,
      }}>
        <Icon size={13} style={{ color: accentColor }} />
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <p style={{
            margin:      0,
            fontSize:    12,
            fontWeight:  n.read ? 500 : 600,
            color:       'var(--text-primary)',
            fontFamily:  'var(--font-sans)',
            lineHeight:  1.4,
            overflow:    'hidden',
            textOverflow:'ellipsis',
            whiteSpace:  'nowrap',
            flex:        1,
          }}>
            {n.title}
          </p>
          {!n.read && (
            <span style={{
              width:           6,
              height:          6,
              borderRadius:    '50%',
              backgroundColor: accentColor,
              flexShrink:      0,
            }} />
          )}
        </div>

        {n.body && (
          <p style={{
            margin:       '2px 0 0',
            fontSize:     11,
            color:        'var(--text-muted)',
            fontFamily:   'var(--font-sans)',
            lineHeight:   1.5,
            overflow:     'hidden',
            textOverflow: 'ellipsis',
            whiteSpace:   'nowrap',
          }}>
            {n.body}
          </p>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 5 }}>
          <span style={{
            fontSize:   10,
            color:      'var(--text-muted)',
            fontFamily: 'var(--font-sans)',
            letterSpacing: '0.02em',
          }}>
            {timeAgo(n.created_at)}
          </span>
          {n.scan_id && (
            <Link
              href={`/dashboard/scans/${n.scan_id}`}
              style={{
                fontSize:       11,
                fontWeight:     500,
                color:          'var(--accent-primary)',
                fontFamily:     'var(--font-sans)',
                textDecoration: 'none',
                letterSpacing:  '0.01em',
              }}
            >
              View scan →
            </Link>
          )}
        </div>
      </div>

      {/* Mark read on hover */}
      {!n.read && (
        <button
          onClick={e => { e.stopPropagation(); onMarkRead(n.id); }}
          title="Mark as read"
          className="notif-mark-btn"
          style={{
            background:  'none',
            border:      'none',
            cursor:      'pointer',
            padding:     '2px 4px',
            color:       'var(--text-muted)',
            flexShrink:  0,
            display:     'flex',
            alignItems:  'center',
            borderRadius:'var(--radius-xs)',
            marginTop:   2,
            opacity:     0,
            transition:  'opacity var(--transition-fast), color var(--transition-fast)',
          }}
        >
          <CheckCheck size={12} />
        </button>
      )}

      <style>{`
        .notif-row:hover { background: var(--bg-hover) !important; }
        .notif-row:hover .notif-mark-btn { opacity: 1 !important; }
        .notif-mark-btn:hover { color: var(--accent-primary) !important; }
      `}</style>
    </div>
  );
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const { notifications, unread_count, loading, markRead } = useNotifications();

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>

      {/* Bell button */}
      <button
        onClick={() => setOpen(v => !v)}
        aria-label="Notifications"
        style={{
          display:         'flex',
          alignItems:      'center',
          justifyContent:  'center',
          width:           32,
          height:          32,
          borderRadius:    'var(--radius-md)',
          border:          open ? '1px solid var(--accent-border)' : '1px solid var(--border-default)',
          backgroundColor: open ? 'var(--accent-subtle)' : 'transparent',
          color:           open ? 'var(--accent-primary)' : 'var(--text-secondary)',
          cursor:          'pointer',
          flexShrink:      0,
          position:        'relative',
          transition:      'all var(--transition-fast)',
        }}
        onMouseEnter={e => {
          if (!open) {
            (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)';
          }
        }}
        onMouseLeave={e => {
          if (!open) {
            (e.currentTarget as HTMLElement).style.background = 'transparent';
          }
        }}
      >
        <Bell size={15} />
        {unread_count > 0 && (
          <span style={{
            position:        'absolute',
            top:             -5,
            right:           -5,
            minWidth:        17,
            height:          17,
            padding:         '0 4px',
            borderRadius:    999,
            backgroundColor: '#ef4444',
            color:           '#fff',
            fontSize:        9,
            fontWeight:      700,
            fontFamily:      'var(--font-sans)',
            display:         'flex',
            alignItems:      'center',
            justifyContent:  'center',
            border:          '2px solid var(--bg-card)',
            letterSpacing:   '0.02em',
          }}>
            {unread_count > 99 ? '99+' : unread_count}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div style={{
          position:     'absolute',
          top:          'calc(100% + 10px)',
          right:        0,
          zIndex:       200,
          width:        360,
          background:   'var(--bg-card)',
          border:       '1px solid var(--border-default)',
          borderRadius: 'var(--radius-lg)',
          boxShadow:    'var(--shadow-dropdown)',
          overflow:     'hidden',
          animation:    'notif-drop 0.15s ease',
        }}>

          {/* Header */}
          <div style={{
            display:        'flex',
            alignItems:     'center',
            justifyContent: 'space-between',
            padding:        '12px 14px 11px',
            borderBottom:   '1px solid var(--border-default)',
            backgroundColor:'var(--bg-card)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{
                fontSize:   13,
                fontWeight: 600,
                color:      'var(--text-primary)',
                fontFamily: 'var(--font-sans)',
                letterSpacing: '-0.01em',
              }}>
                Notifications
              </span>
              {unread_count > 0 && (
                <span style={{
                  fontSize:        10,
                  fontWeight:      700,
                  fontFamily:      'var(--font-sans)',
                  color:           'var(--accent-primary)',
                  backgroundColor: 'var(--accent-subtle)',
                  border:          '1px solid var(--accent-border)',
                  borderRadius:    999,
                  padding:         '1px 7px',
                  letterSpacing:   '0.02em',
                }}>
                  {unread_count} unread
                </span>
              )}
            </div>
            {unread_count > 0 && (
              <button
                onClick={() => markRead()}
                style={{
                  background:  'none',
                  border:      'none',
                  cursor:      'pointer',
                  fontSize:    11,
                  fontWeight:  500,
                  color:       'var(--text-muted)',
                  fontFamily:  'var(--font-sans)',
                  padding:     '3px 6px',
                  borderRadius:'var(--radius-sm)',
                  display:     'flex',
                  alignItems:  'center',
                  gap:         4,
                  transition:  'background var(--transition-fast), color var(--transition-fast)',
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)';
                  (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.background = 'transparent';
                  (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                }}
              >
                <CheckCheck size={11} />
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div style={{ maxHeight: 380, overflowY: 'auto' }}>
            {loading ? (
              <div style={{ padding: '24px 14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                  Loading…
                </span>
              </div>
            ) : notifications.length === 0 ? (
              <div style={{
                padding:        '32px 20px',
                display:        'flex',
                flexDirection:  'column',
                alignItems:     'center',
                gap:            10,
              }}>
                <div style={{
                  width:           40,
                  height:          40,
                  borderRadius:    'var(--radius-md)',
                  border:          '1px solid var(--border-default)',
                  backgroundColor: 'var(--bg-elevated)',
                  display:         'flex',
                  alignItems:      'center',
                  justifyContent:  'center',
                }}>
                  <BellOff size={16} color="var(--text-muted)" />
                </div>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
                    All caught up
                  </p>
                  <p style={{ margin: '3px 0 0', fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                    Notifications appear here when scans complete
                  </p>
                </div>
              </div>
            ) : (
              notifications.map(n => (
                <NotifRow key={n.id} n={n} onMarkRead={id => markRead([id])} />
              ))
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div style={{
              padding:         '8px 14px',
              borderTop:       '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-elevated)',
              display:         'flex',
              justifyContent:  'center',
            }}>
              <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', letterSpacing: '0.03em' }}>
                Showing last {notifications.length} notifications
              </span>
            </div>
          )}
        </div>
      )}

      <style>{`
        @keyframes notif-drop {
          from { transform: translateY(-6px); opacity: 0; }
          to   { transform: translateY(0);   opacity: 1; }
        }
      `}</style>
    </div>
  );
}