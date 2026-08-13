// src/features/assets/table/NoResultsRow.tsx
// No results row for empty table state

'use client';

import { Search, FilterX } from 'lucide-react';

interface NoResultsRowProps {
  columns: number;
  hasFilters?: boolean;
  onClearFilters?: () => void;
}

export function NoResultsRow({ columns, hasFilters = false, onClearFilters }: NoResultsRowProps) {
  return (
    <div
      role="row"
      style={{
        display: 'grid',
        gridTemplateColumns: '48px 1fr 100px 100px 140px 130px 80px',
        alignItems: 'center',
        gap: 8,
        padding: '40px 14px',
        textAlign: 'center',
      }}
    >
      <div style={{ gridColumn: `1 / ${columns + 1}`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: 'var(--text-muted)' }}>
          {hasFilters ? <FilterX size={24} strokeWidth={2} /> : <Search size={24} strokeWidth={2} />}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{
            fontSize: 14, fontWeight: 500, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)'
          }}>
            {hasFilters ? 'No assets match your filters' : 'No assets found'}
          </span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
            {hasFilters
              ? 'Try adjusting your search or filter criteria'
              : 'Add your first asset to get started'}
          </span>
        </div>
        {hasFilters && onClearFilters && (
          <button
            onClick={onClearFilters}
            style={{
              marginTop: 8, padding: '8px 16px', fontSize: 12, fontWeight: 500,
              color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)',
              border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer',
              fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <FilterX size={14} strokeWidth={2} /> Clear filters
          </button>
        )}
      </div>
    </div>
  );
}