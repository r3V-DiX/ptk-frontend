'use client';
// src/features/auth/components/loading/LoadingOverlay.tsx
// Overlay that covers a loading region (Task 8). Pure presentation: the
// parent supplies `relative` positioning and the overlay sits absolutely
// inside it — no portal, no z-index magic, so it can never escape the
// region or trap focus. role="status" announces "Loading…" to assistive
// tech; reduced-motion stops the spinner.

import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface LoadingOverlayProps {
  /** Optional label under the spinner (default "Loading…"). */
  label?: string;
  className?: string;
}

export function LoadingOverlay({ label = 'Loading…', className }: LoadingOverlayProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn('absolute inset-0 flex items-center justify-center rounded-md bg-[var(--bg-overlay)]', className)}
    >
      <div className="flex flex-col items-center gap-2 rounded-md border border-border bg-card px-4 py-3 shadow-card">
        <Loader2
          aria-hidden="true"
          size={20}
          className="animate-spin text-[var(--accent-primary)] motion-reduce:animate-none"
        />
        {label ? <span className="text-xs text-secondary-foreground">{label}</span> : null}
      </div>
    </div>
  );
}

export default LoadingOverlay;
