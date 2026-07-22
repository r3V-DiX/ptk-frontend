'use client';
// src/components/ui/ptk/overlays/FloatingToolbar.tsx
// Small floating action bar — appears on selection, hover, etc.
// Caller positions it via style prop.

import React from 'react';

interface FloatingToolbarButton {
  id: string;
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

interface FloatingToolbarProps {
  buttons: FloatingToolbarButton[];
  style?: React.CSSProperties;
  className?: string;
}

export function FloatingToolbar({ buttons, style, className = '' }: FloatingToolbarProps) {
  return (
    <div
      className={['ptk-float-toolbar', className].filter(Boolean).join(' ')}
      style={style}
      role="toolbar"
    >
      {buttons.map((btn, idx) => (
        <React.Fragment key={btn.id}>
          {idx > 0 && idx % 4 === 0 && <span className="ptk-float-toolbar__sep" aria-hidden="true" />}
          <button
            onClick={btn.onClick}
            disabled={btn.disabled}
            aria-label={btn.label}
            title={btn.label}
            className={['ptk-float-toolbar__btn', btn.active ? 'ptk-float-toolbar__btn--active' : ''].filter(Boolean).join(' ')}
          >
            {btn.icon}
          </button>
        </React.Fragment>
      ))}
    </div>
  );
}
