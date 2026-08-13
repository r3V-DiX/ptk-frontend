// src/features/assets/table/TableToolbar.tsx
// Toolbar above table with bulk actions, density selector, etc.

'use client';

import { Columns, Download, LayoutDashboard, Minimize, Maximize } from 'lucide-react';
import type { TableDensity } from '../types';

interface TableToolbarProps {
  selectedCount: number;
  onClearSelection: () => void;
  density: TableDensity;
  onDensityChange: (density: TableDensity) => void;
  total: number;
  page: number;
  pageSize: number;
}

export function TableToolbar({
  selectedCount,
  onClearSelection,
  density,
  onDensityChange,
  total,
  page,
  pageSize,
}: TableToolbarProps) {
  const handleDensityChange = (newDensity: TableDensity) => {
    onDensityChange(newDensity);
  };

  return (
    <div
      className="asset-table-toolbar"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '10px 14px',
        borderBottom: '1px solid var(--border-default)',
        backgroundColor: 'var(--bg-elevated)',
        flexShrink: 0,
        flexWrap: 'wrap',
      }}
    >
      {/* Left: Bulk actions */}
      {selectedCount > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{
            fontSize: 12, fontWeight: 600, color: 'var(--accent-primary)',
            fontFamily: 'var(--font-sans)',
          }}>
            {selectedCount} selected
          </span>
          <button
            onClick={onClearSelection}
            style={{
              padding: '4px 10px', fontSize: 11, fontWeight: 500,
              color: 'var(--text-muted)', backgroundColor: 'transparent',
              border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
              cursor: 'pointer', fontFamily: 'var(--font-sans)',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = 'var(--accent-primary)';
              e.currentTarget.style.color = 'var(--accent-primary)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = 'var(--border-default)';
              e.currentTarget.style.color = 'var(--text-muted)';
            }}
          >
            Clear
          </button>
        </div>
      )}

      {/* Center: Info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{
          fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)',
        }}>
          {total} asset{total !== 1 ? 's' : ''}
        </span>
        <span style={{ color: 'var(--border-default)' }}>·</span>
        <span style={{
          fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)',
        }}>
          Page {page} of {Math.ceil(total / pageSize) || 1}
        </span>
      </div>

      {/* Right: Density, Columns, Export */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {/* Density selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 2, border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-primary)' }}>
          <button
            onClick={() => handleDensityChange('comfortable')}
            aria-pressed={density === 'comfortable'}
            aria-label="Comfortable density"
            style={{
              padding: '4px 8px', border: 'none', background: 'transparent',
              cursor: 'pointer', color: density === 'comfortable' ? 'var(--accent-primary)' : 'var(--text-muted)',
              borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', gap: 2,
              fontSize: 11, fontFamily: 'var(--font-sans)',
            }}
          >
            <Maximize size={12} /> <span>Comfortable</span>
          </button>
          <button
            onClick={() => handleDensityChange('compact')}
            aria-pressed={density === 'compact'}
            aria-label="Compact density"
            style={{
              padding: '4px 8px', border: 'none', background: 'transparent',
              cursor: 'pointer', color: density === 'compact' ? 'var(--accent-primary)' : 'var(--text-muted)',
              borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', gap: 2,
              fontSize: 11, fontFamily: 'var(--font-sans)',
            }}
          >
            <LayoutDashboard size={12} /> <span>Compact</span>
          </button>
          <button
            onClick={() => handleDensityChange('condensed')}
            aria-pressed={density === 'condensed'}
            aria-label="Condensed density"
            style={{
              padding: '4px 8px', border: 'none', background: 'transparent',
              cursor: 'pointer', color: density === 'condensed' ? 'var(--accent-primary)' : 'var(--text-muted)',
              borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', gap: 2,
              fontSize: 11, fontFamily: 'var(--font-sans)',
            }}
          >
            <Minimize size={12} /> <span>Condensed</span>
          </button>
        </div>

        {/* Columns button */}
        <button
          style={{
            padding: '6px 10px', fontSize: 12, fontWeight: 500,
            color: 'var(--text-secondary)', backgroundColor: 'var(--bg-primary)',
            border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
            cursor: 'pointer', fontFamily: 'var(--font-sans)',
            display: 'flex', alignItems: 'center', gap: 5,
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = 'var(--accent-primary)';
            e.currentTarget.style.color = 'var(--accent-primary)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = 'var(--border-default)';
            e.currentTarget.style.color = 'var(--text-secondary)';
          }}
        >
          <Columns size={13} /> Columns
        </button>

        {/* Export button */}
        <button
          style={{
            padding: '6px 10px', fontSize: 12, fontWeight: 500,
            color: 'var(--text-secondary)', backgroundColor: 'var(--bg-primary)',
            border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
            cursor: 'pointer', fontFamily: 'var(--font-sans)',
            display: 'flex', alignItems: 'center', gap: 5,
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = 'var(--accent-primary)';
            e.currentTarget.style.color = 'var(--accent-primary)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = 'var(--border-default)';
            e.currentTarget.style.color = 'var(--text-secondary)';
          }}
        >
          <Download size={13} /> Export
        </button>
      </div>
    </div>
  );
}