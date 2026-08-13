'use client';
// src/features/auth/components/fields/FieldLabel.tsx
// Persistent visible label bound to its control (AU-3 §6.2, AU-4 §5.2).
// Sentence case, 11px (--text-xs), medium weight, secondary color —
// matches the canonical design-system label treatment. Required is the
// norm: only OPTIONAL fields are marked, as a muted "(optional)"
// suffix. A classic asterisk is available via `required` for the few
// fields that genuinely need it.

import React from 'react';
import { cn } from '@/lib/cn';
import { RequiredIndicator } from './RequiredIndicator';

export interface FieldLabelProps {
  htmlFor?: string;
  /** Marks the field as optional with a muted "(optional)" suffix. */
  optional?: boolean;
  /** Renders the required asterisk (opt-in — see RequiredIndicator). */
  required?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export function FieldLabel({ htmlFor, optional, required, className, children }: FieldLabelProps) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn('text-[var(--text-xs)] font-medium text-secondary-foreground', className)}
    >
      {children}
      {optional ? (
        <span className="ml-1 font-normal text-muted-foreground">(optional)</span>
      ) : null}
      {required ? <RequiredIndicator /> : null}
    </label>
  );
}

export default FieldLabel;
