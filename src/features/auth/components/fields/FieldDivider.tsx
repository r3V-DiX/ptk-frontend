'use client';
// src/features/auth/components/fields/FieldDivider.tsx
// A hairline between field groups or logical sections of a form
// (e.g. separating the sign-in fields from an optional section).
// Semantically a separator so it is skipped by screen readers.

import { cn } from '@/lib/cn';

export interface FieldDividerProps {
  className?: string;
}

export function FieldDivider({ className }: FieldDividerProps) {
  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      className={cn('h-px w-full bg-border', className)}
    />
  );
}

export default FieldDivider;
