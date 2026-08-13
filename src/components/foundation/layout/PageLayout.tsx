'use client';
// src/components/foundation/layout/PageLayout.tsx
// F1 Layout Foundation — root page wrapper. Provides the vertical
// page stack, optional width constraint (PageContainer), and the
// page-entrance motion. Compose pages as:
//
//   <PageLayout>
//     <PageHeader title="..." />
//     <PageToolbar>...</PageToolbar>
//     <PageSection title="...">...</PageSection>
//     <PageGrid cols={2}>...</PageGrid>
//   </PageLayout>

import React from 'react';
import { PageContainer, type PageContainerSize } from './PageContainer';

interface PageLayoutProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Constrain width. false = full-bleed; string = container size. */
  container?: false | PageContainerSize;
  /** Apply the page-entrance animation. */
  animate?: boolean;
}

export function PageLayout({
  container = 'lg',
  animate = true,
  className = '',
  children,
  ...rest
}: PageLayoutProps) {
  const cls = [
    'ptk-page-layout',
    animate ? 'ptk-page-enter' : '',
    className,
  ].filter(Boolean).join(' ');

  const inner = (
    <div className={cls} {...rest}>
      {children}
    </div>
  );

  if (container === false) return inner;
  return <PageContainer size={container}>{inner}</PageContainer>;
}
