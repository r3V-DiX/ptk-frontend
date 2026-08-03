'use client';

import { useState } from 'react';
import {
  ScanSearch, Shield, Bell, AlertTriangle, Users, CheckCircle2, Info,
  Zap, Clock, RefreshCw,
} from 'lucide-react';
import type { OrgActivityEvent } from '../services/org.service';

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function relativeTime(iso: string | null | undefined) {
  if (!iso) return null;
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1)     return 'just now';
  if (m < 60)    return `${m}m ago`;
  if (m < 1440)  return `${Math.floor(m / 60)}h ago`;
  if (m < 10080) return `${Math.floor(m / 1440)}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function cleanMessage(raw: string | null | undefined, orgId: string, orgName: string) {
  if (!raw) return '';
  return raw
    .replace(new RegExp(`\\borg\\s+${orgId}\\b`, 'g'), `org "${orgName}"`)
    .replace(new RegExp(`\\b${orgId}\\b`, 'g'), orgName);
}

function dateGroupLabel(iso: string): string {
  const d          = new Date(iso);
  const now        = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yStart     = new Date(todayStart.getTime() - 86400000);
  if (d >= todayStart) return 'Today';
  if (d >= yStart)     return 'Yesterday';
  const days = Math.floor((todayStart.getTime() - d.getTime()) / 86400000);
  if (days < 7) return `${days} days ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ─── Category config ──────────────────────────────────────────────────────────

const CATEGORY_CFG: Record<string, { color: string; Icon: React.ElementType; label: string }> = {
  scan:         { color: '#60a5fa', Icon: ScanSearch,    label: 'Scan'         },
  auth:         { color: '#94a3b8', Icon: Shield,        label: 'Auth'         },
  notification: { color: '#a78bfa', Icon: Bell,          label: 'Notification' },
  error:        { color: '#f87171', Icon: AlertTriangle, label: 'Error'        },
  admin:        { color: '#fbbf24', Icon: Users,         label: 'Admin'        },
  success:      { color: '#34d399', Icon: CheckCircle2,  label: 'Success'      },
  info:         { color: '#94a3b8', Icon: Info,          label: 'Info'         },
};
const FALLBACK = { color: '#94a3b8', Icon: Zap, label: 'Event' };

// ─── Filter tabs ──────────────────────────────────────────────────────────────

const FILTER_TABS = [
  { id: 'all',          label: 'All'           },
  { id: 'scan',         label: 'Scans'         },
  { id: 'auth',         label: 'Auth'          },
  { id: 'notification', label: 'Notifications' },
  { id: 'admin',        label: 'Admin'         },
  { id: 'error',        label: 'Errors'        },
] as const;
export type ActivityFilterId = (typeof FILTER_TABS)[number]['id'];

// ─── ActivityRow ──────────────────────────────────────────────────────────────

