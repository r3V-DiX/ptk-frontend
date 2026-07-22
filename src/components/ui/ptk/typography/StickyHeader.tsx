'use client';
// src/components/ui/ptk/typography/StickyHeader.tsx
// Sticky positioned header strip for long scrollable sections.

import React from 'react';

interface StickyHeaderProps {
  children: React.ReactNode;
  className?: string;
}

export function StickyHeader({ children, className = '' }: StickyHeaderProps) {
  return (
    <div className={['ptk-sticky-header', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}
