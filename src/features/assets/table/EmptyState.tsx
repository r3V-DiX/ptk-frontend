// src/features/assets/table/EmptyState.tsx
// Empty state for when no assets exist

'use client';

import { Server, Plus, Upload } from 'lucide-react';

interface EmptyStateProps {
  onAdd: () => void;
  onImport: () => void;
}

export function EmptyState({ onAdd, onImport }: EmptyStateProps) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', padding: '60px 24px', gap: 20,
      textAlign: 'center',
    }}>
      <div style={{
        width: 80, height: 80, borderRadius: 'var(--radius-full)',
        backgroundColor: 'var(--accent-primary-muted)',
        border: '1px solid var(--accent-primary)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Server size={32} strokeWidth={2} style={{ color: 'var(--accent-primary)' }} />
      </div>
      <div>
        <h2 style={{
          fontSize: 18, fontWeight: 600, color: 'var(--text-primary)',
          fontFamily: 'var(--font-sans)', margin: '0 0 8px',
        }}>
          No assets yet
        </h2>
        <p style={{
          fontSize: 14, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)',
          margin: 0, maxWidth: 320, lineHeight: 1.5,
        }}>
          Add your first asset to start scanning and tracking your attack surface.
        </p>
      </div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button
          onClick={onAdd}
          style={{
            padding: '10px 20px', fontSize: 13, fontWeight: 500,
            color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)',
            border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer',
            fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', gap: 8,
          }}
        >
          <Plus size={14} strokeWidth={2} /> Add Asset
        </button>
        <button
          onClick={onImport}
          style={{
            padding: '10px 20px', fontSize: 13, fontWeight: 500,
            color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
            cursor: 'pointer', fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', gap: 8,
          }}
        >
          <Upload size={14} strokeWidth={2} /> Bulk Import
        </button>
      </div>
    </div>
  );
}