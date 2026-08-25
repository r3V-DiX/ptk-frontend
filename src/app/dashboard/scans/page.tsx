'use client';
// src/app/dashboard/scans/page.tsx
// Authoritative Pentoolkit V2 Scans Master Page Coordinator

import React from 'react';
import ActiveScansSection from '@/features/scans/components/ActiveScansSection';
import { type SingleScan } from '@/features/scans/components/scans-shared';
import { enterIn as libEnterIn } from '@/lib/animations';

import { useScansData } from './use-scans-data';
import { ScansHeader } from './scans-header';
import { ScansMetrics } from './scans-metrics';
import { ScansQuotaBanner } from './scans-quota-banner';
import { ScansFilterToolbar } from './scans-filter-toolbar';
import { ScansTableContainer } from './scans-table-container';

export default function ScansPage() {
  const {
    singles,
    bulks,
    singlesTotal,
    bulksTotal,
    loadingMore,
    loading,
    loadError,
    search,
    setSearch,
    filter,
    setFilter,
    refreshing,
    scanStats,
    isDailyExceeded,
    isScanExceeded,
    dailyQuota,
    monthlyQuota,
    planName,
    hasMore,
    unified,
    activeSingles,
    activeBulks,
    totalActive,
    completedCount,
    runningCount,
    counts,
    filtered,
    fetchInitial,
    handleLoadMore,
    handleManualRefresh,
    handleDelete,
    pollLatest,
    setSingles,
  } = useScansData();

  const hasFilters = filter !== 'all' || search.trim().length > 0;
  const totalOperations = singlesTotal + bulksTotal;
  const remainingCount = totalOperations - singles.length - bulks.length;

  return (
    <div className="flex flex-col gap-6 pb-20">
      {/* 1. Header with Controls */}
      <ScansHeader
        totalOperations={totalOperations}
        refreshing={refreshing}
        onRefresh={handleManualRefresh}
      />

      {/* 2. 5 Distinct Bold Telemetry Cards */}
      <ScansMetrics
        total={scanStats?.total ?? totalOperations}
        completed={scanStats?.completed ?? completedCount}
        running={scanStats?.running ?? runningCount}
        queued={scanStats?.queued ?? 0}
        failed={scanStats?.failed ?? 0}
      />

      {/* 3. Quota Warning Banner */}
      {isScanExceeded && !loading && (
        <ScansQuotaBanner
          isDailyExceeded={isDailyExceeded}
          dailyQuota={dailyQuota}
          monthlyQuota={monthlyQuota}
          planName={planName}
        />
      )}

      {/* Load error */}
      {loadError && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs sm:text-sm shadow-2xs flex items-center justify-between">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={fetchInitial}
            className="text-rose-400 hover:text-rose-200 font-bold underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Active running scans */}
      {totalActive > 0 && (
        <div style={libEnterIn('fade-in', 300, 50)}>
          <ActiveScansSection
            activeSingles={activeSingles}
            activeBulks={activeBulks}
            totalActive={totalActive}
            onSingleComplete={() => setTimeout(() => pollLatest(), 1500)}
            onSingleDeleted={(id: string) => setSingles((p) => p.filter((x: SingleScan) => x.id !== id))}
          />
        </div>
      )}

      {/* 4. Filter Toolbar */}
      <ScansFilterToolbar
        search={search}
        filter={filter}
        counts={counts}
        total={unified.length}
        onSearch={setSearch}
        onFilter={setFilter}
      />

      {/* 5. Table Container & Launchpads */}
      <ScansTableContainer
        loading={loading}
        loadError={loadError}
        filtered={filtered}
        hasFilters={hasFilters}
        hasMore={hasMore}
        loadingMore={loadingMore}
        totalOperations={totalOperations}
        remainingCount={remainingCount}
        onClearFilters={() => {
          setSearch('');
          setFilter('all');
        }}
        onLoadMore={handleLoadMore}
        onDelete={handleDelete}
      />
    </div>
  );
}
