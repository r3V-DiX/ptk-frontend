'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus, RefreshCw, Clock, Search, Pencil, Trash2, ExternalLink, Play,
} from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { useToast } from '@/contexts/toast-context';
import { describeLocal } from './CronPreview';
import ConfirmDialog from '../ui/ConfirmDialog';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ScheduledScan {
  id:                 string;
  label:              string | null;
  target:             string;
  tools:              string[];
  cron_expression:    string;
  cron_description:   string | null;
  preset_key:         string | null;
  is_active:          boolean;
  notify_on_complete: boolean;
  notify_on_failure:  boolean;
  next_run_at:        string | null;
  last_run_at:        string | null;
  last_scan_id:       string | null;
  run_count:          number;
  created_at:         string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatNextRun(iso: string | null): { label: string; urgent: boolean } {
  if (!iso) return { label: '—', urgent: false };
  const diff = new Date(iso).getTime() - Date.now();
  const mins = Math.round(diff / 60_000);
  if (diff < 0)    return { label: 'Overdue',                         urgent: true  };
  if (mins < 60)   return { label: `in ${mins}m`,                     urgent: mins < 5 };
  if (mins < 1440) return { label: `in ${Math.round(mins / 60)}h`,    urgent: false };
  return            { label: `in ${Math.round(mins / 1440)}d`,         urgent: false };
}

function timeAgo(iso: string | null): string {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1)  return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function isDueToday(iso: string | null): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear()
    && d.getMonth() === now.getMonth()
    && d.getDate() === now.getDate();
}

