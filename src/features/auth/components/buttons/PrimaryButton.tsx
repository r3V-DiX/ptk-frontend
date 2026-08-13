'use client';
// src/features/auth/components/buttons/PrimaryButton.tsx
// Primary preset — the filled indigo CTA (submit, continue). Thin
// variant-pinned wrapper over Button; keeps the shared architecture.

import { Button, type ButtonProps } from './Button';

export function PrimaryButton(props: ButtonProps) {
  return <Button variant="primary" {...props} />;
}

export default PrimaryButton;
