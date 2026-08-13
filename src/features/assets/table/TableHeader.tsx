// src/features/assets/table/TableHeader.tsx
// Sticky table header with sortable columns

'use client';

import { useCallback } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import type { ColumnDef, SortKey, SortDir } from '../types';

interface TableHeaderProps {
  columns: ColumnDef[];
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (key: SortKey) => void;
  allSelected: boolean;
  someSelected: boolean;
  onSelectAll: () => void;
  densityStyles: { rowHeight: number; headerHeight: number; fontSize: number };
}

export function TableHeader({
  columns,
  sortKey,
  sortDir,
  onSort,
  allSelected,
  someSelected,
  onSelectAll,
  densityStyles,
}: TableHeaderProps) {
  const handleSort = useCallback((key: string) => {
    if (key === 'select' || key === '') return;
    onSort(key as SortKey);
  }, [onSort]);

  return (
    <div
      className="asset-table-header"
      style={{
        display: 'grid',
        gridTemplateColumns: columns.map(c => c.width ?? c.minWidth ?? '1fr').join(' '),
        alignItems: 'center',
        borderBottom: '1px solid var(--border-default)',
        backgroundColor: 'var(--bg-elevated)',
        position: 'sticky',
        top: 0,
        zIndex: 10,
      }}
    >
      {columns.map(col => (
        <div
          key={col.key}
          className={`asset-col-${col.key}`}
          style={{
            padding: '0 14px',
            height: densityStyles.headerHeight,
            display: 'flex',
            alignItems: col.align === 'right' ? 'flex-end' : 'center',
            justifyContent: col.align === 'right' ? 'flex-end' : 'flex-start',
            cursor: col.sortable ? 'pointer' : 'default',
            userSelect: 'none',
          }}
          onClick={() => col.sortable && handleSort(col.key)}
          role={col.sortable ? 'button' : undefined}
          tabIndex={col.sortable ? 0 : undefined}
          aria-sort={col.sortable && sortKey === col.key
            ? (sortDir === 'asc' ? 'ascending' : 'descending')
            : undefined}
          onKeyDown={e => {
            if (col.sortable && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              handleSort(col.key);
            }
          }}
        >
          {col.key === 'select' ? (
            <div
              onClick={e => { e.stopPropagation(); onSelectAll(); }}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectAll();
                }
              }}
              role="checkbox"
              aria-checked={allSelected || someSelected ? 'mixed' : 'false'}
              aria-label="Select all rows"
              tabIndex={0}
              style={{
                width: 16, height: 16, borderRadius: 4,
                border: `1.5px solid ${allSelected || someSelected ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
                backgroundColor: allSelected ? 'var(--accent-primary)' : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              {(allSelected || someSelected) && (
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M2 5l2.5 2.5L8 3" stroke="var(--text-inverse)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>
          ) : (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 4,
              fontSize: 10, fontWeight: 600,
              textTransform: 'uppercase', letterSpacing: '0.06em',
              color: col.sortable && sortKey === col.key ? 'var(--text-primary)' : 'var(--text-muted)',
              fontFamily: 'var(--font-sans)',
            }}>
              {col.header}
              {col.sortable && (
                <span style={{ color: sortKey === col.key ? 'var(--accent-primary)' : 'var(--text-muted)' }}>
                  {sortKey === col.key && (sortDir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />)}
                </span>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}