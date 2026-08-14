'use client';
// src/features/auth/components/feedback/FieldSuccess.tsx
// Compact "verified / available" indicator shown while the field's
// validation state is success (Task 7), e.g. a green "Available" beside
// a username field. Polite role="status"; renders nothing when empty so
// it can be conditionally mounted with no branch in the consumer.

import React from 'react';
import { CheckCircle } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

export interface FieldSuccessProps {
  id?: string;
  className?: string;
  children?: React.ReactNode;
}

export function FieldSuccess({ id, className, children }: FieldSuccessProps) {
  if (!children) return null;
  return (
    <span id={id} role="status" className={cn('inline-flex items-center gap-1.5 text-xs text-[var(--success-text)]', className)}>
      <CheckCircle aria-hidden="true" size={13} className="shrink-0" />
      <span>{children}</span>
    </span>
  );
}

export default FieldSuccess;
