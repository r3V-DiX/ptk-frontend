'use client';
// src/app/dashboard/bulk-scans/bulk-scans-page.tsx
// Authoritative Pentoolkit V2 Bulk Scans Page Coordinator

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useEntitlement } from '@/features/entitlements/hooks/use-organization-policy';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import type { BulkScanRow } from './bulk-scan-row';
import { BulkScansHeader } from './bulk-scans-header';
import { BulkScansMetrics } from './bulk-scans-metrics';
import { BulkScansFilterBar } from './bulk-scans-filter-bar';
import { BulkScansTable } from './bulk-scans-table';
import { BulkScansLockedPreview } from './bulk-scans-locked-preview';
import { extractApiError } from '@/lib/utils/api-error';
import { logger } from '@/lib/utils/logger';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';

export function BulkScansPage() {
  const { isEntitled, isLoading } = useEntitlement('bulk_scans');

  if (isLoading) {
    return (
      <SkeletonContainer label="Loading bulk scans" className="flex flex-col gap-8 w-full pb-20">
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton width={190} height={22} />
            <Skeleton width={260} height={12} />
          </div>
          <Skeleton width={132} height={36} radius={10} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-2.5">
              <Skeleton width={96} height={11} />
              <Skeleton width={56} height={26} />
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-3">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} width="100%" height={44} radius={8} />)}
        </div>
      </SkeletonContainer>
    );
  }

  if (!isEntitled) {
    return <BulkScansLockedPreview />;
  }

  return <BulkScansContent />;
}

function BulkScansContent() {
  const router = useRouter();

  const [bulkScans, setBulkScans] = useState<BulkScanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const fetchBulkScans = useCallback(async () => {
    try {
      const res = await bulkScansAPI.list({ limit: 50, offset: 0 });
      setBulkScans(res.items || []);
      setFetchError('');
      setTotal(res.total || 0);
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to load bulk scans telemetry.');
      logger.error('[BulkScans] Failed to fetch bulk scans list', { error: parsed });
      setFetchError(parsed);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBulkScans();
  }, [fetchBulkScans]);

  useEffect(() => {
    const hasActive = bulkScans.some((b) => b.status === 'running' || b.status === 'queued');
    if (!hasActive) return;
    const t = setInterval(fetchBulkScans, 5000);
    return () => clearInterval(t);
  }, [bulkScans, fetchBulkScans]);

  const runningCount = bulkScans.filter((b) => b.status === 'running').length;
  const queuedCount = bulkScans.filter((b) => b.status === 'queued').length;
  const activeCount = runningCount + queuedCount;
  const completedCount = bulkScans.filter((b) => b.status === 'completed').length;
  const failedCount = bulkScans.filter((b) => b.status === 'failed').length;
  const cancelledCount = bulkScans.filter((b) => (b.status || '').toLowerCase() === 'cancelled').length;

  const filtered = bulkScans.filter((b) => {
    if (statusFilter !== 'all') {
      const s = (b.status || '').toLowerCase();
      if (statusFilter === 'running') {
        if (s !== 'running' && s !== 'queued' && s !== 'initializing') return false;
      } else if (s !== statusFilter.toLowerCase()) {
        return false;
      }
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchTarget = b.parent_target?.toLowerCase().includes(q);
      const matchId = b.id?.toLowerCase().includes(q);
      if (!matchTarget && !matchId) return false;
    }
    return true;
  });

  return (
    <div className="flex flex-col gap-6 pb-20">
      {/* 1. Header with Title & Action Controls */}
      <BulkScansHeader
        total={total || bulkScans.length}
        activeCount={activeCount}
        loading={loading}
        onRefresh={fetchBulkScans}
      />

      {/* 2. Telemetry Cards (6-Card Fleet Overview) */}
      <BulkScansMetrics
        total={total || bulkScans.length}
        completed={completedCount}
        running={runningCount}
        queued={queuedCount}
        failed={failedCount}
        cancelled={cancelledCount}
      />

      {/* 3. Search & Filter Bar */}
      <BulkScansFilterBar
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        activeCount={activeCount}
        completedCount={completedCount}
        failedCount={failedCount}
      />

      {/* 4. Batches Table with Zero States */}
      <BulkScansTable
        loading={loading}
        fetchError={fetchError}
        bulkScans={bulkScans}
        filtered={filtered}
        onRetry={fetchBulkScans}
        onRowClick={(id) => router.push(`/dashboard/scans/bulk/${encodeURIComponent(id)}`)}
      />
    </div>
  );
}
