'use client';
// src/components/ui/ptk/panels/PropertyGrid.tsx
// Two-column key/value property inspector.

import React from 'react';

interface PropertyRow {
  label: string;
  value: React.ReactNode;
}

interface PropertyGridProps {
  rows: PropertyRow[];
  className?: string;
}

export function PropertyGrid({ rows, className = '' }: PropertyGridProps) {
  return (
    <dl className={['ptk-property-grid', className].filter(Boolean).join(' ')}>
      {rows.map((row, idx) => (
        <div key={idx} className="ptk-property-grid__row">
          <dt className="ptk-property-grid__label">{row.label}</dt>
          <dd className="ptk-property-grid__value" style={{ margin: 0 }}>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
