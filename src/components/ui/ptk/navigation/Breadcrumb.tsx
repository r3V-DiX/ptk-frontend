'use client';
// src/components/ui/ptk/navigation/Breadcrumb.tsx
// Horizontal breadcrumb trail.

import React from 'react';

interface CrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

interface BreadcrumbProps {
  items: CrumbItem[];
  separator?: React.ReactNode;
  className?: string;
}

export function Breadcrumb({
  items,
  separator = '/',
  className = '',
}: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={['ptk-breadcrumb', className].filter(Boolean).join(' ')}>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={idx}>
            {isLast ? (
              <span className="ptk-breadcrumb__item ptk-breadcrumb__item--current" aria-current="page">
                {item.label}
              </span>
            ) : item.href ? (
              <a href={item.href} className="ptk-breadcrumb__item">
                {item.label}
              </a>
            ) : (
              <button className="ptk-breadcrumb__item" onClick={item.onClick}>
                {item.label}
              </button>
            )}
            {!isLast && (
              <span className="ptk-breadcrumb__sep" aria-hidden="true">{separator}</span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