type FilterType = 'all' | 'active' | 'paused';

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ScheduledScansList() {
  const router = useRouter();
  const [scans, setScans] = useState<ScheduledScan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toggling,   setToggling]   = useState<string | null>(null);
  const [deleting,   setDeleting]   = useState<string | null>(null);
  const [triggering, setTriggering] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const { success: toastSuccess, error: toastError } = useToast();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Data fetching ──────────────────────────────────────────────────────────

  const fetchScans = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const { data } = await ptkClient.get('/api/v1/scheduled-scans');
      const raw = data?.data ?? data;
      const items: ScheduledScan[] = Array.isArray(raw) ? raw : (raw?.items ?? raw?.scheduled_scans ?? []);
      setScans(items);
    } catch (e: unknown) {
      if (!silent) {
        const msg =
          (e as any)?.error?.message ??
          (e instanceof Error ? e.message : 'Failed to load scheduled scans');
        setError(msg);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => { fetchScans(); }, [fetchScans]);

  useEffect(() => {
    pollRef.current = setInterval(() => fetchScans(true), 60_000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [fetchScans]);

  // ── Actions ────────────────────────────────────────────────────────────────

  const handleToggle = async (id: string) => {
    setToggling(id);
    setActionError(null);
    try {
      const { data } = await ptkClient.patch(`/api/v1/scheduled-scans/${id}/toggle`);
      setScans(prev =>
        prev.map(s =>
          s.id === id
            ? { ...s, is_active: data.is_active, next_run_at: data.next_run_at ?? s.next_run_at }
            : s
        )
      );
    } catch (e: unknown) {
      const msg =
        (e as any)?.error?.message ??
        (e instanceof Error ? e.message : 'Failed to toggle schedule');
      setActionError(msg);
    } finally {
      setToggling(null);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(id);
    setActionError(null);
    try {
      await ptkClient.delete(`/api/v1/scheduled-scans/${id}`);
      setScans(prev => prev.filter(s => s.id !== id));
    } catch (e: unknown) {
      const msg =
        (e as any)?.error?.message ??
        (e instanceof Error ? e.message : 'Failed to delete schedule');
      setActionError(msg);
    } finally {
      setDeleting(null);
    }
  };

  const handleTrigger = async (id: string, target: string) => {
    setTriggering(id);
    try {
      const { data } = await ptkClient.post(`/api/v1/scheduled-scans/${id}/trigger`);
      toastSuccess('Scan triggered', `${target} — scan queued`);
      if (data?.data?.scan_id ?? data?.scan_id) {
        setScans(prev => prev.map(s =>
          s.id === id ? { ...s, last_scan_id: data?.data?.scan_id ?? data?.scan_id } : s
        ));
      }
    } catch (e: unknown) {
      const detail = (e as any)?.response?.data?.detail ?? (e instanceof Error ? e.message : null);
      toastError('Trigger failed', detail ?? target);
    } finally {
      setTriggering(null);
    }
  };

  // ── Derived state ──────────────────────────────────────────────────────────

  const active = scans.filter(s => s.is_active).length;
  const paused = scans.filter(s => !s.is_active).length;
  const dueToday = scans.filter(s => s.is_active && isDueToday(s.next_run_at)).length;

  const filtered = scans.filter(s => {
    if (filter === 'active' && !s.is_active) return false;
    if (filter === 'paused' && s.is_active) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return s.target.toLowerCase().includes(q) || (s.label?.toLowerCase().includes(q) ?? false);
    }
    return true;
  });

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div style={{
      padding: 'clamp(16px, 3vw, 24px)',
      display: 'flex', flexDirection: 'column', gap: 20,
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <h1 style={{
            fontFamily: 'var(--font-sans)', fontSize: 20, fontWeight: 600,
            color: 'var(--text-primary)', margin: '0 0 4px 0',
          }}>
            Scheduled Scans
          </h1>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
            {loading
              ? 'Loading...'
              : `${scans.length} schedule${scans.length !== 1 ? 's' : ''} · ${active} active`}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            onClick={() => fetchScans()}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 36, height: 36, borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-card)', color: 'var(--text-muted)',
              cursor: 'pointer', transition: 'all var(--transition-fast)',
            }}
            title="Refresh"
          >
            <RefreshCw size={14} />
          </button>

          <Link
            href="/dashboard/scheduled-scans/new"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '0 14px', height: 36, borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)',
              textDecoration: 'none', fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600,
            }}
          >
            <Plus size={14} />
            New Schedule
          </Link>
        </div>
      </div>

      {/* Stats strip */}
      {!loading && scans.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
          {[
            { label: 'Total Schedules', value: scans.length,  sub: 'configured',      color: 'var(--text-primary)'   },
            { label: 'Active',          value: active,        sub: 'running',          color: '#22C55E'               },
            { label: 'Paused',          value: paused,        sub: 'suspended',        color: 'var(--text-muted)'     },
            { label: 'Due Today',       value: dueToday,      sub: 'scheduled today',  color: 'var(--accent-primary)' },
          ].map(s => (
            <div key={s.label} style={{
              padding: '10px 14px', borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-subtle)',
            }}>
              <p style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', margin: '0 0 4px', fontFamily: 'var(--font-sans)' }}>{s.label}</p>
              <p style={{ fontSize: 22, fontWeight: 700, color: s.color, margin: 0, fontFamily: 'var(--font-sans)', lineHeight: 1 }}>{s.value}</p>
              <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '3px 0 0', fontFamily: 'var(--font-sans)' }}>{s.sub}</p>
            </div>
          ))}
        </div>
      )}

      {/* Error banners */}
      {error && (
        <div style={{
          padding: '10px 14px', borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--danger-border)', backgroundColor: 'var(--status-error-bg)',
          fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--danger)',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          {error}
        </div>
      )}
      {actionError && (
        <div style={{
          padding: '10px 14px', borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--danger-border)', backgroundColor: 'var(--status-error-bg)',
          fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--danger)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <span>{actionError}</span>
          <button
            onClick={() => setActionError(null)}
            style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: 16, padding: 0, lineHeight: 1 }}
          >
            &times;
          </button>
        </div>
      )}

      {/* Filter bar */}
      {!loading && scans.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* Search */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            width: 220, padding: '7px 12px', borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-input)',
          }}>
            <Search size={13} color="var(--text-muted)" style={{ flexShrink: 0 }} />
            <input
              type="text" value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by target..."
              style={{
                flex: 1, border: 'none', outline: 'none', background: 'transparent',
                fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-primary)',
              }}
            />
          </div>

          {/* Filter pills */}
          <div style={{ display: 'flex', gap: 4 }}>
            {(['all', 'active', 'paused'] as FilterType[]).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                style={{
                  padding: '5px 12px', borderRadius: 'var(--radius-pill)',
                  border: `1px solid ${filter === f ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                  backgroundColor: filter === f ? 'var(--accent-subtle)' : 'transparent',
                  color: filter === f ? 'var(--accent-primary)' : 'var(--text-muted)',
                  cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
                  textTransform: 'capitalize', transition: 'all var(--transition-fast)',
                }}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[...Array(4)].map((_, i) => (
            <div key={i} className="ptk-skeleton" style={{ height: 72, borderRadius: 'var(--radius-sm)', opacity: 1 - i * 0.2 }} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && scans.length === 0 && (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          padding: '60px 24px', gap: 12,
          backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-md)',
        }}>
          <Clock size={40} color="var(--border-strong)" strokeWidth={1.2} />
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
            No scheduled scans yet
          </p>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
            Automate your security scanning on a recurring schedule
          </p>
          <Link href="/dashboard/scheduled-scans/new" style={{
            marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '8px 16px', borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)',
            textDecoration: 'none', fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600,
          }}>
            <Plus size={14} /> New Schedule
          </Link>
        </div>
      )}

      {/* No results after filter */}
      {!loading && scans.length > 0 && filtered.length === 0 && (
        <div style={{ padding: '40px 0', textAlign: 'center' }}>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)' }}>
            No schedules match your filter
          </p>
        </div>
      )}

      {/* Cards */}
      {!loading && filtered.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filtered.map(scan => {
            const { label: nextLabel, urgent } = formatNextRun(scan.next_run_at);
            const schedule = scan.cron_description || describeLocal(scan.cron_expression);
            const accentColor = !scan.is_active ? '#64748B'
              : urgent ? '#EF4444'
              : isDueToday(scan.next_run_at) ? '#F59E0B'
              : '#22C55E';
            const statusLabel = !scan.is_active ? 'Paused'
              : urgent ? 'Overdue'
              : isDueToday(scan.next_run_at) ? 'Today'
              : 'Active';

            return (
              <div
                key={scan.id}
                onClick={() => router.push(`/dashboard/scheduled-scans/${scan.id}`)}
                style={{
                  backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-sm)', borderLeft: `3px solid ${accentColor}`,
                  cursor: 'pointer', transition: 'background 0.1s', overflow: 'hidden',
                }}
                onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'var(--bg-card)')}
              >
                {/* Single padding container — full width */}
                <div style={{ padding: '11px 16px', display: 'flex', flexDirection: 'column', gap: 7, minWidth: 0 }}>

                  {/* Row 1: target + status badge + next run + last run + actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flexWrap: 'nowrap' }}>
                    <span style={{
                      fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600,
                      color: 'var(--text-primary)',
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      flexShrink: 1, minWidth: 0,
                    }}>
                      {scan.target}
                    </span>

                    {/* Status badge */}
                    <span style={{
                      flexShrink: 0, padding: '2px 7px', borderRadius: 'var(--radius-pill)',
                      fontSize: 10, fontWeight: 600, fontFamily: 'var(--font-sans)',
                      color: accentColor, backgroundColor: `${accentColor}18`,
                      border: `1px solid ${accentColor}40`,
                    }}>
                      {statusLabel}
                    </span>

                    {/* Next run countdown */}
                    {scan.is_active && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                        {urgent && (
                          <span style={{
                            width: 6, height: 6, borderRadius: '50%',
                            backgroundColor: '#EF4444', boxShadow: '0 0 0 2px rgba(239,68,68,0.25)',
                          }} />
                        )}
                        <Clock size={11} color={urgent ? '#EF4444' : 'var(--text-muted)'} />
                        <span style={{
                          fontSize: 12, fontWeight: urgent ? 700 : 500, fontFamily: 'var(--font-sans)',
                          color: urgent ? '#EF4444' : isDueToday(scan.next_run_at) ? '#F59E0B' : 'var(--text-muted)',
                        }}>
                          {nextLabel}
                        </span>
                      </div>
                    )}

                    {/* Last run — always visible, right of next-run */}
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', flexShrink: 0, marginLeft: 'auto' }}>
                      {scan.last_run_at
                        ? `Last ${timeAgo(scan.last_run_at)}${scan.run_count > 0 ? ` · ${scan.run_count}×` : ''}`
                        : 'Never run'}
                    </span>

                    {/* Actions — inline, no separator */}
                    <div
                      onClick={e => e.stopPropagation()}
                      style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}
                    >
                      {/* Toggle */}
                      <button
                        onClick={() => handleToggle(scan.id)}
                        disabled={toggling === scan.id}
                        title={scan.is_active ? 'Pause' : 'Resume'}
                        style={{
                          position: 'relative', width: 34, height: 18, borderRadius: 9,
                          backgroundColor: scan.is_active ? '#22C55E' : 'var(--bg-elevated)',
                          border: `1px solid ${scan.is_active ? '#22C55E' : 'var(--border-strong)'}`,
                          cursor: toggling === scan.id ? 'wait' : 'pointer',
                          transition: 'all 0.2s', opacity: toggling === scan.id ? 0.5 : 1,
                          marginRight: 6,
                        }}
                      >
                        <span style={{
                          position: 'absolute', top: 2,
                          left: scan.is_active ? 15 : 2,
                          width: 12, height: 12, borderRadius: '50%',
                          backgroundColor: scan.is_active ? '#fff' : 'var(--text-muted)',
                          transition: 'left 0.2s',
                        }} />
                      </button>

                      <Link
                        href={`/dashboard/scheduled-scans/${scan.id}/edit`}
                        title="Edit"
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          width: 28, height: 28, borderRadius: 'var(--radius-xs)',
                          color: 'var(--text-muted)', textDecoration: 'none', transition: 'all 0.12s',
                        }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
                      >
                        <Pencil size={13} />
                      </Link>

                      {scan.last_scan_id && (
                        <Link
                          href={`/dashboard/scans/${scan.last_scan_id}`}
                          title="View last scan"
                          onClick={e => e.stopPropagation()}
                          style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            width: 28, height: 28, borderRadius: 'var(--radius-xs)',
                            color: 'var(--text-muted)', textDecoration: 'none', transition: 'all 0.12s',
                          }}
                          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)'; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
                        >
                          <ExternalLink size={13} />
                        </Link>
                      )}

                      {scan.is_active && (
                        <button
                          onClick={() => handleTrigger(scan.id, scan.target)}
                          disabled={triggering === scan.id}
                          title="Run now"
                          style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            width: 28, height: 28, borderRadius: 'var(--radius-xs)',
                            color: 'var(--text-muted)', background: 'none', border: 'none',
                            cursor: triggering === scan.id ? 'wait' : 'pointer',
                            transition: 'all 0.12s', opacity: triggering === scan.id ? 0.4 : 1,
                          }}
                          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#22C55E'; (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(34,197,94,0.08)'; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
                        >
                          <Play size={13} />
                        </button>
                      )}

                      <button
                        onClick={() => setDeleteId(scan.id)}
                        disabled={deleting === scan.id}
                        title="Delete"
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          width: 28, height: 28, borderRadius: 'var(--radius-xs)',
                          color: 'var(--text-muted)', background: 'none', border: 'none',
                          cursor: 'pointer', transition: 'all 0.12s',
                          opacity: deleting === scan.id ? 0.4 : 1,
                        }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#EF4444'; (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(239,68,68,0.08)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Row 2: cadence + tools + preset — single line, no wrap */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'nowrap', overflow: 'hidden' }}>
                    <span style={{
                      padding: '2px 8px', borderRadius: 'var(--radius-pill)',
                      fontSize: 11, fontFamily: 'var(--font-sans)', fontWeight: 500,
                      color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)', flexShrink: 0, whiteSpace: 'nowrap',
                    }}>
                      {schedule}
                    </span>

                    {scan.tools.slice(0, 3).map(t => (
                      <span key={t} style={{
                        padding: '2px 7px', borderRadius: 'var(--radius-pill)',
                        fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 500,
                        color: 'var(--accent-primary)', backgroundColor: 'rgba(59,130,246,0.08)',
                        border: '1px solid rgba(59,130,246,0.2)', flexShrink: 0, whiteSpace: 'nowrap',
                      }}>
                        {t}
                      </span>
                    ))}
                    {scan.tools.length > 3 && (
                      <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', flexShrink: 0 }}>
                        +{scan.tools.length - 3} more
                      </span>
                    )}

                    {scan.preset_key && (
                      <span style={{
                        padding: '2px 7px', borderRadius: 'var(--radius-pill)',
                        fontSize: 10, fontFamily: 'var(--font-sans)', fontWeight: 500,
                        color: '#8B5CF6', backgroundColor: 'rgba(139,92,246,0.08)',
                        border: '1px solid rgba(139,92,246,0.2)', textTransform: 'capitalize',
                        flexShrink: 0, whiteSpace: 'nowrap',
                      }}>
                        {scan.preset_key.replace(/_/g, ' ')}
                      </span>
                    )}
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete confirmation */}
      <ConfirmDialog
        open={!!deleteId}
        title="Delete schedule"
        message="This schedule will stop running permanently."
        detail="Past scans from this schedule are not affected."
        confirmLabel="Delete Schedule"
        variant="danger"
        onConfirm={async () => {
          if (!deleteId) return;
          try {
            await handleDelete(deleteId);
            setDeleteId(null);
          } catch {
            // dialog stays open on error
          }
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
