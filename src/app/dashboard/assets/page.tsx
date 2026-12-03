// src/app/dashboard/assets/page.tsx
// Main Assets page using the new foundation components

'use client';

import { useCallback, useMemo } from 'react';
import { useAssets } from '@/features/assets/hooks/useAssets';
import { useAssetDrawer } from '@/features/assets/hooks/useAssetDrawer';
import { AssetTable } from '@/features/assets/table/AssetTable';
import { Drawer } from '@/features/assets/drawer/Drawer';
import { OverviewPanel } from '@/features/assets/drawer/panels/OverviewPanel';
import { FindingsPanel } from '@/features/assets/drawer/panels/FindingsPanel';
import { ScansPanel } from '@/features/assets/drawer/panels/ScansPanel';
import { AttackSurfacePanel } from '@/features/assets/drawer/panels/AttackSurfacePanel';
import { IntelligencePanel } from '@/features/assets/drawer/panels/IntelligencePanel';
import { ActivityPanel } from '@/features/assets/drawer/panels/ActivityPanel';
import { RelationshipsPanel } from '@/features/assets/drawer/panels/RelationshipsPanel';
import { PageHeader } from '@/features/assets/components/PageHeader';
import { SummaryCards } from '@/features/assets/components/SummaryCards';
import { PortfolioGradeCard } from '@/features/assets/components/PortfolioGradeCard';
import { AssetsToolbar } from '@/features/assets/components/AssetsToolbar';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import type { Asset } from '@/features/assets/types';
import { scoreToGrade } from '@/features/assets/shared/utils';

export default function AssetsPage() {
  // Asset data and table state
  const {
    assets,
    displayedAssets,
    groups,
    childrenByGroup,
    expandedGroups,
    isLoading,
    error,
    total,
    totalPages,
    page,
    pageSize,
    sortKey,
    sortDir,
    selectedIds,
    setPage,
    setPageSize,
    setSort,
    toggleSelect,
    toggleSelectAll,
    toggleGroup,
    clearSelection,
  } = useAssets();

  // Drawer state
  const { state, open, close, setPanel } = useAssetDrawer();
  const { isOpen, activePanel, assetId } = state;

  // Calculate summary metrics
  const allAssets = useMemo(() => {
    const flat: Asset[] = [];
    groups.forEach(g => {
      flat.push(g);
      (childrenByGroup[g.id] ?? []).forEach(c => flat.push(c));
    });
    assets.filter(a => !a.isGroup && !a.parentId).forEach(a => flat.push(a));
    return flat;
  }, [assets, groups, childrenByGroup]);

  const totalAssets = allAssets.length;
  const criticalAssets = allAssets.filter(a => a.riskLabel === 'Critical').length;
  const highAssets = allAssets.filter(a => a.riskLabel === 'High').length;
  const averageRiskScore = allAssets.length > 0
    ? allAssets.reduce((sum, a) => sum + a.riskScore, 0) / allAssets.length
    : 0;
  const lastScanTime = allAssets.length > 0
    ? allAssets.reduce((latest, a) => {
        if (!a.lastScannedAt) return latest;
        return a.lastScannedAt > latest ? a.lastScannedAt : latest;
      }, '')
    : null;

  // Calculate portfolio grade
  const gradeResult = scoreToGrade(averageRiskScore);

  // Handle row click to open drawer
  const handleRowClick = useCallback((asset: Asset) => {
    open(asset.id);
  }, [open]);

  // Panel content renderer
  const renderPanel = (panelId: string, assetId: string) => {
    switch (panelId) {
      case 'overview':
        return <OverviewPanel assetId={assetId} />;
      case 'findings':
        return <FindingsPanel assetId={assetId} />;
      case 'scans':
        return <ScansPanel assetId={assetId} />;
      case 'attack-surface':
        return <AttackSurfacePanel assetId={assetId} />;
      case 'intelligence':
        return <IntelligencePanel assetId={assetId} />;
      case 'activity':
        return <ActivityPanel assetId={assetId} />;
      case 'relationships':
        return <RelationshipsPanel assetId={assetId} />;
      default:
        return <OverviewPanel assetId={assetId} />;
    }
  };

  return (
    <div className="assets-page" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }}>
      {/* Page Header */}
      <PageHeader
        onAddAsset={() => {}}
        onBulkImport={() => {}}
        onExport={() => {}}
        totalAssets={totalAssets}
      />

      {/* Summary Cards & Portfolio Grade */}
      {isLoading && assets.length === 0 ? (
        <SkeletonContainer label="Loading asset summary" className="px-6 py-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-2.5">
                <Skeleton width={96} height={11} />
                <Skeleton width={56} height={28} />
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-4">
            <div className="space-y-2">
              <Skeleton width={130} height={14} />
              <Skeleton width={200} height={11} />
            </div>
            <Skeleton width={56} height={56} radius={999} />
          </div>
        </SkeletonContainer>
      ) : (
        <>
          <SummaryCards
            totalAssets={totalAssets}
            criticalAssets={criticalAssets}
            highAssets={highAssets}
            averageRiskScore={averageRiskScore}
            lastScanTime={lastScanTime}
          />

          <PortfolioGradeCard
            grade={gradeResult.grade}
            score={Math.round(averageRiskScore)}
            totalAssets={totalAssets}
            atRiskAssets={criticalAssets + highAssets}
            trend="stable"
          />
        </>
      )}

      {/* Toolbar */}
      <AssetsToolbar
        onAddAsset={() => {}}
        onBulkImport={() => {}}
        onExport={() => {}}
        onRefresh={() => {}}
        onToggleFilters={() => {}}
        filtersActive={false}
        selectedCount={selectedIds.size}
        onClearSelection={clearSelection}
      />

      {/* Main Table Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <AssetTable
          assets={assets}
          displayedAssets={displayedAssets}
          groups={groups}
          childrenByGroup={childrenByGroup}
          expandedGroups={expandedGroups}
          selectedIds={selectedIds}
          isLoading={isLoading}
          error={error}
          total={total}
          totalPages={totalPages}
          page={page}
          pageSize={pageSize}
          sortKey={sortKey}
          sortDir={sortDir}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          onSort={setSort}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
          onToggleGroup={toggleGroup}
          onRowClick={handleRowClick}
          onClearSelection={clearSelection}
        />
      </div>

      {/* Drawer */}
      <Drawer
        isOpen={isOpen}
        onClose={close}
        panel={activePanel}
        assetId={assetId}
        onPanelChange={setPanel}
      >
        {assetId && renderPanel(activePanel, assetId)}
      </Drawer>
    </div>
  );
}