'use client';
// src/features/auth/components/forms/TextareaField.tsx
// Multi-line input (AU-4 §5.11): vertical resize allowed, a live
// character counter via `characterCount`, and the same label/hint
// anatomy as AuthInput. All native textarea attrs pass through.

import React from 'react';
import { cn } from '@/lib/cn';
import { AuthField } from '../fields';
import { AUTH_TEXTAREA_CLASS } from './inputStyles';

export interface TextareaFieldProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'> {
  /** The control's id — also drives label-for and aria-describedby. */
  id: string;
  /** Persistent visible label (sentence case). */
  label: string;
  /** Marks the field as optional with a muted "(optional)" suffix. */
  optional?: boolean;
  /** Sets required + aria-required on the control. */
  required?: boolean;
  /** Short muted line under the control — consequences of a choice. */
  description?: React.ReactNode;
  /** Inline validation error — announced, wired into aria-describedby, sets aria-invalid. */
  error?: React.ReactNode;
  /** Muted format guidance under the control. */
  hint?: React.ReactNode;
  /** Renders a live current/max counter under the control. */
  characterCount?: { current: number; max: number };
  /** Overrides the textarea's own className. */
  className?: string;
  /** Overrides the outer field container className. */
  containerClassName?: string;
}

export function TextareaField({
  id,
  label,
  optional,
  required,
  description,
  error,
  hint,
  characterCount,
  className,
  containerClassName,
  ...textareaProps
}: TextareaFieldProps) {
  return (
    <AuthField
      id={id}
      label={label}
      optional={optional}
      required={required}
      description={description}
      error={error}
      hint={hint}
      characterCount={characterCount}
      className={containerClassName}
    >
      {(describedBy, invalid) => (
        <textarea
          id={id}
          className={cn(AUTH_TEXTAREA_CLASS, className)}
          aria-describedby={describedBy}
          aria-required={required || undefined}
          aria-invalid={invalid || undefined}
          required={required}
          {...textareaProps}
        />
      )}
    </AuthField>
  );
}

export default TextareaField;
