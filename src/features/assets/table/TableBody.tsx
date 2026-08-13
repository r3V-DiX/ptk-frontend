// src/features/assets/table/TableBody.tsx
// Table body with row components, group expansion, and virtualization support

'use client';

import { useMemo } from 'react';
import type { Asset, ColumnDef } from '../types';
import { AssetRow } from './AssetRow';
import { GroupRow } from './GroupRow';
import { NoResultsRow } from './NoResultsRow';

interface TableBodyProps {
  assets: Asset[];
  groups: Asset[];
  childrenByGroup: Record<string, Asset[]>;
  expandedGroups: Set<string>;
  selectedIds: Set<string>;
  columns: ColumnDef<Asset>[];
  onToggleSelect: (id: string) => void;
  onToggleGroup: (id: string) => void;
  onRowClick: (asset: Asset) => void;
  densityStyles: { rowHeight: number; headerHeight: number; fontSize: number };
}

export function TableBody({
  assets,
  groups,
  childrenByGroup,
  expandedGroups,
  selectedIds,
  columns,
  onToggleSelect,
  onToggleGroup,
  onRowClick,
  densityStyles,
}: TableBodyProps) {
  // Build render order: groups with expanded children, then standalone assets
  const renderRows = useMemo(() => {
    const rows: { type: 'group' | 'asset'; asset: Asset; isLast: boolean; depth: number }[] = [];

    // First, groups with their children
    groups.forEach(group => {
      rows.push({ type: 'group', asset: group, isLast: false, depth: 0 });
      if (expandedGroups.has(group.id)) {
        const children = childrenByGroup[group.id] ?? [];
        children.forEach((child, i) => {
          rows.push({ type: 'asset', asset: child, isLast: i === children.length - 1, depth: 1 });
        });
      }
    });

    // Then standalone assets
    const standalone = assets.filter(a => !a.isGroup && !a.parentId);
    standalone.forEach((asset, i) => {
      rows.push({ type: 'asset', asset, isLast: i === standalone.length - 1, depth: 0 });
    });

    return rows;
  }, [assets, groups, childrenByGroup, expandedGroups]);

  if (renderRows.length === 0) {
    return <NoResultsRow columns={columns.length} />;
  }

  return (
    <div className="asset-table-body" style={{ minHeight: 0 }}>
      {renderRows.map(({ type, asset, depth }) => (
        <div key={`${asset.id}-${type}`} style={{ position: 'relative' }}>
          {type === 'group' ? (
            <GroupRow
              group={asset}
              childCount={childrenByGroup[asset.id]?.length ?? asset.childCount ?? 0}
              expanded={expandedGroups.has(asset.id)}
              selected={selectedIds.has(asset.id)}
              depth={depth}
              onToggle={onToggleGroup}
              onSelect={onToggleSelect}
              onClick={onRowClick}
              densityStyles={densityStyles}
            />
          ) : (
            <AssetRow
              asset={asset}
              selected={selectedIds.has(asset.id)}
              depth={depth}
              onSelect={onToggleSelect}
              onClick={onRowClick}
              densityStyles={densityStyles}
            />
          )}
        </div>
      ))}
    </div>
  );
}