'use client';
// src/components/foundation/layout/PageCard.tsx
// F1 Layout Foundation — card surface. Composes the ptk AppPanel
// chrome (variant: default/elevated/flush) with an optional header
// row (title + actions) and a body region. Use for panels that carry
// a heading; use AppPanel directly for bare surfaces.

import React from 'react';
import { AppPanel } from '@/components/ui/ptk';

interface PageCardProps extends React.ComponentProps<typeof AppPanel> {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
}

export function PageCard({
  title,
  description,
  actions,
  className = '',
  children,
  ...rest
}: PageCardProps) {
  const cls = ['ptk-page-card', className].filter(Boolean).join(' ');

  return (
    <AppPanel className={cls} {...rest}>
      {(title || description || actions) && (
        <div className="ptk-page-card__header">
          <div style={{ minWidth: 0, flex: 1 }}>
            {title && <h3 className="ptk-page-card__title">{title}</h3>}
            {description && <p className="ptk-page-card__desc">{description}</p>}
          </div>
          {actions && <div className="ptk-page-card__actions">{actions}</div>}
        </div>
      )}
      <div className="ptk-page-card__body">{children}</div>
    </AppPanel>
  );
}
