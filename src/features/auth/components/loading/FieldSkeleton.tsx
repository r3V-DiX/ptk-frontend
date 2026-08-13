'use client';
// src/features/auth/components/loading/FieldSkeleton.tsx
// Placeholder for one form field (Task 8): a short label bar + a full
// 44px control bar, matching the real field anatomy (label above, control
// below). Decorative on its own (aria-hidden) — when several appear
// together the parent FormSkeleton is the live region.

import { cn } from '@/lib/cn';
import { SkeletonBar } from './SkeletonBar';

export interface FieldSkeletonProps {
  className?: string;
}

export function FieldSkeleton({ className }: FieldSkeletonProps) {
  return (
    <div aria-hidden="true" className={cn('flex flex-col gap-1.5', className)}>
      <SkeletonBar className="h-3 w-24" />
      <SkeletonBar className="h-11 w-full" />
    </div>
  );
}

export default FieldSkeleton;
