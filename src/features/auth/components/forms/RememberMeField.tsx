'use client';
// src/features/auth/components/forms/RememberMeField.tsx
// CheckboxField preset (AU-3 §6.17): a single "Remember me" checkbox.
// `name="remember"` so the persisted preference survives form resets.
// Actual persistence is authentication logic (out of scope) — this part
// ships only the control; the authenticated session coordinates the
// preference with the rest of the sign-in flow.

import { CheckboxField, type CheckboxFieldProps } from './CheckboxField';

export function RememberMeField({ label = 'Remember me', ...props }: CheckboxFieldProps) {
  return <CheckboxField name="remember" label={label} {...props} />;
}

export default RememberMeField;
