'use client';
// src/components/ui/ptk/layout/SplitLayout.tsx
// Two-pane horizontal layout with an optional resize handle slot.
// Actual resize logic lives in the parent via ResizablePanel.

import React from 'react';

interface SplitLayoutProps {
  left: React.ReactNode;
  center?: React.ReactNode;
  right?: React.ReactNode;
  leftHandle?: React.ReactNode;
  rightHandle?: React.ReactNode;
  reverse?: boolean;
  className?: string;
}

export function SplitLayout({
  left,
  center,
  right,
  leftHandle,
  rightHandle,
  reverse = false,
  className = '',
}: SplitLayoutProps) {
  return (
    <div className={['ptk-split', reverse ? 'ptk-split--reverse' : '', className].filter(Boolean).join(' ')}>
      <div className="ptk-split__pane">
        {left}
      </div>
      {leftHandle}
      {center !== undefined && (
        <div className="ptk-split__pane" style={{ flex: 1 }}>
          {center}
        </div>
      )}
      {rightHandle}
      {right !== undefined && (
        <div className="ptk-split__pane">
          {right}
        </div>
      )}
    </div>
  );
}

// ── SplitHandle ───────────────────────────────────────────────────────────────

interface SplitHandleProps {
  onMouseDown: (e: React.MouseEvent) => void;
  active?: boolean;
}

export function SplitHandle({ onMouseDown, active = false }: SplitHandleProps) {
  return (
    <button
      className={['ptk-split__handle', active ? 'ptk-split__handle--active' : ''].filter(Boolean).join(' ')}
      onMouseDown={onMouseDown}
      aria-hidden="true"
      tabIndex={-1}
    />
  );
}
