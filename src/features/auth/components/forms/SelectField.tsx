'use client';
// src/features/auth/components/forms/SelectField.tsx
// Native <select> (AU-4 §5.9 — browser-first, no custom menu) restyled
// to match the 44px input. The chevron is decorative (aria-hidden,
// pointer-events-none) so the select keeps its native keyboard and
// screen-reader behavior. `placeholder` renders a hidden empty option
// as the uncontrolled default; a controlled `value` always wins.

import React from 'react';
import { CaretDown as ChevronDown } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';
import { AuthField } from '../fields';
import { AUTH_INPUT_CLASS } from './inputStyles';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectFieldProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'children' | 'className'> {
  /** The control's id — also drives label-for and aria-describedby. */
  id: string;
  /** Persistent visible label (sentence case). */
  label: string;
  /** Options to render as <option> elements. */
  options: SelectOption[];
  /** A visible-empty first option (uncontrolled default value). */
  placeholder?: string;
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
  /** Overrides the select's own className. */
  className?: string;
}

export function SelectField({
  id,
  label,
  options,
  placeholder,
  optional,
  required,
  description,
  error,
  hint,
  className,
  ...selectProps
}: SelectFieldProps) {
  return (
    <AuthField
      id={id}
      label={label}
      optional={optional}
      required={required}
      description={description}
      error={error}
      hint={hint}
    >
      {(describedBy, invalid) => (
        <div className="relative">
          <select
            id={id}
            className={cn(AUTH_INPUT_CLASS, 'cursor-pointer appearance-none pr-9', className)}
            defaultValue={placeholder ? '' : undefined}
            aria-describedby={describedBy}
            aria-required={required || undefined}
            aria-invalid={invalid || undefined}
            required={required}
            {...selectProps}
          >
            {placeholder ? (
              <option value="" hidden>
                {placeholder}
              </option>
            ) : null}
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            size={16}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
        </div>
      )}
    </AuthField>
  );
}

export default SelectField;
