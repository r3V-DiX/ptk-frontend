'use client';
// Path: src/app/dashboard/bulk-scans/page.tsx
// Standalone bulk scans list — mirrors the BulkScanSection in scans page
// but as a full page with more detail and a proper header

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ptkClient } from '@/lib/api/client';

const mono: React.CSSProperties = { fontFamily: 'var(--font-mono)' };
const card: React.CSSProperties = { backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '2px' };

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

interface BulkScanRow {
  id:                string;
  status:            string;
  total_targets:     number;
  completed_targets: number;
  failed_targets:    number;
  progress_percent:  number;
  total_findings:    number;
  tools:             string[];
  parent_target:     string | null;
  targets?:          string[];
  created_at:        string;
  completed_at?:     string;
  started_at?:       string;
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, { color: string; bg: string; border: string }> = {
  completed: { color:'var(--accent-primary)',     bg: 'var(--accent-subtle)',  border: 'var(--accent-border)'  },
  running:   { color: 'var(--status-warning)',       bg: 'var(--status-warning-bg)',    border: 'var(--warning-border)'   },
  queued:    { color: 'var(--text-muted)', bg: 'var(--bg-elevated)',    border: 'var(--border-default)' },
  failed:    { color: 'var(--danger)',     bg: 'var(--status-error-bg)',  border: 'var(--danger-border)'  },
  cancelled: { color: 'var(--text-muted)', bg: 'var(--bg-elevated)',    border: 'var(--border-default)' },
};

function isActive(status: string) {
  return status === 'running' || status === 'queued';
}

function formatDate(d?: string) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  });
}

function formatDuration(start?: string, end?: string) {
  if (!start || !end) return null;
  const s = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}

function findingsColor(n: number) {
  if (n === 0)  return 'var(--text-muted)';
  if (n >= 15)  return 'var(--danger)';
  if (n >= 8)   return 'var(--status-warning)';
  return 'var(--text-primary)';
}

// ─────────────────────────────────────────────────────────────────────────────
// STATUS PILL
// ─────────────────────────────────────────────────────────────────────────────

