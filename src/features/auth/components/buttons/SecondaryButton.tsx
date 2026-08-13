'use client';
// src/features/auth/components/buttons/SecondaryButton.tsx
// Secondary preset — the elevated bordered button (back, cancel,
// provider rows). Thin variant-pinned wrapper over Button.

import { Button, type ButtonProps } from './Button';

export function SecondaryButton(props: ButtonProps) {
  return <Button variant="secondary" {...props} />;
}

export default SecondaryButton;
