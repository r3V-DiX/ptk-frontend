'use client';
// src/features/auth/components/fields/AuthField.tsx
// The field aggregate (AU-3 §6): persistent visible label + optional /
// required marking + control + description/hint/character-count + error,
// with the whole description/error/hint/count set linked to the control
// through a single aria-describedby. The control is passed as a
// render-function so any control shape (plain input, select+chevron,
// search input+icon, checkbox) can receive the wiring — no
// React.cloneElement magic, no duplicated aria logic per input component.
// The error slot (Task 7) renders an InlineError, joins its id into
// aria-describedby, and reports aria-invalid to the control.

import React from 'react';
import { FieldContainer } from './FieldContainer';
import { FieldLabel } from './FieldLabel';
import { FieldDescription } from './FieldDescription';
import { FieldHint } from './FieldHint';
import { FieldCharacterCount } from './FieldCharacterCount';
import { InlineError } from '../feedback';

export interface AuthFieldProps {
  /** The control's id — also drives label-for and the aria-describedby ids. */
  id: string;
  /** Persistent visible label (sentence case). */
  label: string;
  /** Marks the field as optional with a muted "(optional)" suffix. */
  optional?: boolean;
  /** Sets aria-required on the control + renders the required indicator. */
  required?: boolean;
  /** Short muted line under the control — consequences of a choice. */
  description?: React.ReactNode;
  /** Inline validation error — announced, wired into aria-describedby, sets aria-invalid. */
  error?: React.ReactNode;
  /** Muted format guidance under the control. */
  hint?: React.ReactNode;
  /** Live character counter (see FieldCharacterCount). */
  characterCount?: { current: number; max: number };
  className?: string;
  /**
   * Receives the computed aria-describedby for the field and whether the
   * field is in an error state; must render the control with them (and
   * with id + aria-required as appropriate).
   */
  children: (describedBy: string | undefined, invalid: boolean) => React.ReactNode;
}

export function AuthField({
  id,
  label,
  optional,
  required,
  description,
  error,
  hint,
  characterCount,
  className,
  children,
}: AuthFieldProps) {
  const describedBy =
    [description && `${id}-description`, error && `${id}-error`, hint && `${id}-hint`, characterCount && `${id}-count`]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <FieldContainer className={className}>
      <FieldLabel htmlFor={id} optional={optional} required={required}>
        {label}
      </FieldLabel>
      {description ? <FieldDescription id={`${id}-description`}>{description}</FieldDescription> : null}
      {children(describedBy, !!error)}
      {error ? <InlineError id={`${id}-error`}>{error}</InlineError> : null}
      {hint ? <FieldHint id={`${id}-hint`}>{hint}</FieldHint> : null}
      {characterCount ? <FieldCharacterCount id={`${id}-count`} {...characterCount} /> : null}
    </FieldContainer>
  );
}

export default AuthField;
