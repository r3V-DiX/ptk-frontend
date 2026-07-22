'use client';
// src/components/ui/ptk/typography/PageHeader.tsx
// Page-level header with title, optional eyebrow, description, and action slot.

import React from 'react';

interface PageHeaderProps {
  title: string;
  eyebrow?: string;
  description?: string;
  actions?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

export function PageHeader({ title, eyebrow, description, actions, icon, className = '' }: PageHeaderProps) {
  return (
    <div className={['ptk-page-header', className].filter(Boolean).join(' ')}>
      <div className="ptk-page-header__left">
        {icon && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <div style={{
              width: 38, height: 38, borderRadius: 'var(--radius-md)',
              background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              {icon}
            </div>
          </div>
        )}
        {eyebrow && <span className="ptk-page-header__eyebrow">{eyebrow}</span>}
        <h1 className="ptk-page-header__title">{title}</h1>
        {description && <p className="ptk-page-header__desc">{description}</p>}
      </div>
      {actions && <div className="ptk-page-header__actions">{actions}</div>}
    </div>
  );
}
