'use client';
// src/components/foundation/feedback/PageError.tsx
// F1 Error States — full-page error block with an optional retry action.
// Composes the ptk ErrorState (role="alert") so error rendering stays
// consistent; pages keep their own copy of the exact copy to show.

import { ErrorState } from '@/components/ui/ptk';

interface PageErrorProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function PageError({
  title,
  description,
  onRetry,
  retryLabel = 'Try again',
  className = '',
}: PageErrorProps) {
  return (
    <div className={['ptk-page-error', className].filter(Boolean).join(' ')}>
      <ErrorState
        title={title}
        description={description}
        actions={
          onRetry ? (
            <button type="button" onClick={onRetry} className="ptk-page-error__retry">
              {retryLabel}
            </button>
          ) : undefined
        }
      />
    </div>
  );
}
