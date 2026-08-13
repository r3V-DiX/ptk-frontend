'use client';
// src/features/auth/components/feedback/FieldLoading.tsx
// Compact in-field progress indicator (Task 7), e.g. "Checking…" while a
// username or email is validated async. Polite role="status"; spinner is
// explicitly disabled under prefers-reduced-motion (the global rule in
// animations.css already kills it, this is belt-and-braces).

import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface FieldLoadingProps {
  id?: string;
  className?: string;
  children?: React.ReactNode;
}

export function FieldLoading({ id, className, children = 'Checking…' }: FieldLoadingProps) {
  return (
    <span id={id} role="status" className={cn('inline-flex items-center gap-1.5 text-xs text-muted-foreground', className)}>
      <Loader2 aria-hidden="true" size={13} className="shrink-0 animate-spin motion-reduce:animate-none" />
      <span>{children}</span>
    </span>
  );
}

export default FieldLoading;
