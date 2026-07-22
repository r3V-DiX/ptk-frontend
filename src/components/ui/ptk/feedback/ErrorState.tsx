'use client';
// src/components/ui/ptk/feedback/ErrorState.tsx
// Inline error block with icon, title, and optional description.

import React from 'react';
import { AlertCircle } from 'lucide-react';

interface ErrorStateProps {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  description,
  actions,
  className = '',
}: ErrorStateProps) {
  return (
    <div className={['ptk-error', className].filter(Boolean).join(' ')} role="alert">
      <span className="ptk-error__icon" aria-hidden="true">
        <AlertCircle size={16} />
      </span>
      <div className="ptk-error__body">
        <p className="ptk-error__title">{title}</p>
        {description && <p className="ptk-error__desc">{description}</p>}
        {actions && <div style={{ marginTop: 8 }}>{actions}</div>}
      </div>
    </div>
  );
}
