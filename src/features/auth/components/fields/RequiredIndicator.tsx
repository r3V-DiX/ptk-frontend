'use client';
// src/features/auth/components/fields/RequiredIndicator.tsx
// The classic red required asterisk — opt-in. AU-3 §6.2 prefers marking
// OPTIONAL fields instead ("required is the norm"), so the default form
// marks nothing and appends a muted "(optional)" where needed. This
// indicator is only rendered when a field explicitly asks for it (e.g. a
// mandatory consent checkbox). Decorative: the required state is conveyed
// to assistive tech via aria-required on the control, so the glyph is
// aria-hidden.

import { cn } from '@/lib/cn';

export interface RequiredIndicatorProps {
  className?: string;
}

export function RequiredIndicator({ className }: RequiredIndicatorProps) {
  return (
    <span aria-hidden="true" className={cn('ml-1 text-[var(--sev-critical)]', className)}>
      *
    </span>
  );
}

export default RequiredIndicator;
