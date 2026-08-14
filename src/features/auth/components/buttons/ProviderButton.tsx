'use client';
// src/features/auth/components/buttons/ProviderButton.tsx
// The shared OAuth button base (Task 5/6): one consistent visual
// language for every provider — secondary elevated style, 44px height
// (matches the input system), full-width by default, and a leading
// provider mark. NO provider branding colors — each provider stays in
// the neutral token language; only the mark and the label differ.
// The mark must be a lucide icon (repo rule) — see providers/ for the
// Google / Microsoft / GitHub mappings.

import React from 'react';
import { cn } from '@/lib/cn';
import { Button, type ButtonProps } from './Button';

export interface ProviderButtonProps extends Omit<ButtonProps, 'variant' | 'icon' | 'children'> {
  /** The provider mark. */
  icon: React.ComponentType<{ size?: number | string; className?: string }> | React.ReactNode;
  /** Provider-specific label, e.g. "Continue with Google". */
  label: string;
}

export function ProviderButton({ icon, label, className, ...rest }: ProviderButtonProps) {
  return (
    <Button variant="secondary" size="lg" icon={icon} fullWidth className={cn('gap-2.5', className)} {...rest}>
      {label}
    </Button>
  );
}

export default ProviderButton;
