'use client';
// src/components/ui/ptk/typography/Toolbar.tsx
// Horizontal strip for grouping controls (buttons, selects, filters).
// Also exports ActionBar (primary action row at bottom of forms/modals).

import React from 'react';

// ── Toolbar ───────────────────────────────────────────────────────────────────

interface ToolbarProps {
  children: React.ReactNode;
  bordered?: boolean;
  className?: string;
}

export function Toolbar({ children, bordered = false, className = '' }: ToolbarProps) {
  return (
    <div className={['ptk-toolbar', bordered ? 'ptk-toolbar--bordered' : '', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

export function ToolbarGroup({ children }: { children: React.ReactNode }) {
  return <div className="ptk-toolbar__group">{children}</div>;
}

export function ToolbarSep() {
  return <div className="ptk-toolbar__sep" aria-hidden="true" />;
}

// ── ActionBar ─────────────────────────────────────────────────────────────────

interface ActionBarProps {
  children: React.ReactNode;
  className?: string;
}

export function ActionBar({ children, className = '' }: ActionBarProps) {
  return (
    <div className={['ptk-action-bar', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}
