'use client';
// src/features/auth/components/loading/ButtonSpinner.tsx
// The single spinner used inside buttons (Task 8). Inherits the button's
// current text color, so one component serves every variant. The global
// reduced-motion rule in animations.css already stops the spin; the
// motion-reduce:animate-none is explicit belt-and-braces.

import { SpinnerGap as Loader2 } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

export interface ButtonSpinnerProps {
  /** Matches the button's icon size (14 on sm, 16 elsewhere). */
  size?: number;
  className?: string;
}

export function ButtonSpinner({ size = 16, className }: ButtonSpinnerProps) {
  return (
    <Loader2 aria-hidden="true" size={size} className={cn('animate-spin motion-reduce:animate-none', className)} />
  );
}

export default ButtonSpinner;
