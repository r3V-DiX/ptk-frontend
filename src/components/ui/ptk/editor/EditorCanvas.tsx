'use client';
// src/components/ui/ptk/editor/EditorCanvas.tsx
// Scrollable content editing area with a centered max-width column.

import React from 'react';

interface EditorCanvasProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
}

export function EditorCanvas({ children, className = '', innerClassName = '' }: EditorCanvasProps) {
  return (
    <div className={['ptk-editor-canvas', className].filter(Boolean).join(' ')}>
      <div className={['ptk-editor-canvas__inner', innerClassName].filter(Boolean).join(' ')}>
        {children}
      </div>
    </div>
  );
}
