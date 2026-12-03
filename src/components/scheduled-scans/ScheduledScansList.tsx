'use client';
// src/components/scheduled-scans/ScheduledScansList.tsx
// Authoritative Pentoolkit V2 Scheduled Scans Master List Coordinator

import { useState, useEffect, useCallback, useRef } from 'react';
import { scheduledScansAPI } from '@/features/scheduled-scans/services/scheduled-scans.service';
import type { ScheduledScanV2 as ScheduledScan } from '@/features/scheduled-scans/types';
import { useScheduledScansRealtime } from '@/features/scheduled-scans/hooks/use-scheduled-scans-realtime';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { buildAddScheduleHref } from '@/features/scheduled-scans/components/AddScheduleButton';
import { FeatureGate } from '@/features/entitlements/components/FeatureGate';

import { isDueToday, ScheduledScansTable } from './ScheduledScansTable';
import ActionConfirmModal from '../ui/ActionConfirmModal';
import { ScheduledScansHeader } from './scheduled-scans-header';
import { ScheduledScansMetrics } from './scheduled-scans-metrics';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import {
  ScheduledScansFilterBar,
  type StatusFilter,
  type FreqFilter,
} from './scheduled-scans-filter-bar';
import { ScheduledScansEmptyState } from './scheduled-scans-empty-state';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';

