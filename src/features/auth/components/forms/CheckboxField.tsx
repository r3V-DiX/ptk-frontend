'use client';
// src/features/auth/components/forms/CheckboxField.tsx
// Native checkbox (AU-4 §5.10): native <input type="checkbox"> with a
// clickable label to its right — the label row is the ≥44px hit target.
// Unlike text inputs the label sits BESIDE the control, so this composes
// FieldContainer directly rather than AuthField's label-above anatomy.
// All native checkbox attrs (checked, onChange, disabled, required, name)
// pass through.

import React from 'react';
import { cn } from '@/lib/cn';
import { FieldContainer, FieldHint } from '../fields';
import { InlineError } from '../feedback';
import { AUTH_CHECKBOX_CLASS } from './inputStyles';

export interface CheckboxFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'> {
  /** The control's id — also drives label-for and aria-describedby. */
  id: string;
  /** Label text to the right of the checkbox (the hit target). */
  label: string;
  /** Marks the label as optional with a muted "(optional)" suffix. */
  optional?: boolean;
  /** Inline validation error — announced, wired into aria-describedby, sets aria-invalid. */
  error?: React.ReactNode;
  /** Muted guidance under the row. */
  hint?: React.ReactNode;
  /** Overrides the outer field container className. */
  className?: string;
}

export function CheckboxField({ id, label, optional, error, hint, className, ...inputProps }: CheckboxFieldProps) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <FieldContainer className={className}>
      <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-2.5 py-2">
        <input
          id={id}
          type="checkbox"
          className={cn(AUTH_CHECKBOX_CLASS, 'mt-0.5 shrink-0')}
          aria-describedby={describedBy}
          aria-invalid={!!error || undefined}
          {...inputProps}
        />
        <span className="text-sm leading-snug text-foreground">
          {label}
          {optional ? <span className="ml-1 font-normal text-muted-foreground">(optional)</span> : null}
        </span>
      </label>
      {error ? <InlineError id={`${id}-error`}>{error}</InlineError> : null}
      {hint ? <FieldHint id={`${id}-hint`}>{hint}</FieldHint> : null}
    </FieldContainer>
  );
}

export default CheckboxField;
