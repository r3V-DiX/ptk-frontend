'use client';
// src/features/auth/components/fields/FieldDescription.tsx
// The "description" slot (AU-3 §6.3): a short muted line under the
// control explaining the consequence of a choice or the type of data
// expected. AuthField links it to the control via aria-describedby
// (id convention: `${fieldId}-description`).

import React from 'react';
import { cn } from '@/lib/cn';

export interface FieldDescriptionProps {
  id?: string;
  className?: string;
  children?: React.ReactNode;
}

export function FieldDescription({ id, className, children }: FieldDescriptionProps) {
  if (!children) return null;
  return (
    <p id={id} className={cn('text-xs text-muted-foreground', className)}>
      {children}
    </p>
  );
}

export default FieldDescription;
