'use client';
// src/features/auth/components/buttons/LoadingButton.tsx
// Primary CTA wired for async submission: passes `loading` straight to
// Button (spinner + disabled + aria-busy) and optionally swaps the label
// while loading (e.g. "Signing in…") without shifting the button width.

import { Button, type ButtonProps } from './Button';

export interface LoadingButtonProps extends Omit<ButtonProps, 'loading' | 'variant'> {
  loading?: boolean;
  /** Shown in place of the children while loading (keeps width stable). */
  loadingLabel?: string;
}

export function LoadingButton({ loading = false, loadingLabel, children, ...props }: LoadingButtonProps) {
  return (
    <Button variant="primary" loading={loading} {...props}>
      {loading && loadingLabel ? loadingLabel : children}
    </Button>
  );
}

export default LoadingButton;
