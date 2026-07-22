'use client';
// src/components/ui/ptk/feedback/EmptyState.tsx
// Centered empty-state block. Drop-in for zero-result pages/panels.

import React from 'react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actions,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={['ptk-empty', className].filter(Boolean).join(' ')} role="status">
      {icon && <div className="ptk-empty__icon" aria-hidden="true">{icon}</div>}
      <p className="ptk-empty__title">{title}</p>
      {description && <p className="ptk-empty__desc">{description}</p>}
      {actions && <div className="ptk-empty__actions">{actions}</div>}
    </div>
  );
}
