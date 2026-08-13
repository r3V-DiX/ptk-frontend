// src/features/assets/components/AssetsToolbar.tsx
// Toolbar with primary actions for the assets page

'use client';

import { Plus, Download, Upload, Filter, RefreshCw } from 'lucide-react';

interface AssetsToolbarProps {
  onAddAsset: () => void;
  onBulkImport: () => void;
  onExport: () => void;
  onRefresh: () => void;
  onToggleFilters: () => void;
  filtersActive: boolean;
  selectedCount: number;
  onClearSelection: () => void;
}

export function AssetsToolbar({
  onAddAsset,
  onBulkImport,
  onExport,
  onRefresh,
  onToggleFilters,
  filtersActive,
  selectedCount,
  onClearSelection,
}: AssetsToolbarProps) {
  return (
    <div
      className="assets-toolbar"
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: 12, padding: '12px 24px',
        backgroundColor: 'var(--bg-primary)',
        borderBottom: '1px solid var(--border-default)',
        flexWrap: 'wrap',
      }}
    >
      {/* Left: Bulk actions when selection exists */}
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
              padding: '6px 12px', fontSize: 11, fontWeight: 500,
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
            Clear selection
          </button>
        </div>
      )}

      {/* Center: Empty spacer or secondary actions */}

      {/* Right: Primary actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          onClick={onRefresh}
          style={{
            padding: '8px 12px', fontSize: 12, fontWeight: 500,
            color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
            cursor: 'pointer', fontFamily: 'var(--font-sans)',
            display: 'flex', alignItems: 'center', gap: 6,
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
          <RefreshCw size={14} strokeWidth={2} /> Refresh
        </button>
        <button
          onClick={onExport}
          style={{
            padding: '8px 12px', fontSize: 12, fontWeight: 500,
            color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
            cursor: 'pointer', fontFamily: 'var(--font-sans)',
            display: 'flex', alignItems: 'center', gap: 6,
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
          <Download size={14} strokeWidth={2} /> Export
        </button>
        <button
          onClick={onBulkImport}
          style={{
            padding: '8px 12px', fontSize: 12, fontWeight: 500,
            color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
            cursor: 'pointer', fontFamily: 'var(--font-sans)',
            display: 'flex', alignItems: 'center', gap: 6,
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
          <Upload size={14} strokeWidth={2} /> Bulk Import
        </button>
        <button
          onClick={onToggleFilters}
          style={{
            padding: '8px 12px', fontSize: 12, fontWeight: 500,
            color: filtersActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
            backgroundColor: filtersActive ? 'var(--accent-primary-muted)' : 'var(--bg-elevated)',
            border: filtersActive ? '1px solid var(--accent-primary)' : '1px solid var(--border-default)',
            borderRadius: 'var(--radius-sm)', cursor: 'pointer',
            fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', gap: 6,
          }}
          onMouseEnter={e => {
            if (!filtersActive) {
              e.currentTarget.style.borderColor = 'var(--accent-primary)';
              e.currentTarget.style.color = 'var(--accent-primary)';
            }
          }}
          onMouseLeave={e => {
            if (!filtersActive) {
              e.currentTarget.style.borderColor = 'var(--border-default)';
              e.currentTarget.style.color = 'var(--text-secondary)';
            }
          }}
        >
          <Filter size={14} strokeWidth={2} /> Filters
        </button>
        <button
          onClick={onAddAsset}
          style={{
            padding: '8px 14px', fontSize: 12, fontWeight: 500,
            color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)',
            border: 'none', borderRadius: 'var(--radius-sm)',
            cursor: 'pointer', fontFamily: 'var(--font-sans)',
            display: 'flex', alignItems: 'center', gap: 6,
          }}
          onMouseEnter={e => {
            e.currentTarget.style.backgroundColor = 'var(--accent-primary-hover)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.backgroundColor = 'var(--accent-primary)';
          }}
        >
          <Plus size={14} strokeWidth={2} /> Add Asset
        </button>
      </div>
    </div>
  );
}