'use client';
// src/components/foundation/feedback/PageLoading.tsx
// F1 Loading States — full-page centered loading block. Composes the
// ptk LoadingState (spinner + label) so there is exactly one loading
// vocabulary across the app.

import { LoadingState } from '@/components/ui/ptk';

interface PageLoadingProps {
  label?: string;
  className?: string;
}

export function PageLoading({ label = 'Loading…', className = '' }: PageLoadingProps) {
  return (
    <div className={['ptk-page-loading', className].filter(Boolean).join(' ')}>
      <LoadingState label={label} />
    </div>
  );
}