function StatusPill({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.queued;
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-xs font-bold"
      style={{ color: cfg.color, backgroundColor: cfg.bg, border: `1px solid ${cfg.border}`, ...mono }}
    >
      {isActive(status) ? (
        <span className="w-1.5 h-1.5 rounded-full animate-ping inline-block flex-shrink-0"
          style={{ backgroundColor: cfg.color }} />
      ) : (
        <span className="w-1.5 h-1.5 rounded-full inline-block flex-shrink-0"
          style={{ backgroundColor: cfg.color }} />
      )}
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PROGRESS BAR
// ─────────────────────────────────────────────────────────────────────────────

function ProgressBar({ percent, status }: { percent: number; status: string }) {
  const color = status === 'running'   ? 'var(--status-warning)'
              : status === 'completed' ?'var(--accent-primary)'
              : status === 'failed'    ? 'var(--danger)'
              : 'var(--border-strong)';
  return (
    <div className="w-full rounded-full overflow-hidden"
      style={{ height: 3, backgroundColor: 'var(--border-default)', minWidth: 80 }}>
      <div className="h-full rounded-full transition-all duration-700"
        style={{ width: `${percent}%`, backgroundColor: color }} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SUMMARY STAT
// ─────────────────────────────────────────────────────────────────────────────

function StatBox({ label, value, color }: { label: string; value: number | string; color?: string }) {
  return (
    <div className="px-5 py-4 rounded-sm" style={card}>
      <p className="text-xs uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)', ...mono }}>{label}</p>
      <p className="text-2xl font-bold" style={{ color: color ?? 'var(--text-primary)', ...mono }}>{value}</p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────────────────────────────────────

export default function BulkScansPage() {
  const router = useRouter();

  const [bulkScans,  setBulkScans]  = useState<BulkScanRow[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [total,      setTotal]      = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchBulkScans = useCallback(async () => {
    try {
      const res  = await ptkClient.get('/api/v1/bulk-scans', { params: { limit: 50, offset: 0 } });
      const data = res.data;
      const list: BulkScanRow[] = Array.isArray(data)
        ? data
        : data?.items ?? data?.bulk_scans ?? [];
      setBulkScans(list);
      setTotal(data?.total ?? list.length);
    } catch {
      setBulkScans([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => { fetchBulkScans(); }, [fetchBulkScans]);

  // Poll while any active scans exist
  useEffect(() => {
    const hasActive = bulkScans.some(b => isActive(b.status));
    if (!hasActive) return;
    const id = setInterval(fetchBulkScans, 5000);
    return () => clearInterval(id);
  }, [bulkScans, fetchBulkScans]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm('Delete this bulk scan and all child scans?')) return;
    setDeletingId(id);
    try {
      await ptkClient.delete(`/api/v1/bulk-scans/${id}`);
      setBulkScans(prev => prev.filter(b => b.id !== id));
      setTotal(prev => prev - 1);
    } catch { /* silent */ }
    setDeletingId(null);
  };

  // ── Derived summary stats ──────────────────────────────────────────────────

  const activeCount    = bulkScans.filter(b => isActive(b.status)).length;
  const completedCount = bulkScans.filter(b => b.status === 'completed').length;
  const totalFindings  = bulkScans.reduce((sum, b) => sum + (b.total_findings ?? 0), 0);
  const totalTargets   = bulkScans.reduce((sum, b) => sum + (b.total_targets  ?? 0), 0);

  return (
    <div className="flex flex-col min-h-full" style={mono}>

      {/* ── Header ── */}
      <div
        className="px-6 py-5 flex-shrink-0"
        style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)' }}
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              {activeCount > 0 && (
                <span
                  className="flex items-center gap-1 px-1.5 py-0.5 rounded-sm"
                  style={{ color: 'var(--status-warning)', backgroundColor: 'var(--status-warning-bg)', border: '1px solid var(--warning-border)', fontSize: 10 }}
                >
                  <span className="w-1.5 h-1.5 rounded-full animate-ping inline-block"
                    style={{ backgroundColor: 'var(--status-warning)' }} />
                  {activeCount} active
                </span>
              )}
            </div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Bulk Scans</h1>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Multi-target scan batches — per-target drill-down available on each
            </p>
          </div>

          <Link
            href="/dashboard/scans/new?mode=bulk"
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-sm tracking-wider"
            style={{ color:'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)' }}
            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.75')}
            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
          >
            + New Bulk Scan
          </Link>
        </div>
      </div>

      <div className="px-6 py-5 space-y-5 flex-1">

        {/* ── Summary stats ── */}
        {!loading && bulkScans.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatBox label="Total Batches"   value={total}          />
            <StatBox label="Active"          value={activeCount}    color={activeCount > 0 ? 'var(--status-warning)' : undefined} />
            <StatBox label="Total Targets"   value={totalTargets}   />
            <StatBox label="Total Findings"  value={totalFindings}  color={totalFindings > 0 ? 'var(--severity-high)' : undefined} />
          </div>
        )}

        {/* ── Table ── */}
        <div style={card}>
          {/* Table header */}
          <div
            className="flex items-center justify-between px-5 py-3"
            style={{ borderBottom: '1px solid var(--border-default)' }}
          >
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                {loading ? 'Loading...' : `${total} batch${total !== 1 ? 'es' : ''}`}
              </span>
            </div>
            <button
              onClick={fetchBulkScans}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm transition-colors"
              style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-primary)')}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}
            >
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                <path d="M1 6a5 5 0 105-.98" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                <path d="M6 1v2.5L4.5 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
              Refresh
            </button>
          </div>

          {/* Loading skeleton */}
          {loading && (
            <div className="p-5 space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex items-center gap-4 animate-pulse">
                  <div className="h-3 w-32 rounded-sm" style={{ backgroundColor: 'var(--border-default)' }} />
                  <div className="h-5 w-20 rounded-sm" style={{ backgroundColor: 'var(--border-default)' }} />
                  <div className="h-3 flex-1 rounded-sm" style={{ backgroundColor: 'var(--border-default)' }} />
                  <div className="h-3 w-10 rounded-sm" style={{ backgroundColor: 'var(--border-default)' }} />
                  <div className="h-3 w-16 rounded-sm" style={{ backgroundColor: 'var(--border-default)' }} />
                </div>
              ))}
            </div>
          )}

          {/* Empty */}
          {!loading && bulkScans.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 gap-2">
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>No bulk scans yet</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Switch to{' '}
                <span style={{ color:'var(--accent-primary)' }}>⊞ Bulk</span>{' '}
                mode in New Scan to create one
              </p>
              <Link
                href="/dashboard/scans/new?mode=bulk"
                className="mt-3 text-xs px-3 py-1.5 rounded-sm"
                style={{ color:'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)' }}
              >
                + New Bulk Scan
              </Link>
            </div>
          )}

          {/* Table */}
          {!loading && bulkScans.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                    {[
                      { label: 'Domain / Targets', cls: '' },
                      { label: 'Status',           cls: '' },
                      { label: 'Targets',          cls: 'bulk-col-targets' },
                      { label: 'Progress',         cls: 'bulk-col-progress' },
                      { label: 'Findings',         cls: '' },
                      { label: 'Tools',            cls: 'bulk-col-tools' },
                      { label: 'Duration',         cls: 'bulk-col-duration' },
                      { label: 'Date',             cls: 'bulk-col-date' },
                      { label: '',                 cls: '' },
                    ].map((h, i) => (
                      <th
                        key={i}
                        className={`px-5 py-3 text-left font-medium uppercase tracking-wider ${h.cls}`}
                        style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)' }}
                      >
                        {h.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bulkScans.map((b, idx) => {
                    const isDel     = deletingId === b.id;
                    const duration  = formatDuration(b.started_at, b.completed_at);
                    const isLast    = idx === bulkScans.length - 1;

                    return (
                      <tr
                        key={b.id}
                        className="group cursor-pointer transition-colors"
                        style={{ borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)' }}
                        onClick={() => router.push(`/dashboard/scans/bulk/${encodeURIComponent(b.id)}`)}
                        onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                        onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                      >
                        {/* Domain / Targets */}
                        <td className="px-5 py-3.5">
                          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {b.parent_target ?? b.targets?.[0] ?? (
                              <span style={{ color: 'var(--text-muted)' }}>{b.total_targets} targets</span>
                            )}
                          </span>
                          {b.parent_target && b.total_targets > 1 && (
                            <span className="block text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                              +{b.total_targets - 1} more
                            </span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="px-5 py-3.5">
                          <StatusPill status={b.status} />
                        </td>

                        {/* Targets */}
                        <td className="px-5 py-3.5 bulk-col-targets">
                            <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                              {b.completed_targets}
                            <span style={{ color: 'var(--text-muted)' }}>/{b.total_targets}</span>
                          </span>
                          {b.failed_targets > 0 && (
                            <span className="ml-1.5" style={{ color: 'var(--danger)' }}>
                              ({b.failed_targets} failed)
                            </span>
                          )}
                        </td>

                        {/* Progress */}
                        <td className="px-5 py-3.5 bulk-col-progress" style={{ minWidth: 100 }}>
                          <div className="flex items-center gap-2">
                            <ProgressBar percent={b.progress_percent} status={b.status} />
                            <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
                              {b.progress_percent}%
                            </span>
                          </div>
                        </td>

                        {/* Findings */}
                        <td className="px-5 py-3.5">
                          <span className="font-bold" style={{ color: findingsColor(b.total_findings) }}>
                            {b.total_findings}
                          </span>
                        </td>

                        {/* Tools */}
                        <td className="px-5 py-3.5 bulk-col-tools">
                          <div className="flex flex-wrap gap-1">
                            {(b.tools ?? []).map(t => (
                              <span
                                key={t}
                                className="px-1.5 py-0.5 rounded-sm"
                                style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-default)' }}
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        </td>

                        {/* Duration */}
                        <td className="px-5 py-3.5 bulk-col-duration" style={{ color: 'var(--text-muted)' }}>
                          {duration ?? '—'}
                        </td>

                        {/* Date */}
                        <td className="px-5 py-3.5 bulk-col-date" style={{ color: 'var(--text-muted)' }}>
                          {formatDate(b.created_at)}
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-3.5" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={e => handleDelete(b.id, e)}
                              disabled={isDel}
                              className="p-1.5 rounded-sm transition-colors disabled:opacity-40"
                              style={{ color: 'var(--text-muted)' }}
                              onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--danger)'; el.style.backgroundColor = 'var(--status-error-bg)'; }}
                              onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-muted)'; el.style.backgroundColor = 'transparent'; }}
                            >
                              {isDel ? (
                                <span
                                  className="w-3.5 h-3.5 rounded-full animate-spin inline-block"
                                  style={{ borderWidth: 1, borderStyle: 'solid', borderTopColor: 'transparent', borderRightColor: 'var(--danger)', borderBottomColor: 'var(--danger)', borderLeftColor: 'var(--danger)' }}
                                />
                              ) : (
                                <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              )}
                            </button>
                            <Link
                              href={`/dashboard/scans/bulk/${encodeURIComponent(b.id)}`}
                              className="px-3 py-1.5 rounded-sm text-xs font-bold tracking-wider"
                              style={{ color:'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)' }}
                              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.7')}
                              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
                            >
                              View →
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @media (max-width: 1023px) {
          .bulk-col-tools    { display: none; }
          .bulk-col-duration { display: none; }
        }
        @media (max-width: 767px) {
          .bulk-col-targets  { display: none; }
          .bulk-col-date     { display: none; }
        }
        @media (max-width: 639px) {
          .bulk-col-progress { display: none; }
        }
      `}</style>
    </div>
  );
}