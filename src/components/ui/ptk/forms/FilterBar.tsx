'use client';
// src/components/ui/ptk/forms/FilterBar.tsx
// Horizontal filter row: select dropdowns + active filter chips.

import React from 'react';
import { X } from 'lucide-react';

interface SelectFilter {
  id: string;
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}

interface ActiveChip {
  id: string;
  label: string;
  onRemove: () => void;
}

interface FilterBarProps {
  filters?: SelectFilter[];
  chips?: ActiveChip[];
  children?: React.ReactNode;
  className?: string;
}

export function FilterBar({ filters = [], chips = [], children, className = '' }: FilterBarProps) {
  return (
    <div className={['ptk-filter-bar', className].filter(Boolean).join(' ')}>
      {filters.map(f => (
        <select
          key={f.id}
          value={f.value}
          onChange={e => f.onChange(e.target.value)}
          aria-label={f.label}
          className="ptk-filter-bar__select"
        >
          {f.options.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      ))}
      {chips.map(chip => (
        <span key={chip.id} className="ptk-filter-bar__chip">
          {chip.label}
          <button
            type="button"
            onClick={chip.onRemove}
            aria-label={`Remove ${chip.label} filter`}
            className="ptk-filter-bar__chip-remove"
          >
            <X size={10} />
          </button>
        </span>
      ))}
      {children}
    </div>
  );
}
