'use client';
// src/features/auth/components/fields/FieldHint.tsx
// The "hint" slot (AU-3 §6.3/§6.7): a muted line under the control
// giving format guidance (e.g. "8+ characters, one number"). The
// error/success tones arrive with the feedback module (Part 2) — for
// now every hint renders in the default muted style. AuthField links it
// to the control via aria-describedby (`${fieldId}-hint`).

import React from 'react';
import { cn } from '@/lib/cn';

export interface FieldHintProps {
  id?: string;
  className?: string;
  children?: React.ReactNode;
}

export function FieldHint({ id, className, children }: FieldHintProps) {
  if (!children) return null;
  return (
    <p id={id} className={cn('text-xs text-muted-foreground', className)}>
      {children}
    </p>
  );
}

export default FieldHint;
