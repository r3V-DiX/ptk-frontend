'use client';
// src/components/ui/ptk/layout/ResizablePanel.tsx
// Panel whose width is controlled by a drag handle.
// Accepts an explicit size (controlled) or manages its own via useResizable.

import React from 'react';

interface ResizablePanelProps {
  size: number;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function ResizablePanel({ size, children, className = '', style }: ResizablePanelProps) {
  return (
    <div
      className={['ptk-resizable', className].filter(Boolean).join(' ')}
      style={{ '--ptk-panel-width': `${size}px`, ...style } as React.CSSProperties}
    >
      {children}
    </div>
  );
}

// ── ResizeHandle — visual drag knob ──────────────────────────────────────────

interface ResizeHandleProps {
  onMouseDown: (e: React.MouseEvent) => void;
  className?: string;
}

export function ResizeHandle({ onMouseDown, className = '' }: ResizeHandleProps) {
  return (
    <button
      className={['ptk-split__handle', className].filter(Boolean).join(' ')}
      onMouseDown={onMouseDown}
      aria-hidden="true"
      tabIndex={-1}
    >
      {/* Grip dots */}
      <span style={{ display: 'flex', flexDirection: 'column', gap: 3, pointerEvents: 'none' }}>
        {[0, 1, 2].map(i => (
          <span
            key={i}
            style={{
              display: 'block', width: 3, height: 3, borderRadius: '50%',
              background: 'var(--border-strong)',
            }}
          />
        ))}
      </span>
    </button>
  );
}
