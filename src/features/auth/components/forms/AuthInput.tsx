'use client';
// src/features/auth/components/forms/AuthInput.tsx
// Base text input (AU-4 §5.2 TextField). Renders the label-above
// anatomy via AuthField and the shared 44px input style. Every other
// text input (email, password, search) extends or composes this; all
// presentational attrs pass straight through to the native <input>.

import React from 'react';
import { cn } from '@/lib/cn';
import { AuthField } from '../fields';
import { AUTH_INPUT_CLASS } from './inputStyles';

export interface AuthInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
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
  /** Overrides the control's own className (appended to the shared style). */
  className?: string;
  /** Overrides the outer field container className. */
  containerClassName?: string;
}

export function AuthInput({
  id,
  label,
  optional,
  required,
  description,
  error,
  hint,
  className,
  containerClassName,
  ...inputProps
}: AuthInputProps) {
  return (
    <AuthField
      id={id}
      label={label}
      optional={optional}
      required={required}
      description={description}
      error={error}
      hint={hint}
      className={containerClassName}
    >
      {(describedBy, invalid) => (
        <input
          id={id}
          className={cn(AUTH_INPUT_CLASS, className)}
          aria-describedby={describedBy}
          aria-required={required || undefined}
          aria-invalid={invalid || undefined}
          required={required}
          {...inputProps}
        />
      )}
    </AuthField>
  );
}

export default AuthInput;
