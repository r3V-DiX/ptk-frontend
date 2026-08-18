'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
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

const CATEGORY_CFG: Record<string, { color: string; bg: string; border: string; Icon: React.ElementType; label: string }> = {
  scan:         { color: 'var(--sev-low-text)',         bg: 'var(--sev-low-bg)',       border: 'var(--sev-low-border)',       Icon: ScanSearch,    label: 'Scan'         },
  auth:         { color: 'var(--text-muted)',            bg: 'var(--bg-elevated)',      border: 'var(--border-default)',       Icon: Shield,        label: 'Auth'         },
  notification: { color: 'var(--accent-primary-text)',  bg: 'var(--accent-subtle)',    border: 'var(--accent-border)',        Icon: Bell,          label: 'Notification' },
  error:        { color: 'var(--sev-critical-text)',    bg: 'var(--sev-critical-bg)',  border: 'var(--sev-critical-border)',  Icon: AlertTriangle, label: 'Error'        },
  admin:        { color: 'var(--status-warning)',        bg: 'var(--warning-dim)',      border: 'var(--warning-border)',       Icon: Users,         label: 'Admin'        },
  success:      { color: 'var(--status-success)',        bg: 'var(--status-success-bg)', border: 'var(--status-success-bg)',   Icon: CheckCircle2,  label: 'Success'      },
  info:         { color: 'var(--text-muted)',            bg: 'var(--bg-elevated)',      border: 'var(--border-default)',       Icon: Info,          label: 'Info'         },
};
const FALLBACK = { color: 'var(--text-muted)', bg: 'var(--bg-elevated)', border: 'var(--border-default)', Icon: Zap, label: 'Event' };

// ─── Filter tabs (Subordinate, Streamlined) ───────────────────────────────────

const FILTER_TABS = [
  { id: 'all',          label: 'All Activity' },
  { id: 'scan',         label: 'Scans'        },
  { id: 'security',     label: 'Security'     },
  { id: 'admin',        label: 'Admin & Auth' },
] as const;
export type ActivityFilterId = (typeof FILTER_TABS)[number]['id'];

// ─── ActivityRow ──────────────────────────────────────────────────────────────

function ActivityRow({ event, isLast, orgId, orgName }: {
  event: OrgActivityEvent; isLast: boolean; orgId: string; orgName: string;
}) {
  const cfg = CATEGORY_CFG[event.category] ?? FALLBACK;
  const message = cleanMessage(event.message, orgId, orgName) || `${cfg.label}: ${event.action.replace(/_/g, ' ')}`;

  return (
    <div className={`flex items-start gap-3 py-3 ${isLast ? '' : 'border-b border-[var(--border-subtle)]'}`}>
      <div
        className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
        style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, color: cfg.color }}
      >
        <cfg.Icon size={13} strokeWidth={1.75} />
      </div>

      <div className="flex-1 min-w-0">
        <p className="m-0 text-xs font-medium text-[var(--text-primary)] leading-snug">
          {message}
        </p>
        <div className="flex items-center gap-3 mt-1 flex-wrap text-[11px] text-[var(--text-muted)]">
          {event.user_email && (
            <span className="font-mono text-[var(--text-secondary)]">{event.user_email}</span>
          )}
          <span className="inline-flex items-center gap-1">
            <Clock size={10} />
            {relativeTime(event.created_at)}
          </span>
          <span
            className="px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wider"
            style={{ color: cfg.color, background: cfg.bg, border: `1px solid ${cfg.border}` }}
          >
            {cfg.label}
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
  const PAGE = 6;

  // Filter mapping against real backend category strings
  const filtered = useMemo(() => {
    if (!events) return null;
    if (filter === 'all') return events;
    if (filter === 'scan') return events.filter(e => e.category === 'scan');
    if (filter === 'security') return events.filter(e => e.category === 'error' || e.category === 'notification' || e.category === 'scan');
    if (filter === 'admin') return events.filter(e => e.category === 'admin' || e.category === 'auth');
    return events;
  }, [events, filter]);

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
    <section aria-labelledby="recent-activity-heading" className="p-5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
      {/* Header with Title & Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[var(--border-subtle)]">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] block mb-0.5">
            Audit &amp; Security Stream
          </span>
          <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
            Recent Activity
          </h3>
        </div>

        {/* Subordinate Filter Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center bg-[var(--bg-elevated)] p-0.5 rounded-lg border border-[var(--border-default)]">
            {FILTER_TABS.map(t => {
              const active = filter === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => { setFilter(t.id); setShowAll(false); }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <button
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="Refresh activity stream"
            title="Refresh stream"
            className="p-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors disabled:opacity-50"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Timeline body */}
      <div className="pt-2">
        {loading || visible === null ? (
          <div className="space-y-3 py-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-3 items-center animate-pulse">
                <div className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)]" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-4/5 bg-[var(--bg-elevated)] rounded" />
                  <div className="h-2 w-1/3 bg-[var(--bg-elevated)] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="py-10 text-center flex flex-col items-center justify-center">
            <div className="w-10 h-10 rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)] flex items-center justify-center mb-3">
              <Zap size={18} strokeWidth={1.5} />
            </div>
            <p className="text-xs font-semibold text-[var(--text-primary)] m-0 mb-1">
              No security activity recorded
            </p>
            <p className="text-xs text-[var(--text-muted)] m-0 max-w-sm mb-4">
              {filter !== 'all'
                ? 'No events match the selected category.'
                : 'Security scans, target updates, and member actions will be recorded here.'}
            </p>
            {filter === 'all' && (
              <Link
                href="/dashboard/scans/new"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:opacity-90 transition-opacity"
              >
                <ScanSearch size={13} /> Launch first scan
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {grouped.map(group => (
              <div key={group.label}>
                <div className="flex items-center gap-2 py-1.5">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                    {group.label}
                  </span>
                  <div className="flex-1 h-px bg-[var(--border-subtle)]" />
                </div>
                <div>
                  {group.events.map((e, i) => (
                    <ActivityRow
                      key={e.id}
                      event={e}
                      isLast={i === group.events.length - 1}
                      orgId={orgId}
                      orgName={orgName}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {hasMore && (
          <button
            onClick={() => setShowAll(v => !v)}
            className="w-full py-2.5 mt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--accent-primary-text)] hover:underline font-medium text-center transition-colors"
          >
            {showAll ? 'Show less' : `Show ${filtered!.length - PAGE} more events`}
          </button>
        )}
      </div>
    </section>
  );
}
