'use client';
// src/features/auth/layouts/SplitAuthenticationShell.tsx
// The two-panel frame (AU-4 §4.2) — brand panel left, task panel right.
// Responsive (Task 4): desktop split (brand ≈44%, sticky), tablet
// compressed band (md:, ≈220px), mobile single column (brand becomes a
// compact header above the task). One page scroll region — no nested
// scrolling, no duplicate scrollbars, no horizontal overflow (min-w-0).
// Composes AuthBrandPanel + AuthContent so the task column and brand
// region stay consistent.

import React from 'react';
import { cn } from '@/lib/cn';
import { AuthBrandPanel } from './AuthBrandPanel';
import { AuthContent } from './AuthContent';
import { AuthFooter } from './AuthFooter';

interface SplitAuthenticationShellProps {
  /** Brand region rendered in the left panel. */
  brand?: React.ReactNode;
  /** Optional footer strip rendered full-width below the panels. */
  footer?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

export function SplitAuthenticationShell({
  brand,
  footer,
  className,
  children,
}: SplitAuthenticationShellProps) {
  return (
    <div className={cn('flex min-h-screen w-full flex-col', className)}>
      <div className="flex w-full flex-1 flex-col md:flex-row">
        <AuthBrandPanel
          className="shrink-0 md:sticky md:top-0 md:h-screen md:w-[220px] lg:sticky lg:top-0 lg:h-screen lg:w-[44%]"
        >
          {brand}
        </AuthBrandPanel>
        <AuthContent className="flex-1">{children}</AuthContent>
      </div>
      {footer != null && <AuthFooter className="shrink-0">{footer}</AuthFooter>}
    </div>
  );
}
