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
import { useScansSelection } from './use-scans-selection';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { useScheduleNudge } from '@/features/scheduled-scans/hooks/use-schedule-nudge';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';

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

  const { activeOrgId } = useOrgs();

  // One-time Add Schedule highlight; `completedCount` only triggers a re-check when a scan finishes.
  const schedulePulse = useScheduleNudge(
    { kind: 'global' },
    { refreshKey: completedCount, workspaceId: activeOrgId ?? undefined },
  );

  const selection = useScansSelection({
    filtered,
    unified,
    fetchInitial,
  });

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
        schedulePulse={schedulePulse}
      />

      {/* 2. Executive Telemetry & Analytics Hub */}
      <ScansMetrics
        total={scanStats?.total ?? totalOperations}
        completed={scanStats?.completed ?? completedCount}
        running={scanStats?.running ?? runningCount}
        queued={scanStats?.queued ?? 0}
        failed={scanStats?.failed ?? 0}
        cancelled={scanStats?.cancelled ?? 0}
        history={unified}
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
        <ErrorRetryBanner
          error={loadError}
          title="Failed to load scans"
          onRetry={fetchInitial}
        />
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
        isSelectionMode={selection.isSelectionMode}
        onToggleSelectionMode={selection.toggleSelectionMode}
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
        isSelectionMode={selection.isSelectionMode}
        selectedKeys={selection.selectedKeys}
        selectedCount={selection.selectedCount}
        allSelected={selection.allSelected}
        someSelected={selection.someSelected}
        onToggleSelect={selection.toggleSelect}
        onToggleSelectAll={selection.toggleSelectAll}
        onCancelSelection={selection.cancelSelection}
        onDeleteSelected={selection.promptDeleteSelected}
      />

      {/* Bulk Delete Confirmation Dialog */}
      <ActionConfirmModal
        open={selection.showConfirmModal}
        intent="danger"
        animation="trash"
        title={`Delete ${selection.selectedCount} selected scan${selection.selectedCount === 1 ? '' : 's'}`}
        description={
          <span>
            Are you sure you want to delete <strong>{selection.selectedCount}</strong> selected scan record{selection.selectedCount === 1 ? '' : 's'}? All findings, telemetry, and associated reports for {selection.selectedCount === 1 ? 'this scan' : 'these scans'} will also be permanently deleted.
          </span>
        }
        consequences={[
          {
            icon: 'lose',
            text: `${selection.selectedCount} scan record${selection.selectedCount === 1 ? '' : 's'} and all associated findings will be removed`,
          },
          {
            icon: 'lose',
            text: 'Historical reports and vulnerability telemetry referencing these scans will no longer display their data',
          },
          {
            icon: 'neutral',
            text: 'This action cannot be undone',
          },
        ]}
        footnote="This action is logged for audit and security compliance."
        confirmLabel={selection.isDeleting ? 'Deleting…' : `Delete ${selection.selectedCount} scan${selection.selectedCount === 1 ? '' : 's'}`}
        cancelLabel="Cancel"
        error={selection.deleteError}
        loading={selection.isDeleting}
        onConfirm={selection.confirmDeleteSelected}
        onCancel={() => {
          if (!selection.isDeleting) selection.setShowConfirmModal(false);
        }}
        onOpenChange={(open) => {
          if (!open && !selection.isDeleting) selection.setShowConfirmModal(false);
        }}
      />
    </div>
  );
}
