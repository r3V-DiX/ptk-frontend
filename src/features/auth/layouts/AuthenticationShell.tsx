'use client';
// src/features/auth/layouts/AuthenticationShell.tsx
// Root of every auth screen (AU-4 §4.1) — owns the shell-mode dispatch
// and the single <main> landmark, then delegates the frame to the split
// or centered shell. The `auth-layout` class scopes the visible focus
// ring to everything inside an auth screen (Task 5/6). On mount, focus
// lands on the first focusable element of the task region (focus-first,
// AU-4 §11.4); children may still manage their own focus after that.

import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';
import type { AuthShellMode } from '../types';
import { SplitAuthenticationShell } from './SplitAuthenticationShell';
import { CenteredAuthenticationShell } from './CenteredAuthenticationShell';
import '../styles/auth-layout.css';

interface AuthenticationShellProps {
  /** The frame: split (brand + task) or centered (focused task column). */
  mode?: AuthShellMode;
  /** Brand region — passed through to the split frame. */
  brand?: React.ReactNode;
  /** Optional footer strip rendered by the active frame. */
  footer?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

export function AuthenticationShell({
  mode = 'centered',
  brand,
  footer,
  className,
  children,
}: AuthenticationShellProps) {
  const mainRef = useRef<HTMLElement>(null);

  // Focus-first: on entry, land keyboard focus on the first focusable
  // element inside the task region (inputs, links, buttons). Decorative
  // brand content is excluded because it has no focusable elements.
  useEffect(() => {
    const root = mainRef.current;
    if (!root) return;
    const focusable = root.querySelector<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    focusable?.focus();
  }, []);

  return (
    <main ref={mainRef} className={cn('auth-layout min-h-screen w-full', className)}>
      {mode === 'split' ? (
        <SplitAuthenticationShell brand={brand} footer={footer}>
          {children}
        </SplitAuthenticationShell>
      ) : (
        <CenteredAuthenticationShell footer={footer}>{children}</CenteredAuthenticationShell>
      )}
    </main>
  );
}
