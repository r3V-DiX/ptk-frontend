'use client';
// src/components/foundation/layout/PageContent.tsx
// F1 Layout Foundation — nested content region. Use for a group of
// sections/rows that share vertical rhythm inside a wider layout
// (e.g. a two-column split where one column holds several sections).

import React from 'react';

interface PageContentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Tighten vertical rhythm for dense content. */
  dense?: boolean;
}

export function PageContent({ dense = false, className = '', children, ...rest }: PageContentProps) {
  const cls = [
    'ptk-page-content',
    dense ? 'ptk-page-content--dense' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div className={cls} {...rest}>
      {children}
    </div>
  );
}
