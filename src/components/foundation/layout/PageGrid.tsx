'use client';
// src/components/foundation/layout/PageGrid.tsx
// F1 Layout Foundation — responsive grid. Maps to the .ptk-grid
// system in foundation-utilities.css (cols collapse at 1023px → 2,
// then 767px → 1). 'auto' fills rows with a sensible min-width.

import React from 'react';

type PageGridCols = 1 | 2 | 3 | 4 | 'auto';
type PageGridGap = 'none' | 'sm' | 'md' | 'lg' | '2xl';

interface PageGridProps extends React.HTMLAttributes<HTMLDivElement> {
  cols?: PageGridCols;
  gap?: PageGridGap;
}

export function PageGrid({ cols = 1, gap, className = '', children, ...rest }: PageGridProps) {
  const cls = [
    'ptk-grid',
    cols !== 1 ? `ptk-grid--${cols}` : '',
    gap && gap !== 'md' ? `ptk-grid--gap-${gap}` : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div className={cls} {...rest}>
      {children}
    </div>
  );
}
