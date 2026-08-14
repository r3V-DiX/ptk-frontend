'use client';
// src/features/auth/components/forms/SearchField.tsx
// Search box (AU-4 §5.4): role="searchbox", leading Search icon,
// Escape clears the field, and a focusable clear button (real <button>,
// aria-label) appears while the field is non-empty. Supports both
// controlled (value) and uncontrolled (defaultValue) usage.

import React, { useState } from 'react';
import { MagnifyingGlass as Search, X } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';
import { AuthField } from '../fields';
import { AUTH_INPUT_CLASS } from './inputStyles';

export interface SearchFieldProps {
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
  placeholder?: string;
  disabled?: boolean;
  /** Controlled value. */
  value?: string;
  /** Uncontrolled initial value. */
  defaultValue?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  /** Overrides the control's own className. */
  className?: string;
}

/** Minimal ChangeEvent stub so "clear" can notify controlled parents. */
function emptyChange(): React.ChangeEvent<HTMLInputElement> {
  return { target: { value: '' } } as unknown as React.ChangeEvent<HTMLInputElement>;
}

export function SearchField({
  id,
  label,
  optional,
  required,
  description,
  error,
  hint,
  placeholder,
  disabled,
  value: valueProp,
  defaultValue = '',
  onChange,
  className,
}: SearchFieldProps) {
  const isControlled = valueProp !== undefined;
  const [internal, setInternal] = useState(defaultValue);
  const value = isControlled ? valueProp : internal;

  const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    if (!isControlled) setInternal(e.target.value);
    onChange?.(e);
  };

  const clear = () => {
    if (!isControlled) setInternal('');
    onChange?.(emptyChange());
  };

  const handleKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === 'Escape' && value) {
      e.preventDefault();
      clear();
      e.currentTarget.blur();
    }
  };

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
          <Search
            aria-hidden="true"
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            id={id}
            role="searchbox"
            type="text"
            className={cn(AUTH_INPUT_CLASS, 'appearance-none pl-9 pr-9', className)}
            placeholder={placeholder}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            aria-describedby={describedBy}
            aria-required={required || undefined}
            aria-invalid={invalid || undefined}
            required={required}
          />
          {value ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={clear}
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-border hover:text-foreground"
            >
              <X aria-hidden="true" size={14} />
            </button>
          ) : null}
        </div>
      )}
    </AuthField>
  );
}

export default SearchField;
