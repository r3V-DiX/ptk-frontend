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
    <section aria-labelledby="recent-activity-heading" className="p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs">
      {/* Header with Title & Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-0.5">
            Audit &amp; Security Stream
          </span>
          <h3 className="text-sm sm:text-base font-black text-[var(--text-primary)] m-0">
            Recent Activity
          </h3>
        </div>

        {/* Subordinate Filter Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center bg-[var(--bg-elevated)] p-1 rounded-xl border border-[var(--border-default)] shadow-2xs">
            {FILTER_TABS.map(tab => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id as ActivityFilterId)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/50'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            onClick={onRefresh}
            disabled={refreshing || loading}
            title="Refresh activity"
            className="p-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-40 transition-colors cursor-pointer shadow-2xs"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Activity Timeline Events */}
      <div className="pt-4">
        {loading ? (
          <div className="space-y-4 py-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex gap-3.5 items-start">
                <div className="w-8 h-8 rounded-xl bg-[var(--bg-elevated)] animate-pulse flex-shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3 w-3/4 bg-[var(--bg-elevated)] rounded" />
                  <div className="h-2.5 w-1/3 bg-[var(--bg-elevated)] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : visible?.length === 0 ? (
          <div className="py-12 text-center flex flex-col items-center justify-center">
            <div className="w-14 h-14 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] flex items-center justify-center mb-4 shadow-xs">
              <Zap size={24} strokeWidth={2} />
            </div>
            <h4 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 mb-1">
              No Security Activity Recorded Yet
            </h4>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] m-0 max-w-sm mb-5 leading-relaxed">
              {filter !== 'all'
                ? 'No events match the selected category filter.'
                : 'Security scans, target inventory changes, and team member actions will appear here.'}
            </p>
            {filter === 'all' && (
              <Link
                href="/dashboard/scans/new"
                className="inline-flex items-center gap-2 h-11 px-6 rounded-xl text-xs sm:text-sm font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] transition-all shadow-xs no-underline"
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
