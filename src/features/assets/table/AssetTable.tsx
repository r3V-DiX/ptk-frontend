// src/features/assets/table/AssetTable.tsx
// Enterprise Data Table Foundation - main table component
// Reusable, accessible, responsive

'use client';

import { useMemo, useCallback, useState } from 'react';
import type { Asset, ColumnDef, TableDensity, SortKey, SortDir } from '../types';
import { TableHeader } from './TableHeader';
import { TableBody } from './TableBody';
import { TableToolbar } from './TableToolbar';
import { TablePagination } from './TablePagination';
import { EmptyState } from './EmptyState';
import { LoadingState } from './LoadingState';

interface AssetTableProps {
  assets: Asset[];
  displayedAssets: Asset[];
  groups: Asset[];
  childrenByGroup: Record<string, Asset[]>;
  expandedGroups: Set<string>;
  selectedIds: Set<string>;
  sortKey: SortKey;
  sortDir: SortDir;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  isLoading: boolean;
  error: string | null;

  // Callbacks
  onSort: (key: SortKey) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: (ids: string[]) => void;
  onClearSelection: () => void;
  onToggleGroup: (id: string) => void;
  onRowClick: (asset: Asset) => void;
}

const DEFAULT_COLUMNS: ColumnDef<Asset>[] = [
  { key: 'select', header: '', width: 48, sticky: true, sortable: false },
  { key: 'host', header: 'Asset', minWidth: 240, sortable: true },
  { key: 'type', header: 'Type', width: 100, sortable: true },
  { key: 'risk', header: 'Risk', width: 100, sortable: true },
  { key: 'findings', header: 'Findings', width: 140, sortable: true },
  { key: 'lastScanned', header: 'Last Scan', width: 130, sortable: true },
  { key: 'scans', header: 'Scans', width: 80, sortable: true, align: 'right' },
];

export function AssetTable({
  assets,
  displayedAssets,
  groups,
  childrenByGroup,
  expandedGroups,
  selectedIds,
  sortKey,
  sortDir,
  page,
  pageSize,
  total,
  totalPages,
  isLoading,
  error,
  onSort,
  onPageChange,
  onPageSizeChange,
  onToggleSelect,
  onToggleSelectAll,
  onClearSelection,
  onToggleGroup,
  onRowClick,
}: AssetTableProps) {
  const columns = useMemo(() => DEFAULT_COLUMNS, []);
  const [localDensity, setLocalDensity] = useState<TableDensity>('comfortable');

  const allSelectableIds = useMemo(() =>
    displayedAssets.map(a => a.id),
    [displayedAssets]
  );

  const allSelected = allSelectableIds.length > 0 &&
    allSelectableIds.every(id => selectedIds.has(id));

  const someSelected = selectedIds.size > 0 && !allSelected;

  const handleSelectAll = useCallback(() => {
    if (allSelected) {
      onClearSelection();
    } else {
      onToggleSelectAll(allSelectableIds);
    }
  }, [allSelectableIds, allSelected, onToggleSelectAll, onClearSelection]);

  const densityStyles = useMemo(() => {
    switch (localDensity) {
      case 'compact':
        return { rowHeight: 40, headerHeight: 36, fontSize: 12 };
      case 'condensed':
        return { rowHeight: 32, headerHeight: 30, fontSize: 11 };
      default: // comfortable
        return { rowHeight: 48, headerHeight: 42, fontSize: 13 };
    }
  }, [localDensity]);

  if (isLoading && assets.length === 0) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <div className="asset-table-error" style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '48px 24px', gap: 12,
        backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)',
        borderRadius: 'var(--radius-lg)', color: 'var(--sev-high-text)',
      }}>
        <span>{error}</span>
        <button onClick={() => window.location.reload()} style={{
          background: 'none', border: 'none', cursor: 'pointer',
          color: 'var(--accent-primary)', fontWeight: 500, fontSize: 13,
          fontFamily: 'var(--font-sans)',
        }}>
          Retry
        </button>
      </div>
    );
  }

  if (assets.length === 0 && !isLoading) {
    return (
      <EmptyState
        onAdd={() => {}} // Will be overridden by parent
        onImport={() => {}}
      />
    );
  }

  return (
    <div className="asset-table" style={{
      display: 'flex', flexDirection: 'column',
      height: '100%', minHeight: 0,
      backgroundColor: 'var(--bg-card)',
      border: '1px solid var(--border-default)',
      borderRadius: 'var(--radius-lg)',
      overflow: 'hidden',
    }}>
      {/* Toolbar */}
      <TableToolbar
        selectedCount={selectedIds.size}
        onClearSelection={onClearSelection}
        density={localDensity}
        onDensityChange={setLocalDensity}
        total={total}
        page={page}
        pageSize={pageSize}
      />

      {/* Table */}
      <div style={{
        flex: 1, overflow: 'auto', minHeight: 0,
        position: 'relative',
      }}>
        <TableHeader
          columns={columns}
          sortKey={sortKey}
          sortDir={sortDir}
          onSort={onSort}
          allSelected={allSelected}
          someSelected={someSelected}
          onSelectAll={handleSelectAll}
          densityStyles={densityStyles}
        />
        <TableBody
          assets={displayedAssets}
          groups={groups}
          childrenByGroup={childrenByGroup}
          expandedGroups={expandedGroups}
          selectedIds={selectedIds}
          columns={columns}
          onToggleSelect={onToggleSelect}
          onToggleGroup={onToggleGroup}
          onRowClick={onRowClick}
          densityStyles={densityStyles}
        />
      </div>

      {/* Pagination */}
      <TablePagination
        page={page}
        pageSize={pageSize}
        total={total}
        totalPages={totalPages}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </div>
  );
}