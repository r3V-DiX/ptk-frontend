'use client';
// src/features/auth/layouts/AuthFooter.tsx
// The quiet footer strip (AU-4 §4.8) — brand/legal/support line that
// anchors the bottom of an auth screen without competing with the task
// column. Rendered by the shells when a footer is passed in.
// Entrance: fade-in via the existing ptk-fade-in keyframe.

import React from 'react';
import { cn } from '@/lib/cn';
import type { AuthLayoutSurfaceProps } from '../types';
import '../styles/auth-layout.css';

export function AuthFooter({ className, children }: AuthLayoutSurfaceProps) {
  return (
    <footer
      className={cn(
        'auth-fade-in flex w-full shrink-0 items-center justify-center gap-2 px-4 py-4 text-xs text-muted-foreground',
        className,
      )}
    >
      {children}
    </footer>
  );
}
