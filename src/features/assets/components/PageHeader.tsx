// src/features/assets/components/PageHeader.tsx
// Page header with title, actions, and breadcrumb

'use client';

import { Plus, Search, Filter, Download, Home, Upload, Server } from 'lucide-react';

interface PageHeaderProps {
  onAddAsset: () => void;
  onBulkImport: () => void;
  onExport: () => void;
  totalAssets: number;
}

export function PageHeader({
  onAddAsset,
  onBulkImport,
  onExport,
  totalAssets,
}: PageHeaderProps) {
  return (
    <header
      className="assets-page-header"
      style={{
        display: 'flex', flexDirection: 'column', gap: 16,
        padding: '20px 24px', backgroundColor: 'var(--bg-primary)',
        borderBottom: '1px solid var(--border-default)',
      }}
    >
      {/* Title row */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: 16, flexWrap: 'wrap',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--accent-primary-muted)',
            border: '1px solid var(--accent-primary)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Server size={20} strokeWidth={2} style={{ color: 'var(--accent-primary)' }} />
          </div>
          <div>
            <h1 style={{
              fontSize: 22, fontWeight: 600, color: 'var(--text-primary)',
              fontFamily: 'var(--font-sans)', margin: 0, lineHeight: 1.2,
            }}>
              Assets
            </h1>
            <p style={{
              fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)',
              margin: '2px 0 0',
            }}>
              {totalAssets} asset{totalAssets !== 1 ? 's' : ''} in your inventory
            </p>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            onClick={onExport}
            style={{
              padding: '8px 14px', fontSize: 12, fontWeight: 500,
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
              padding: '8px 14px', fontSize: 12, fontWeight: 500,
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

      {/* Breadcrumb / secondary actions */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: 16, flexWrap: 'wrap',
      }}>
        <nav style={{ display: 'flex', alignItems: 'center', gap: 8 }} aria-label="Breadcrumb">
          <button style={{
            padding: '4px 8px', fontSize: 12, color: 'var(--text-muted)',
            background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'var(--font-sans)',
          }}>
            <Home size={14} strokeWidth={2} />
          </button>
          <span style={{ color: 'var(--border-default)' }}>/</span>
          <span style={{
            fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)',
            fontFamily: 'var(--font-sans)',
          }}>
            Assets
          </span>
        </nav>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            style={{
              padding: '6px 10px', fontSize: 12,
              color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)',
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
              e.currentTarget.style.color = 'var(--text-muted)';
            }}
          >
            <Search size={14} strokeWidth={2} /> Search
          </button>
          <button
            style={{
              padding: '6px 10px', fontSize: 12,
              color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)',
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
              e.currentTarget.style.color = 'var(--text-muted)';
            }}
          >
            <Filter size={14} strokeWidth={2} /> Filters
          </button>
        </div>
      </div>
    </header>
  );
}