'use client';
// src/components/foundation/layout/PageSection.tsx
// F1 Layout Foundation — titled section. Composes the ptk
// SectionHeader chrome (title + right-side actions) with a body
// region. Semantic <section> by default so heading structure stays
// machine-readable.

import React from 'react';

interface PageSectionProps extends React.HTMLAttributes<HTMLElement> {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  /** Heading level used when rendering the title. */
  as?: 'h2' | 'h3' | 'h4';
  /** Root element — section/article/div. */
  element?: 'section' | 'article' | 'div';
  dense?: boolean;
}

export function PageSection({
  title,
  description,
  actions,
  as: heading = 'h2',
  element: Tag = 'section',
  dense = false,
  className = '',
  children,
  ...rest
}: PageSectionProps) {
  const cls = [
    'ptk-page-section',
    dense ? 'ptk-page-section--dense' : '',
    className,
  ].filter(Boolean).join(' ');

  // Dynamic heading tag (h2/h3/h4) — capitalized for JSX.
  const Title = heading;

  return (
    <Tag className={cls} {...rest}>
      {(title || description || actions) && (
        <div className="ptk-page-section__header">
          <div>
            {title && <Title className="ptk-page-section__title">{title}</Title>}
            {description && <p className="ptk-page-section__desc">{description}</p>}
          </div>
          {actions && <div className="ptk-page-section__actions">{actions}</div>}
        </div>
      )}
      <div className="ptk-page-section__body">{children}</div>
    </Tag>
  );
}
