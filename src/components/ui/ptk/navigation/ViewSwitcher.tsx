'use client';
// src/components/ui/ptk/navigation/ViewSwitcher.tsx
// Toggle between view modes (e.g. grid / list / table).

import React from 'react';

interface ViewOption {
  id: string;
  icon: React.ReactNode;
  label: string;
}

interface ViewSwitcherProps {
  options: ViewOption[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}

export function ViewSwitcher({ options, activeId, onChange, className = '' }: ViewSwitcherProps) {
  return (
    <div
      className={['ptk-view-switcher', className].filter(Boolean).join(' ')}
      role="toolbar"
      aria-label="View mode"
    >
      {options.map(opt => (
        <button
          key={opt.id}
          onClick={() => onChange(opt.id)}
          aria-label={opt.label}
          aria-pressed={opt.id === activeId}
          title={opt.label}
          className={[
            'ptk-view-switcher__btn',
            opt.id === activeId ? 'ptk-view-switcher__btn--active' : '',
          ].filter(Boolean).join(' ')}
        >
          {opt.icon}
        </button>
      ))}
    </div>
  );
}
