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

export function BulkScansPage() {
  const { isEntitled, isLoading } = useEntitlement('bulk_scans');

  if (isLoading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center gap-3">
        <div className="size-8 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin" />
        <span className="text-xs font-medium text-[var(--text-muted)]">Loading fleet status...</span>
      </div>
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
    } catch {
      setFetchError('Failed to load bulk scans telemetry.');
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

  const activeCount = bulkScans.filter((b) => b.status === 'running' || b.status === 'queued').length;
  const completedCount = bulkScans.filter((b) => b.status === 'completed').length;
  const failedCount = bulkScans.filter((b) => b.status === 'failed').length;
  const totalFindings = bulkScans.reduce((s, b) => s + (b.total_findings ?? 0), 0);

  const filtered = bulkScans.filter((b) => {
    if (statusFilter !== 'all' && b.status?.toLowerCase() !== statusFilter.toLowerCase()) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchTarget = b.parent_target?.toLowerCase().includes(q);
      const matchId = b.id?.toLowerCase().includes(q);
      if (!matchTarget && !matchId) return false;
    }
    return true;
  });

  return (
    <div className="p-4 sm:p-6 space-y-6 animate-fadeUp pb-20">
      {/* 1. Header with Title & Action Controls */}
      <BulkScansHeader
        total={total}
        activeCount={activeCount}
        loading={loading}
        onRefresh={fetchBulkScans}
      />

      {/* 2. Telemetry Cards (4 Distinct Bold Cards) */}
      <BulkScansMetrics
        total={total}
        activeCount={activeCount}
        completedCount={completedCount}
        totalFindings={totalFindings}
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
