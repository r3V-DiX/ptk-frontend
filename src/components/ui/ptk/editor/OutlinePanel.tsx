'use client';
// src/components/ui/ptk/editor/OutlinePanel.tsx
// Document outline panel — list of section anchors with active highlight.

import React from 'react';
import { X } from 'lucide-react';

interface OutlineItem {
  id: string;
  label: string;
  index?: number;
}

interface OutlinePanelProps {
  items: OutlineItem[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
  title?: string;
  className?: string;
}

export function OutlinePanel({
  items,
  activeId,
  onSelect,
  onClose,
  title = 'Outline',
  className = '',
}: OutlinePanelProps) {
  return (
    <div className={['ptk-outline-panel', className].filter(Boolean).join(' ')}>
      <div className="ptk-outline-panel__header">
        <span className="ptk-outline-panel__heading">{title}</span>
        <button
          onClick={onClose}
          aria-label="Close outline"
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', padding: 2 }}
        >
          <X size={13} />
        </button>
      </div>
      <div className="ptk-outline-panel__list" role="navigation" aria-label="Document outline">
        {items.map((item, idx) => (
          <button
            key={item.id}
            onClick={() => onSelect(item.id)}
            aria-current={item.id === activeId ? 'location' : undefined}
            className={[
              'ptk-outline-panel__item',
              item.id === activeId ? 'ptk-outline-panel__item--active' : '',
            ].filter(Boolean).join(' ')}
          >
            <span style={{
              width: 16, flexShrink: 0, fontSize: 9, fontWeight: 700,
              color: item.id === activeId ? 'var(--accent-primary)' : 'var(--text-muted)',
              fontFamily: 'var(--font-mono)',
            }}>
              {item.index ?? idx + 1}
            </span>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
