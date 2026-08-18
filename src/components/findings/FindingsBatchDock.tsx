'use client';

import React from 'react';
import { Check, DownloadSimple, X } from '@phosphor-icons/react';
import type { Finding } from '@/lib/types/index';

export default function FindingsBatchDock({
  selectedCount,
  batchLoading,
  onBatchStatus,
  onExport,
  onClearSelection,
}: {
  selectedCount: number;
  batchLoading: boolean;
  onBatchStatus: (status: Finding['status']) => Promise<void>;
  onExport: () => void;
  onClearSelection: () => void;
}) {
  if (selectedCount === 0) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 24,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 50,
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border-strong)',
        borderRadius: 'var(--radius-pill)',
        padding: '8px 14px 8px 18px',
        boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        animation: 'ptk-fade-in 0.2s ease-out',
      }}
    >
      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>
        {selectedCount} finding{selectedCount !== 1 ? 's' : ''} selected
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button
          type="button"
          disabled={batchLoading}
          onClick={() => onBatchStatus('fixed')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: '5px 12px',
            borderRadius: 'var(--radius-pill)',
            background: 'var(--status-success-bg)',
            border: '1px solid var(--status-success-border)',
            color: 'var(--status-success)',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <Check size={12} weight="bold" />
          Mark Fixed
        </button>
        <button
          type="button"
          disabled={batchLoading}
          onClick={() => onBatchStatus('accepted_risk')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: '5px 12px',
            borderRadius: 'var(--radius-pill)',
            background: 'var(--sev-low-bg)',
            border: '1px solid var(--sev-low-border)',
            color: 'var(--sev-low-text)',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Accept Risk
        </button>
        <button
          type="button"
          disabled={batchLoading}
          onClick={() => onBatchStatus('false_positive')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: '5px 12px',
            borderRadius: 'var(--radius-pill)',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            color: 'var(--text-muted)',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          False Positive
        </button>
        <button
          type="button"
          onClick={onExport}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: '5px 12px',
            borderRadius: 'var(--radius-pill)',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            color: 'var(--text-secondary)',
            fontSize: 12,
            fontWeight: 500,
            cursor: 'pointer',
          }}
        >
          <DownloadSimple size={12} />
          Export
        </button>
        <button
          type="button"
          onClick={onClearSelection}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            background: 'none',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            padding: 4,
            marginLeft: 4,
          }}
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