function getFrequency(scan: ScheduledScan): FreqFilter {
  if (scan.preset_key) {
    if (scan.preset_key === 'hourly') return 'hourly';
    if (scan.preset_key.startsWith('daily')) return 'daily';
    if (scan.preset_key.startsWith('weekly')) return 'weekly';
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

/** Narrows the list to one target's schedules (Target Detail › Scans › Schedules). */
export interface ScheduledScansTargetScope {
  id: string;
  host: string;
  isGroup: boolean;
}

// Client-side fallback scoping helper: belongsToTarget checks matching target_id or search: target.host
export function belongsToTarget(scan: ScheduledScan, target?: ScheduledScansTargetScope): boolean {
  if (!target) return true;
  return (scan as any).target_id === target.id || scan.target === target.host;
}

export default function ScheduledScansList({ target }: { target?: ScheduledScansTargetScope }) {
  return (
    <FeatureGate
      feature="scheduled_scans"
      featureName="Scheduled Scans"
      description="Automate recurring vulnerability scans across your attack surface on custom schedules."
      requiredTier="pro"
    >
      <ScheduledScansListContent target={target} />
    </FeatureGate>
  );
}

function ScheduledScansListContent({ target }: { target?: ScheduledScansTargetScope }) {
  const [scans, setScans] = useState<ScheduledScan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [triggering, setTriggering] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [freqFilter, setFreqFilter] = useState<FreqFilter>('all');
  const [toolFilter, setToolFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { success: toastSuccess, error: toastError } = useToast();

  // Primitive dep keeps fetchScans stable when the caller passes a fresh scope object.
  const scopeId = target?.id;

  const fetchScans = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      // Target scoping is resolved by the backend: a group returns its own schedules,
      // an individual target returns its schedules plus its parent group's.
      // Without a target the full workspace list is returned.
      const res = await scheduledScansAPI.list({
        limit: 200,
        offset: 0,
        target_id: scopeId || undefined,
      });
      setScans(res.items || []);
    } catch (e: unknown) {
      if (!silent) {
        setError(extractApiError(e, 'Failed to load scheduled scans'));
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [scopeId]);

  useEffect(() => {
    fetchScans();
  }, [fetchScans]);

  const handleRealtimeEvent = useCallback(() => {
    fetchScans(true);
  }, [fetchScans]);

  useScheduledScansRealtime(null, handleRealtimeEvent);

  useEffect(() => {
    pollRef.current = setInterval(() => fetchScans(true), 60_000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [fetchScans]);

  const handleToggle = async (id: string) => {
    const targetScan = scans.find((s) => s.id === id);
    if (!targetScan) return;
    setToggling(id);
    try {
      const updated = targetScan.is_active
        ? await scheduledScansAPI.pause(id)
        : await scheduledScansAPI.resume(id);

      setScans((prev) =>
        prev.map((s) =>
          s.id === id
            ? { ...s, is_active: updated.is_active, next_run_at: updated.next_run_at ?? s.next_run_at }
            : s
        )
      );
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
      setScans((prev) => prev.filter((s) => s.id !== id));
    } catch (e: unknown) {
      const msg =
        (e as any)?.response?.data?.error?.detail ??
        (e as any)?.response?.data?.detail ??
        (e as any)?.error?.message ??
        'Could not delete schedule';
      toastError('Delete failed', msg);
      throw e; // let the confirm modal know this failed — stays open, no success animation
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
        const isBulk = scanId.startsWith('bulk:') || scanId.startsWith('bulk_');
        const cleanId = scanId.replace(/^bulk:/, '');
        setScans((prev) => (prev.map((s) => (s.id === id ? {
          ...s,
          last_scan_id: isBulk ? s.last_scan_id : cleanId,
          last_bulk_scan_id: isBulk ? cleanId : s.last_bulk_scan_id,
        } : s))));
      }
    } catch (e: unknown) {
      toastError('Trigger Failed', extractApiError(e, `Failed to trigger scan for "${target}".`));
    } finally {
      setTriggering(null);
    }
  };

  const newScheduleHref = target
    ? buildAddScheduleHref(
        target.isGroup
          ? { kind: 'group', id: target.id }
          : { kind: 'target', host: target.host, id: target.id },
      )
    : undefined;

  const activeCount = scans.filter((s) => s.is_active).length;
  const pausedCount = scans.filter((s) => !s.is_active).length;
  const dueTodayCount = scans.filter((s) => s.is_active && isDueToday(s.next_run_at)).length;
  const allTools = Array.from(new Set(scans.flatMap((s) => s.tools))).sort();

  const filtered = scans.filter((s) => {
    if (statusFilter === 'active' && !s.is_active) return false;
    if (statusFilter === 'paused' && s.is_active) return false;
    if (freqFilter !== 'all' && getFrequency(s) !== freqFilter) return false;
    if (toolFilter !== 'all' && !s.tools.includes(toolFilter)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const targetStr = (s.target ?? s.target_group_id ?? '').toLowerCase();
      return targetStr.includes(q) || (s.label?.toLowerCase().includes(q) ?? false);
    }
    return true;
  });

  const hasActiveFilters =
    statusFilter !== 'all' || freqFilter !== 'all' || toolFilter !== 'all' || search.trim() !== '';

  const clearFilters = () => {
    setStatusFilter('all');
    setFreqFilter('all');
    setToolFilter('all');
    setSearch('');
  };

  return (
    <div className="flex flex-col gap-6 w-full pb-20">
      {/* 1. Header with Controls */}
      <ScheduledScansHeader
        total={scans.length}
        activeCount={activeCount}
        pausedCount={pausedCount}
        loading={loading}
        onRefresh={() => fetchScans()}
        headingLevel={target ? 2 : 1}
        newScheduleHref={newScheduleHref}
      />

      {/* 2. Stats / Telemetry Cards */}
      {!loading && scans.length > 0 && (
        <ScheduledScansMetrics
          total={scans.length}
          activeCount={activeCount}
          pausedCount={pausedCount}
          dueTodayCount={dueTodayCount}
        />
      )}

      {/* Error banner */}
      {error && <ErrorRetryBanner error={error} title="Failed to load scheduled scans" onRetry={() => fetchScans()} />}

      {/* 3. Filter Bar */}
      {!loading && scans.length > 0 && (
        <ScheduledScansFilterBar
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          freqFilter={freqFilter}
          onFreqFilterChange={setFreqFilter}
          toolFilter={toolFilter}
          onToolFilterChange={setToolFilter}
          allTools={allTools}
          total={scans.length}
          activeCount={activeCount}
          pausedCount={pausedCount}
          filteredCount={filtered.length}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={clearFilters}
        />
      )}

      {/* Loading Skeletons */}
      {loading && (
        <SkeletonContainer label="Loading scheduled scans" className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
                  <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">STATUS</th>
                  <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">TARGET SCOPE</th>
                  <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">CADENCE / CRON</th>
                  <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">ACTIVE ENGINES</th>
                  <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">NEXT RUN</th>
                  <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap hidden lg:table-cell">RUN HISTORY</th>
                  <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap hidden md:table-cell">ALERTS</th>
                  <th className="px-6 py-3.5 text-right text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {[0, 1, 2, 3].map((i) => (
                  <tr key={i} aria-hidden="true">
                    <td className="px-6 py-4"><Skeleton width={68} height={22} radius={999} /></td>
                    <td className="px-6 py-4"><div className="space-y-1.5"><Skeleton width={150} height={14} /><Skeleton width={90} height={10} /></div></td>
                    <td className="px-6 py-4"><Skeleton width={104} height={14} /></td>
                    <td className="px-6 py-4"><div className="flex gap-1"><Skeleton width={52} height={20} radius={6} /><Skeleton width={52} height={20} radius={6} /></div></td>
                    <td className="px-6 py-4"><Skeleton width={88} height={14} /></td>
                    <td className="px-6 py-4 hidden lg:table-cell"><Skeleton width={64} height={14} /></td>
                    <td className="px-6 py-4 hidden md:table-cell"><Skeleton width={48} height={20} radius={999} /></td>
                    <td className="px-6 py-4"><div className="flex justify-end gap-1.5"><Skeleton width={28} height={28} radius={8} /><Skeleton width={28} height={28} radius={8} /></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SkeletonContainer>
      )}

      {/* 4. Empty State (Zero schedules or zero filter matches) */}
      {!loading && !error && (scans.length === 0 || filtered.length === 0) && (
        <ScheduledScansEmptyState
          hasFilters={scans.length > 0 && filtered.length === 0}
          onClearFilters={clearFilters}
          newScheduleHref={newScheduleHref}
        />
      )}

      {/* 5. Table */}
      {!loading && filtered.length > 0 && (
        <ScheduledScansTable
          scans={filtered}
          toggling={toggling}
          deleting={deleting}
          triggering={triggering}
          onToggle={handleToggle}
          onDelete={(id) => setDeleteId(id)}
          onTrigger={handleTrigger}
        />
      )}

      {/* Delete Confirmation */}
      <ActionConfirmModal
        open={!!deleteId}
        intent="danger"
        title="Delete scan schedule"
        description="This recurring schedule will be terminated permanently."
        consequences={[
          { icon: 'lose', text: 'The scan schedule will be permanently deleted' },
          { icon: 'lose', text: 'Future scans will no longer run on this schedule' },
          { icon: 'gain', text: 'Previously completed scan runs and findings remain preserved' },
          { icon: 'neutral', text: 'This action cannot be undone' },
        ]}
        confirmLabel="Delete Schedule"
        cancelLabel="Cancel"
        onConfirm={async () => {
          if (!deleteId) return;
          await handleDelete(deleteId);
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
        onOpenChange={(open) => !open && setDeleteId(null)}
      />
    </div>
  );
}
