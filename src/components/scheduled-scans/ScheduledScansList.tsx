'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { Plus, RefreshCw, Clock, Search, X, CalendarClock, Play, Pause, Activity, CalendarDays, ChevronDown } from 'lucide-react';
import { scheduledScansAPI } from '@/features/scheduled-scans/services/scheduled-scans.service';
import type { ScheduledScanV2 as ScheduledScan } from '@/features/scheduled-scans/types';
import { useAuth } from '@/contexts/auth-context';
import { useToast } from '@/contexts/toast-context';
import { FeatureGate } from '@/features/entitlements/components/FeatureGate';
import { isDueToday } from './ScheduledScansTable';
import { ScheduledScansTable } from './ScheduledScansTable';
import { ScheduledScanDrawer } from './ScheduledScanDrawer';
import ConfirmDialog from '../ui/ConfirmDialog';
import { getToolDisplayName } from '@/lib/config/tools';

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
  return (
    <FeatureGate
      feature="scheduled_scans"
      featureName="Scheduled Scans"
      description="Automate recurring vulnerability scans across your attack surface on custom schedules."
      requiredTier="pro"
    >
      <ScheduledScansListContent />
    </FeatureGate>
  );
}

function ScheduledScansListContent() {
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
  const fetchScans = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await scheduledScansAPI.list({ limit: 200, offset: 0 });
      setScans(res.items);
    } catch (e: unknown) {
      if (!silent) {
        const msg =
          (e as any)?.response?.data?.error?.detail ??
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
    const targetScan = scans.find(s => s.id === id);
    if (!targetScan) return;
    setToggling(id);
    try {
      const updated = targetScan.is_active
        ? await scheduledScansAPI.pause(id)
        : await scheduledScansAPI.resume(id);

      setScans(prev => prev.map(s =>
        s.id === id
          ? { ...s, is_active: updated.is_active, next_run_at: updated.next_run_at ?? s.next_run_at }
          : s
      ));
    } catch (e: unknown) {
      const msg =
        (e as any)?.response?.data?.error?.detail ??
        (e as any)?.response?.data?.detail ??
        (e as any)?.error?.message ??
        'Could not update schedule status';
      toastError('Action failed', msg);
    } finally {
      setToggling(null);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      await scheduledScansAPI.delete(id);
      setScans(prev => prev.filter(s => s.id !== id));
      if (selectedId === id) setSelectedId(null);
    } catch (e: unknown) {
      const msg =
        (e as any)?.response?.data?.error?.detail ??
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
      const res = await scheduledScansAPI.runNow(id);
      toastSuccess('Scan triggered', `${target} — scan queued`);
      const scanId = res?.scan_id;
      if (scanId) {
        setScans(prev => prev.map(s => s.id === id ? { ...s, last_scan_id: scanId } : s));
      }
    } catch (e: unknown) {
      const msg =
        (e as any)?.response?.data?.error?.detail ??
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

  return (
    <div className="p-4 sm:p-6 lg:p-8 flex flex-col gap-6 w-full">

      {/* Header Banner */}
      <div className="p-6 sm:p-7 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary-text)]">
              <CalendarClock size={18} />
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
              Scheduled Scans
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] m-0">
            {loading ? (
              'Synchronizing active scan schedules…'
            ) : (
              <span>
                Automating recurring security audits across <strong className="text-[var(--text-primary)]">{scans.length} schedule{scans.length !== 1 ? 's' : ''}</strong> ({activeCount} active, {pausedCount} paused)
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => fetchScans()}
            title="Refresh schedules"
            disabled={loading}
            className="w-10 h-10 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-all cursor-pointer disabled:opacity-50 shadow-2xs"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
          <Link
            href="/dashboard/scheduled-scans/new"
            className="inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-bold rounded-xl bg-[var(--accent-primary)] hover:opacity-90 text-white transition-all no-underline shadow-xs cursor-pointer"
          >
            <Plus size={15} strokeWidth={2.5} />
            <span>New Schedule</span>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      {!loading && scans.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: 'Total Schedules', value: scans.length, icon: Activity, color: 'text-[var(--text-primary)]', bg: 'bg-[var(--bg-elevated)]' },
            { label: 'Active Schedules', value: activeCount, icon: Play, color: 'text-[var(--status-success)]', bg: 'bg-[var(--status-success-bg)]' },
            { label: 'Paused Schedules', value: pausedCount, icon: Pause, color: 'text-[var(--text-muted)]', bg: 'bg-[var(--bg-elevated)]' },
            { label: 'Due Today', value: dueTodayCount, icon: CalendarDays, color: 'text-[var(--accent-primary-text)]', bg: 'bg-[var(--accent-subtle)]' },
          ].map((s) => (
            <div
              key={s.label}
              className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xs flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {s.label}
                </span>
                <div className={`w-7 h-7 rounded-lg ${s.bg} flex items-center justify-center ${s.color}`}>
                  <s.icon size={13} />
                </div>
              </div>
              <p className={`text-2xl sm:text-3xl font-black font-mono tracking-tight m-0 ${s.color}`}>
                {s.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between gap-3 p-4 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-dim)] text-xs font-semibold text-[var(--danger)]">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => fetchScans()}
            className="px-3 py-1.5 rounded-lg border border-[var(--danger-border)] bg-transparent text-[var(--danger)] text-xs font-bold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Filter Bar */}
      {!loading && scans.length > 0 && (
        <div className="flex items-center justify-between gap-3.5 flex-wrap bg-[var(--bg-card)] p-3 sm:p-4 rounded-2xl border border-[var(--border-default)] shadow-xs">
          <div className="flex items-center gap-3 flex-wrap flex-1 min-w-[300px]">
            {/* Elevated Search Input */}
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search target hostname or label…"
                className="w-full h-10 pl-9 pr-9 text-xs rounded-xl bg-[var(--bg-input)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/15 focus:outline-none text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all font-sans shadow-2xs"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] bg-transparent border-none p-0 cursor-pointer"
                >
                  <X size={14} />
                </button>
              ) : (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono font-semibold text-[var(--text-muted)] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] pointer-events-none">
                  /
                </span>
              )}
            </div>

            {/* Segmented Status Tabs with Counts */}
            <div className="inline-flex p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs">
              {[
                { key: 'all', label: 'All', count: scans.length },
                { key: 'active', label: 'Active', count: activeCount },
                { key: 'paused', label: 'Paused', count: pausedCount },
              ].map((tab) => {
                const isActive = statusFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key as StatusFilter)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer border-none ${
                      isActive
                        ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-2xs'
                        : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                        isActive
                          ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] font-black'
                          : 'bg-[var(--bg-input)] text-[var(--text-muted)]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Frequency Select */}
            <div className="relative">
              <select
                value={freqFilter}
                onChange={(e) => setFreqFilter(e.target.value as FreqFilter)}
                className="appearance-none h-10 pl-3.5 pr-8 text-xs font-semibold rounded-xl bg-[var(--bg-input)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-[var(--text-secondary)] focus:text-[var(--text-primary)] focus:outline-none cursor-pointer font-sans transition-all shadow-2xs"
              >
                <option value="all">All Frequencies</option>
                <option value="hourly">Hourly</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="custom">Custom Cron</option>
              </select>
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--text-muted)]">
                <ChevronDown size={14} />
              </div>
            </div>

            {/* Tool Select */}
            {allTools.length > 0 && (
              <div className="relative">
                <select
                  value={toolFilter}
                  onChange={(e) => setToolFilter(e.target.value)}
                  className="appearance-none h-10 pl-3.5 pr-8 text-xs font-semibold rounded-xl bg-[var(--bg-input)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-[var(--text-secondary)] focus:text-[var(--text-primary)] focus:outline-none cursor-pointer font-sans transition-all shadow-2xs"
                >
                  <option value="all">All Tool Engines</option>
                  {allTools.map((t) => (
                    <option key={t} value={t}>
                      {getToolDisplayName(t)}
                    </option>
                  ))}
                </select>
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--text-muted)]">
                  <ChevronDown size={14} />
                </div>
              </div>
            )}
          </div>

          {/* Filter Result Counter & Reset */}
          {hasActiveFilters && (
            <div className="flex items-center gap-3 ml-auto">
              <span className="text-xs text-[var(--text-muted)] font-medium">
                Showing <strong className="text-[var(--text-primary)] font-mono">{filtered.length}</strong> of {scans.length}
              </span>
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-bold rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] cursor-pointer transition-all shadow-2xs"
              >
                <X size={13} />
                <span>Clear Filters</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="flex flex-col gap-3">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="h-16 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] animate-pulse"
              style={{ opacity: 1 - i * 0.2 }}
            />
          ))}
        </div>
      )}

      {/* Empty State — No Schedules */}
      {!loading && !error && scans.length === 0 && (
        <div className="p-12 sm:p-16 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col items-center justify-center text-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary-text)]">
            <CalendarClock size={28} />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black text-[var(--text-primary)] m-0 mb-1">
              No Scheduled Scans Configured
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] m-0 max-w-md">
              Automate continuous attack surface audits on a recurring hourly, daily, or weekly cron schedule.
            </p>
          </div>
          <Link
            href="/dashboard/scheduled-scans/new"
            className="inline-flex items-center gap-2 h-10 px-5 text-xs font-bold rounded-xl bg-[var(--accent-primary)] hover:opacity-90 text-white transition-all no-underline shadow-xs cursor-pointer mt-2"
          >
            <Plus size={15} strokeWidth={2.5} />
            <span>Create First Schedule</span>
          </Link>
        </div>
      )}

      {/* Empty State — Filter Zero */}
      {!loading && scans.length > 0 && filtered.length === 0 && (
        <div className="p-10 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col items-center justify-center text-center gap-3">
          <p className="text-sm font-bold text-[var(--text-primary)] m-0">
            No scheduled scans match your active filters
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="px-4 py-2 text-xs font-bold rounded-xl text-[var(--accent-primary-text)] bg-[var(--accent-subtle)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-white cursor-pointer transition-all shadow-2xs"
          >
            Clear All Filters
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
          onSelect={(id) => setSelectedId((prev) => (prev === id ? null : id))}
          onToggle={handleToggle}
          onDelete={(id) => setDeleteId(id)}
          onTrigger={handleTrigger}
        />
      )}

      {/* Detail Drawer */}
      <ScheduledScanDrawer
        scan={selectedScan}
        onClose={() => setSelectedId(null)}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteId}
        title="Delete scan schedule"
        message="This recurring schedule will be terminated permanently."
        detail="Previously completed scan runs and security findings generated by this schedule remain preserved in your history."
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
