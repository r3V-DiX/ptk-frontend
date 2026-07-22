'use client';
// src/components/ui/ptk/feedback/LoadingState.tsx
// Spinner + optional label for async loading states.

import React from 'react';

interface LoadingStateProps {
  label?: string;
  className?: string;
}

export function LoadingState({ label = 'Loading…', className = '' }: LoadingStateProps) {
  return (
    <div className={['ptk-loading', className].filter(Boolean).join(' ')} role="status" aria-live="polite">
      <div className="ptk-loading__spinner" aria-hidden="true" />
      {label && <p className="ptk-loading__label">{label}</p>}
    </div>
  );
}
