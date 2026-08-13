'use client';
// src/features/auth/components/feedback/ValidationSummary.tsx
// Top-of-form validation summary (Task 7). Renders every failed field as
// a bulleted list inside an error FormAlert, announced once via
// role="alert" instead of per-field. Pure presentation — the consumer
// supplies the list of { field, message } pairs; the consumer also wires
// focus to the first invalid field (no autofocus lives here).

import React from 'react';
import { FormAlert } from './FormAlert';

export interface ValidationError {
  /** The field id, if known — used as the list key and future anchor. */
  field?: string;
  message: string;
}

export interface ValidationSummaryProps {
  errors: ValidationError[];
  id?: string;
  className?: string;
}

export function ValidationSummary({ errors, id, className }: ValidationSummaryProps) {
  if (!errors.length) return null;
  return (
    <FormAlert id={id} variant="error" title="Please review the following:" className={className}>
      <ul className="mt-1 flex flex-col gap-1">
        {errors.map((error) => (
          <li key={error.field ?? error.message} className="flex items-baseline gap-1.5">
            <span aria-hidden="true" className="text-[10px] leading-5">
              •
            </span>
            <span>{error.message}</span>
          </li>
        ))}
      </ul>
    </FormAlert>
  );
}

export default ValidationSummary;