function ActivityRow({ event, isLast, orgId, orgName }: {
  event: OrgActivityEvent; isLast: boolean; orgId: string; orgName: string;
}) {
  const { color, Icon, label } = CATEGORY_CFG[event.category] ?? FALLBACK;
  const bg      = `${color}14`;
  const message = cleanMessage(event.message, orgId, orgName) || `${label}: ${event.action.replace(/_/g, ' ')}`;
  return (
    <div style={{ display: 'flex', gap: 12, padding: '11px 0', borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)', position: 'relative' }}>
      <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ width: 28, height: 28, borderRadius: '50%', background: bg, border: `1.5px solid ${color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1 }}>
          <Icon size={11} style={{ color }} strokeWidth={1.9} />
        </div>
        {!isLast && <div style={{ width: 1, flex: 1, minHeight: 8, background: 'var(--border-subtle)', marginTop: 3 }} />}
      </div>
      <div style={{ flex: 1, minWidth: 0, paddingTop: 3 }}>
        <p style={{ margin: '0 0 3px', fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.45, fontWeight: 500 }}>{message}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {event.user_email && (
            <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{event.user_email}</span>
          )}
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10, color: 'var(--text-muted)' }}>
            <Clock size={9} strokeWidth={1.6} />{relativeTime(event.created_at)}
          </span>
          <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', padding: '1px 7px', borderRadius: 99, color, background: bg, border: `1px solid ${color}24` }}>
            {label}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── ActivityTimeline ─────────────────────────────────────────────────────────

export function ActivityTimeline({ events, orgId, orgName, loading, filter, setFilter, onRefresh, refreshing }: {
  events:       OrgActivityEvent[] | null;
  orgId:        string;
  orgName:      string;
  loading:      boolean;
  filter:       ActivityFilterId;
  setFilter:    (f: ActivityFilterId) => void;
  onRefresh:    () => void;
  refreshing:   boolean;
}) {
  const [showAll, setShowAll] = useState(false);
  const PAGE = 8;

  const filtered = events?.filter(e => filter === 'all' || e.category === filter) ?? null;
  const visible  = filtered && !showAll ? filtered.slice(0, PAGE) : filtered;
  const hasMore  = filtered ? filtered.length > PAGE : false;

  // Group visible events by date label
  const grouped: { label: string; events: OrgActivityEvent[] }[] = [];
  if (visible) {
    for (const ev of visible) {
      const lbl  = dateGroupLabel(ev.created_at);
      const last = grouped[grouped.length - 1];
      if (last && last.label === lbl) last.events.push(ev);
      else grouped.push({ label: lbl, events: [ev] });
    }
  }

  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-xl)', overflow: 'hidden' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-elevated)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <div style={{ width: 3, height: 13, background: '#60a5fa', borderRadius: 2 }} />
          <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Recent Activity</span>
        </div>
        <button onClick={onRefresh} disabled={refreshing}
          style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'none', border: 'none', cursor: refreshing ? 'default' : 'pointer', color: 'var(--text-muted)', fontSize: 11, padding: 0, opacity: refreshing ? 0.4 : 0.8 }}>
          <RefreshCw size={11} strokeWidth={1.8} style={{ animation: refreshing ? 'ptk-spin 0.7s linear infinite' : 'none' }} /> Refresh
        </button>
      </div>

      {/* Filter pills */}
      <div style={{ display: 'flex', gap: 4, padding: '10px 18px 0', flexWrap: 'wrap' }}>
        {FILTER_TABS.map(t => {
          const on  = filter === t.id;
          const cfg = t.id !== 'all' ? (CATEGORY_CFG[t.id] ?? FALLBACK) : null;
          return (
            <button key={t.id} onClick={() => { setFilter(t.id); setShowAll(false); }}
              style={{ padding: '3px 10px', borderRadius: 99, fontSize: 11, fontWeight: on ? 700 : 400, border: `1px solid ${on ? (cfg ? cfg.color + '55' : 'var(--accent-border)') : 'var(--border-default)'}`, background: on ? (cfg ? cfg.color + '14' : 'var(--accent-subtle)') : 'none', color: on ? (cfg ? cfg.color : 'var(--accent-primary-text)') : 'var(--text-muted)', cursor: 'pointer', fontFamily: 'var(--font-sans)', lineHeight: 1.7 }}>
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Timeline body */}
      <div style={{ padding: '4px 18px 0' }}>
        {loading || visible === null
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} style={{ display: 'flex', gap: 12, padding: '11px 0', borderBottom: i < 4 ? '1px solid var(--border-subtle)' : 'none' }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--bg-elevated)', flexShrink: 0 }} />
                <div style={{ flex: 1, paddingTop: 3 }}>
                  <div style={{ height: 10, width: '60%', borderRadius: 4, background: 'var(--bg-elevated)', marginBottom: 8 }} />
                  <div style={{ height: 8,  width: '35%', borderRadius: 3, background: 'var(--bg-elevated)' }} />
                </div>
              </div>
            ))
          : visible.length === 0
            ? (
              <div style={{ padding: '36px 0', textAlign: 'center' }}>
                <Zap size={28} style={{ color: 'var(--text-muted)', opacity: 0.2, marginBottom: 10 }} strokeWidth={1.4} />
                <p style={{ margin: '0 0 4px', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                  {filter !== 'all' ? 'No events in this category' : 'No activity yet'}
                </p>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                  {filter !== 'all' ? 'Try a different filter.' : 'Events appear here as the team uses Pentoolkit.'}
                </p>
              </div>
            )
            : grouped.map(group => (
              <div key={group.label}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0 4px' }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>{group.label}</span>
                  <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
                </div>
                {group.events.map((e, i) => (
                  <ActivityRow key={e.id} event={e} isLast={i === group.events.length - 1} orgId={orgId} orgName={orgName} />
                ))}
              </div>
            ))
        }

        {hasMore && (
          <button onClick={() => setShowAll(v => !v)}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, width: '100%', padding: '10px 0', marginTop: 2, background: 'none', border: 'none', borderTop: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'color 0.1s' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--accent-primary-text)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}>
            {showAll ? 'Show less' : `Show ${filtered!.length - PAGE} more event${filtered!.length - PAGE !== 1 ? 's' : ''}`}
          </button>
        )}
      </div>
    </div>
  );
}
