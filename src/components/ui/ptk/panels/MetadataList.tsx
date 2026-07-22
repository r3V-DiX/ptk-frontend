'use client';
// src/components/ui/ptk/panels/MetadataList.tsx
// Compact metadata key→value stack. Useful in Inspector sidebars.

import React from 'react';

interface MetaItem {
  key: string;
  value: React.ReactNode;
}

interface MetadataListProps {
  items: MetaItem[];
  className?: string;
}

export function MetadataList({ items, className = '' }: MetadataListProps) {
  return (
    <dl className={['ptk-metadata-list', className].filter(Boolean).join(' ')}>
      {items.map((item, idx) => (
        <div key={idx} className="ptk-metadata-list__item">
          <dt className="ptk-metadata-list__key">{item.key}</dt>
          <dd className="ptk-metadata-list__val" style={{ margin: 0 }}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
