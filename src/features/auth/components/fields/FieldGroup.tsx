'use client';
// src/features/auth/components/fields/FieldGroup.tsx
// Spacing rhythm between fields (AU-3 §6.8): 20px between stacked
// fields, 24px between logical groups (consumers add `gap-6` on the
// surrounding container for the coarser rhythm). The `split` variant
// lays a related pair inline once the viewport is wide enough
// (≥480px), then stacks again below that breakpoint.

import React from 'react';
import { cn } from '@/lib/cn';

export interface FieldGroupProps {
  /** `stack` = fields in a column (default); `split` = related pair inline ≥480px. */
  variant?: 'stack' | 'split';
  className?: string;
  children?: React.ReactNode;
}

export function FieldGroup({ variant = 'stack', className, children }: FieldGroupProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-5',
        variant === 'split' && 'min-[30rem]:flex-row min-[30rem]:items-start min-[30rem]:gap-4',
        className,
      )}
    >
      {children}
    </div>
  );
}

export default FieldGroup;
