'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus, RefreshCw, Clock, Search, Pencil, Trash2, ExternalLink,
} from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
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
  const [toggling, setToggling] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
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
      const items: ScheduledScan[] = data?.items ?? data?.scheduled_scans ?? [];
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
        <div style={{
          display: 'flex', alignItems: 'center', gap: 0,
          padding: '12px 20px', borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
        }}>
          {[
            { label: 'Total', value: scans.length, color: 'var(--text-primary)' },
            { label: 'Active', value: active, color: 'var(--status-success)' },
            { label: 'Paused', value: paused, color: 'var(--text-muted)' },
            { label: 'Due today', value: dueToday, color: 'var(--accent-primary)' },
          ].map((s, i) => (
            <React.Fragment key={s.label}>
              {i > 0 && (
                <div style={{
                  width: 1, height: 28, backgroundColor: 'var(--border-default)',
                  margin: '0 20px', flexShrink: 0,
                }} />
              )}
              <div style={{ flex: 1, textAlign: 'center' }}>
                <div style={{
                  fontFamily: 'var(--font-sans)', fontSize: 18, fontWeight: 700,
                  color: s.color, marginBottom: 2,
                }}>
                  {s.value}
                </div>
                <div style={{
                  fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)',
                }}>
                  {s.label}
                </div>
              </div>
            </React.Fragment>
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

      {/* Table card */}
      <div style={{
        borderRadius: 'var(--radius-md)', overflow: 'hidden',
        backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
      }}>
        {/* Header row */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1.5fr 1.2fr 100px 100px 100px 80px 100px',
          gap: 12, padding: '10px 20px',
          borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)',
        }}>
          {['TARGET', 'SCHEDULE', 'PRESET', 'NEXT RUN', 'LAST RUN', 'STATUS', 'ACTIONS'].map(h => (
            <span key={h} style={{
              fontFamily: 'var(--font-sans)', fontSize: 10, fontWeight: 600,
              textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)',
            }}>
              {h}
            </span>
          ))}
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[...Array(4)].map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 16, opacity: 1 - i * 0.2 }} />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && scans.length === 0 && (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            padding: '60px 24px', gap: 12,
          }}>
            <Clock size={40} color="var(--text-muted)" strokeWidth={1.2} />
            <p style={{
              fontFamily: 'var(--font-sans)', fontSize: 15, fontWeight: 600,
              color: 'var(--text-secondary)', margin: 0,
            }}>
              No scheduled scans yet
            </p>
            <p style={{
              fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)', margin: 0,
            }}>
              Automate your security scanning on a recurring schedule
            </p>
            <Link
              href="/dashboard/scheduled-scans/new"
              style={{
                marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '8px 16px', borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)',
                textDecoration: 'none', fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600,
              }}
            >
              <Plus size={14} />
              New Schedule
            </Link>
          </div>
        )}

        {/* No results after filter */}
        {!loading && scans.length > 0 && filtered.length === 0 && (
          <div style={{
            padding: '40px 24px', textAlign: 'center',
          }}>
            <p style={{
              fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)',
            }}>
              No schedules match your filter
            </p>
          </div>
        )}

        {/* Rows */}
        {!loading && filtered.map((scan, idx) => {
          const { label: nextLabel, urgent } = formatNextRun(scan.next_run_at);
          const schedule = scan.cron_description || describeLocal(scan.cron_expression);

          return (
            <div
              key={scan.id}
              onClick={() => router.push(`/dashboard/scheduled-scans/${scan.id}/edit`)}
              style={{
                display: 'grid',
                gridTemplateColumns: '1.5fr 1.2fr 100px 100px 100px 80px 100px',
                gap: 12, padding: '12px 20px', alignItems: 'center',
                borderBottom: idx < filtered.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                cursor: 'pointer',
                transition: 'background-color var(--transition-fast)',
              }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              {/* Target */}
              <div style={{ minWidth: 0 }}>
                <p style={{
                  fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600,
                  color: 'var(--text-primary)', margin: '0 0 2px 0',
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                  {scan.target}
                </p>
                {scan.label && (
                  <p style={{
                    fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)',
                    margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {scan.label}
                  </p>
                )}
              </div>

              {/* Schedule */}
              <p style={{
                fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-secondary)',
                margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {schedule}
              </p>

              {/* Preset */}
              <div>
                {scan.preset_key && (
                  <span style={{
                    fontFamily: 'var(--font-sans)', fontSize: 11, padding: '2px 8px',
                    borderRadius: 'var(--radius-xs)', border: '1px solid var(--border-default)',
                    backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)',
                    textTransform: 'capitalize',
                  }}>
                    {scan.preset_key.replace(/_/g, ' ')}
                  </span>
                )}
              </div>

              {/* Next run */}
              <span style={{
                fontFamily: 'var(--font-sans)', fontSize: 12,
                fontWeight: urgent ? 600 : 400,
                color: urgent ? 'var(--status-warning)' : 'var(--text-muted)',
              }}>
                {scan.is_active ? nextLabel : '—'}
              </span>

              {/* Last run */}
              <span style={{
                fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)',
              }}>
                {timeAgo(scan.last_run_at)}
              </span>

              {/* Status toggle */}
              <div onClick={e => e.stopPropagation()}>
                <button
                  onClick={() => handleToggle(scan.id)}
                  disabled={toggling === scan.id}
                  style={{
                    position: 'relative', width: 36, height: 20, borderRadius: 10,
                    backgroundColor: scan.is_active ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                    border: `1px solid ${scan.is_active ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
                    cursor: toggling === scan.id ? 'wait' : 'pointer',
                    transition: 'all var(--transition-fast)',
                    opacity: toggling === scan.id ? 0.5 : 1,
                  }}
                >
                  <span style={{
                    position: 'absolute', top: 2,
                    left: scan.is_active ? 17 : 2,
                    width: 14, height: 14, borderRadius: '50%',
                    backgroundColor: scan.is_active ? 'var(--text-inverse)' : 'var(--text-muted)',
                    transition: 'left var(--transition-fast)',
                  }} />
                </button>
              </div>

              {/* Actions */}
              <div
                onClick={e => e.stopPropagation()}
                style={{ display: 'flex', alignItems: 'center', gap: 4 }}
              >
                <Link
                  href={`/dashboard/scheduled-scans/${scan.id}/edit`}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    width: 28, height: 28, borderRadius: 'var(--radius-xs)',
                    color: 'var(--text-muted)', textDecoration: 'none',
                    transition: 'all var(--transition-fast)',
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-hover)';
                    (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)';
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                    (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                  }}
                  title="Edit"
                >
                  <Pencil size={13} />
                </Link>

                <button
                  onClick={() => setDeleteId(scan.id)}
                  disabled={deleting === scan.id}
                  title="Delete"
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    width: 28, height: 28, borderRadius: 'var(--radius-xs)',
                    color: 'var(--text-muted)', background: 'none', border: 'none',
                    cursor: 'pointer', transition: 'all var(--transition-fast)',
                    opacity: deleting === scan.id ? 0.4 : 1,
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--status-error-bg)';
                    (e.currentTarget as HTMLElement).style.color = 'var(--danger)';
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                    (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                  }}
                >
                  <Trash2 size={13} />
                </button>

                {scan.last_scan_id && (
                  <Link
                    href={`/dashboard/scans/${scan.last_scan_id}`}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      width: 28, height: 28, borderRadius: 'var(--radius-xs)',
                      color: 'var(--text-muted)', textDecoration: 'none',
                      transition: 'all var(--transition-fast)',
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-subtle)';
                      (e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)';
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                      (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                    }}
                    title="View last scan"
                    onClick={e => e.stopPropagation()}
                  >
                    <ExternalLink size={13} />
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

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
