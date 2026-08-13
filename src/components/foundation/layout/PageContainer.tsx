'use client';
// src/components/foundation/layout/PageContainer.tsx
// F1 Layout Foundation — centered, max-width container.
// Sizes map to --container-sm/md/lg/xl/fluid tokens; default lg
// matches the app's --content-max-width.

import React from 'react';

export type PageContainerSize = 'sm' | 'md' | 'lg' | 'xl' | 'fluid';

interface PageContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: PageContainerSize;
}

export function PageContainer({ size, className = '', children, ...rest }: PageContainerProps) {
  const cls = [
    'ptk-container',
    size && size !== 'lg' ? `ptk-container--${size}` : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div className={cls} {...rest}>
      {children}
    </div>
  );
}
