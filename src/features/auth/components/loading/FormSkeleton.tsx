'use client';
// src/features/auth/components/loading/FormSkeleton.tsx
// Full-form placeholder (Task 8): N field skeletons + a trailing submit
// bar, spaced with the same 20px rhythm as FieldGroup. This is the live
// region — role="status" + aria-label announces "Loading" to assistive
// tech once, while the decorative bars inside stay aria-hidden.

import { cn } from '@/lib/cn';
import { SkeletonBar } from './SkeletonBar';
import { FieldSkeleton } from './FieldSkeleton';

export interface FormSkeletonProps {
  /** Number of field placeholders (default 4). */
  fields?: number;
  /** Accessible label announced by the live region. */
  label?: string;
  className?: string;
}

export function FormSkeleton({ fields = 4, label = 'Loading form', className }: FormSkeletonProps) {
  return (
    <div role="status" aria-label={label} className={cn('flex flex-col gap-5', className)}>
      {Array.from({ length: fields }, (_, i) => (
        <FieldSkeleton key={i} />
      ))}
      <SkeletonBar className="h-11 w-full" />
    </div>
  );
}

export default FormSkeleton;
