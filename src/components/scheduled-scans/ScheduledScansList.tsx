'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { Plus, RefreshCw, Clock, Search, X } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/contexts/auth-context';
import { isDueToday } from './ScheduledScansTable';
import { ScheduledScansTable } from './ScheduledScansTable';
import { ScheduledScanDrawer } from './ScheduledScanDrawer';
import ConfirmDialog from '../ui/ConfirmDialog';
import type { ScheduledScan } from './types';

// ─── Filter types ─────────────────────────────────────────────────────────────

type StatusFilter    = 'all' | 'active' | 'paused';
type FreqFilter      = 'all' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'custom';

function getFrequency(scan: ScheduledScan): FreqFilter {
  if (scan.preset_key) {
    if (scan.preset_key === 'hourly')   return 'hourly';
    if (scan.preset_key.startsWith('daily'))   return 'daily';
    if (scan.preset_key.startsWith('weekly'))  return 'weekly';
    if (scan.preset_key.startsWith('monthly')) return 'monthly';
  }
  const cron = scan.cron_expression;
  const [min, hour, dom] = cron.split(' ');
  if (min === '0' && hour === '*') return 'hourly';
  if (dom === '*' && !cron.includes('1-5')) {
    const parts = cron.split(' ');
    if (parts[4] !== '*') return 'weekly';
    if (parts[2] !== '*') return 'monthly';
    return 'daily';
  }
  return 'custom';
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function ScheduledScansList() {
  const { user, hasFeature } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [scans,      setScans]      = useState<ScheduledScan[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState<string | null>(null);
  const [toggling,   setToggling]   = useState<string | null>(null);
  const [deleting,   setDeleting]   = useState<string | null>(null);
  const [triggering, setTriggering] = useState<string | null>(null);
  const [deleteId,   setDeleteId]   = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [freqFilter,   setFreqFilter]   = useState<FreqFilter>('all');
  const [toolFilter,   setToolFilter]   = useState<string>('all');
  const [search,     setSearch]     = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { success: toastSuccess, error: toastError } = useToast();

  // ── Fetch ──────────────────────────────────────────────────────────────────
  // Pass is_active to backend when a status filter is set (server-side).
  // limit=200 fetches all records in a single call; users rarely have >200 schedules.

  const fetchScans = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const params: Record<string, unknown> = { limit: 200, offset: 0 };
      const { data } = await ptkClient.get('/api/v1/scheduled-scans', { params });
      const raw = data?.data ?? data;
      const items: ScheduledScan[] = Array.isArray(raw)
        ? raw
        : (raw?.items ?? raw?.scheduled_scans ?? []);
      setScans(items);
    } catch (e: unknown) {
      if (!silent) {
        const msg =
          (e as any)?.response?.data?.detail ??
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
    try {
      const { data } = await ptkClient.patch(`/api/v1/scheduled-scans/${id}/toggle`);
      const responseData = data?.data ?? data;
      setScans(prev => prev.map(s =>
        s.id === id
          ? { ...s, is_active: responseData.is_active, next_run_at: responseData.next_run_at ?? s.next_run_at }
          : s
      ));
    } catch (e: unknown) {
      const msg =
        (e as any)?.response?.data?.detail ??
        (e as any)?.error?.message ??
        'Could not toggle schedule';
      toastError('Toggle failed', msg);
    } finally {
      setToggling(null);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      await ptkClient.delete(`/api/v1/scheduled-scans/${id}`);
      setScans(prev => prev.filter(s => s.id !== id));
      if (selectedId === id) setSelectedId(null);
    } catch (e: unknown) {
      const msg =
        (e as any)?.response?.data?.detail ??
        (e as any)?.error?.message ??
        'Could not delete schedule';
      toastError('Delete failed', msg);
    } finally {
      setDeleting(null);
    }
  };

  const handleTrigger = async (id: string, target: string) => {
    setTriggering(id);
    try {
      const { data } = await ptkClient.post(`/api/v1/scheduled-scans/${id}/trigger`);
      const responseData = data?.data ?? data;
      toastSuccess('Scan triggered', `${target} — scan queued`);
      const scanId = responseData?.scan_id;
      if (scanId) {
        setScans(prev => prev.map(s => s.id === id ? { ...s, last_scan_id: scanId } : s));
      }
    } catch (e: unknown) {
      const msg =
        (e as any)?.response?.data?.detail ??
        (e instanceof Error ? e.message : null);
      toastError('Trigger failed', msg ?? target);
    } finally {
      setTriggering(null);
    }
  };

  // ── Derived ────────────────────────────────────────────────────────────────

  const activeCount   = scans.filter(s =>  s.is_active).length;
  const pausedCount   = scans.filter(s => !s.is_active).length;
  const dueTodayCount = scans.filter(s =>  s.is_active && isDueToday(s.next_run_at)).length;

  // All unique tools across all schedules — for the tool filter dropdown
  const allTools = Array.from(new Set(scans.flatMap(s => s.tools))).sort();

  const filtered = scans.filter(s => {
    if (statusFilter === 'active' && !s.is_active) return false;
    if (statusFilter === 'paused' &&  s.is_active) return false;
    if (freqFilter !== 'all' && getFrequency(s) !== freqFilter) return false;
    if (toolFilter !== 'all' && !s.tools.includes(toolFilter)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const targetStr = (s.target ?? s.target_group_id ?? '').toLowerCase();
      return targetStr.includes(q) || (s.label?.toLowerCase().includes(q) ?? false);
    }
    return true;
  });

  const selectedScan = scans.find(s => s.id === selectedId) ?? null;

  const hasActiveFilters =
    statusFilter !== 'all' || freqFilter !== 'all' || toolFilter !== 'all' || search.trim() !== '';

  const clearFilters = () => {
    setStatusFilter('all');
    setFreqFilter('all');
    setToolFilter('all');
    setSearch('');
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  if (!isAdmin && !hasFeature('scheduled_scans')) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 12, fontFamily: 'var(--font-sans)' }}>
        <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Scheduled Scans not available</p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Contact your admin to enable this feature.</p>
      </div>
    );
  }

  return (
    <div style={{ padding: 'clamp(16px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-sans)', fontSize: 20, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px' }}>
            Scheduled Scans
          </h1>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
            {loading
              ? 'Loading…'
              : `${scans.length} schedule${scans.length !== 1 ? 's' : ''} · ${activeCount} active`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            onClick={() => fetchScans()}
            title="Refresh"
            disabled={loading}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 36, height: 36, borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)',
              color: 'var(--text-muted)', cursor: loading ? 'default' : 'pointer',
              opacity: loading ? 0.5 : 1,
            }}
          >
            <RefreshCw size={14} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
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
            <Plus size={14} /> New Schedule
          </Link>
        </div>
      </div>

      {/* Stats strip */}
      {!loading && scans.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
          {[
            { label: 'Total',     value: scans.length,  color: 'var(--text-primary)'   },
            { label: 'Active',    value: activeCount,   color: 'var(--status-success)' },
            { label: 'Paused',    value: pausedCount,   color: 'var(--text-muted)'     },
            { label: 'Due Today', value: dueTodayCount, color: 'var(--accent-primary)' },
          ].map(s => (
            <div key={s.label} style={{
              padding: '10px 14px', borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-subtle)',
            }}>
              <p style={{
                fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em',
                color: 'var(--text-muted)', margin: '0 0 4px', fontFamily: 'var(--font-sans)',
              }}>
                {s.label}
              </p>
              <p style={{ fontSize: 22, fontWeight: 700, color: s.color, margin: 0, fontFamily: 'var(--font-sans)', lineHeight: 1 }}>
                {s.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
          padding: '12px 16px', borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--danger-border)', backgroundColor: 'var(--danger-dim)',
          fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--danger)',
        }}>
          <span>{error}</span>
          <button
            onClick={() => fetchScans()}
            style={{
              padding: '4px 12px', borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--danger-border)', backgroundColor: 'transparent',
              color: 'var(--danger)', cursor: 'pointer', fontSize: 12,
              fontFamily: 'var(--font-sans)', fontWeight: 500,
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Filter bar */}
      {!loading && scans.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>

          {/* Search */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            width: 220, padding: '7px 12px', borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-input)',
          }}>
            <Search size={13} color="var(--text-muted)" style={{ flexShrink: 0 }} />
            <input
              type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search target or label…"
              style={{
                flex: 1, border: 'none', outline: 'none', background: 'transparent',
                fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-primary)',
              }}
            />
            {search && (
              <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--text-muted)', display: 'flex' }}>
                <X size={12} />
              </button>
            )}
          </div>

          {/* Status pills */}
          <div style={{ display: 'flex', gap: 4 }}>
            {(['all', 'active', 'paused'] as StatusFilter[]).map(f => (
              <button
                key={f} onClick={() => setStatusFilter(f)}
                style={{
                  padding: '5px 11px', borderRadius: 'var(--radius-pill)',
                  border: `1px solid ${statusFilter === f ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                  backgroundColor: statusFilter === f ? 'var(--accent-subtle)' : 'transparent',
                  color: statusFilter === f ? 'var(--accent-primary)' : 'var(--text-muted)',
                  cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 12,
                  fontWeight: 500, textTransform: 'capitalize',
                }}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Frequency select */}
          <select
            value={freqFilter}
            onChange={e => setFreqFilter(e.target.value as FreqFilter)}
            style={{
              padding: '5px 10px', borderRadius: 'var(--radius-sm)',
              border: `1px solid ${freqFilter !== 'all' ? 'var(--accent-primary)' : 'var(--border-default)'}`,
              backgroundColor: freqFilter !== 'all' ? 'var(--accent-subtle)' : 'var(--bg-input)',
              color: freqFilter !== 'all' ? 'var(--accent-primary)' : 'var(--text-secondary)',
              fontFamily: 'var(--font-sans)', fontSize: 12, cursor: 'pointer',
              outline: 'none',
            }}
          >
            <option value="all">All frequencies</option>
            <option value="hourly">Hourly</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="custom">Custom</option>
          </select>

          {/* Tool select — only shown when there are tools to filter */}
          {allTools.length > 0 && (
            <select
              value={toolFilter}
              onChange={e => setToolFilter(e.target.value)}
              style={{
                padding: '5px 10px', borderRadius: 'var(--radius-sm)',
                border: `1px solid ${toolFilter !== 'all' ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                backgroundColor: toolFilter !== 'all' ? 'var(--accent-subtle)' : 'var(--bg-input)',
                color: toolFilter !== 'all' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                fontFamily: 'var(--font-sans)', fontSize: 12, cursor: 'pointer',
                outline: 'none',
              }}
            >
              <option value="all">All tools</option>
              {allTools.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          )}

          {/* Clear filters */}
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              style={{
                display: 'flex', alignItems: 'center', gap: 4,
                padding: '5px 10px', borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)', backgroundColor: 'transparent',
                color: 'var(--text-muted)', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 12,
              }}
            >
              <X size={11} /> Clear
            </button>
          )}

          {/* Result count */}
          {hasActiveFilters && (
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)' }}>
              {filtered.length} of {scans.length}
            </span>
          )}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="ptk-skeleton"
              style={{ height: 48, borderRadius: 'var(--radius-sm)', opacity: 1 - i * 0.18 }}
            />
          ))}
        </div>
      )}

      {/* Empty state — no schedules at all */}
      {!loading && !error && scans.length === 0 && (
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
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)', margin: 0, textAlign: 'center', maxWidth: 320 }}>
            Automate your security scanning on a recurring cron schedule. Set it once — Pentoolkit runs it for you.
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
            <Plus size={14} /> New Schedule
          </Link>
        </div>
      )}

      {/* Empty state — no results after filtering */}
      {!loading && scans.length > 0 && filtered.length === 0 && (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          padding: '40px 24px', gap: 10,
          backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-md)',
        }}>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
            No schedules match your filters
          </p>
          <button
            onClick={clearFilters}
            style={{
              padding: '6px 14px', borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)', backgroundColor: 'transparent',
              color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 13,
            }}
          >
            Clear filters
          </button>
        </div>
      )}

      {/* Table */}
      {!loading && filtered.length > 0 && (
        <ScheduledScansTable
          scans={filtered}
          selectedId={selectedId}
          toggling={toggling}
          deleting={deleting}
          triggering={triggering}
          onSelect={id => setSelectedId(prev => prev === id ? null : id)}
          onToggle={handleToggle}
          onDelete={id => setDeleteId(id)}
          onTrigger={handleTrigger}
        />
      )}

      {/* Detail drawer */}
      <ScheduledScanDrawer
        scan={selectedScan}
        onClose={() => setSelectedId(null)}
      />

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
          await handleDelete(deleteId);
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
