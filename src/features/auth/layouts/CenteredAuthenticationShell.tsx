'use client';
// src/features/auth/layouts/CenteredAuthenticationShell.tsx
// The focused single-column frame (AU-4 §4.3) — a centered 440px task
// column for verification, recovery, onboarding stages and terminal
// screens. The optional context rail (AuthSidebar / progress) is not
// part of this part's scope and lands with the progress foundation.

import React from 'react';
import { cn } from '@/lib/cn';
import { AuthContent } from './AuthContent';
import { AuthFooter } from './AuthFooter';

interface CenteredAuthenticationShellProps {
  /** Optional footer strip rendered below the task region. */
  footer?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

export function CenteredAuthenticationShell({
  footer,
  className,
  children,
}: CenteredAuthenticationShellProps) {
  return (
    <div className={cn('flex min-h-screen w-full flex-col', className)}>
      <AuthContent className="flex-1">{children}</AuthContent>
      {footer != null && <AuthFooter className="shrink-0">{footer}</AuthFooter>}
    </div>
  );
}
