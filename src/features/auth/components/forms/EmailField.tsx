'use client';
// src/features/auth/components/forms/EmailField.tsx
// Email input (AU-4 §5.3): AuthInput preset with type="email",
// autocomplete="email" and inputmode="email" so mobile keyboards and
// password managers behave. Default label "Email".

import { AuthInput, type AuthInputProps } from './AuthInput';

export type EmailFieldProps = Omit<AuthInputProps, 'label'> & { label?: string };

export function EmailField({ label = 'Email', ...props }: EmailFieldProps) {
  return <AuthInput type="email" inputMode="email" autoComplete="email" spellCheck={false} {...props} label={label} />;
}

export default EmailField;
