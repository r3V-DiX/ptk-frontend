'use client';
// src/features/auth/layouts/AuthPanel.tsx
// The elevated task surface in centered mode (AU-4 §4.5). Composes the
// existing AppPanel (elevated variant) — card chrome (bg/border/radius/
// shadow) stays owned by AppPanel, this only tunes padding.
//
// Revision: p-6 (24px) read cramped against a text-2xl headline once the
// left brand panel got more visual weight — bumped to a responsive scale
// so the card breathes on desktop without wasting space on mobile.

import React from 'react';
import { cn } from '@/lib/cn';
import { AppPanel } from '@/components/ui/ptk';
import type { AuthLayoutSurfaceProps } from '../types';

export function AuthPanel({ className, children }: AuthLayoutSurfaceProps) {
  return (
    <AppPanel
      variant="elevated"
      className={cn('p-6 sm:p-8 lg:p-10', className)}
      style={{ boxShadow: 'var(--shadow-xl)' }}
    >
      {children}
    </AppPanel>
  );
}