'use client';
// src/features/auth/layouts/AuthPanel.tsx
// The elevated task surface in centered mode (AU-4 §4.5). Composes the
// existing AppPanel (elevated variant) rather than redefining card
// chrome — the ptk panel already owns bg/border/radius/shadow tokens.
// Structural only; padding variants land with responsive work (Part 2).

import React from 'react';
import { cn } from '@/lib/cn';
import { AppPanel } from '@/components/ui/ptk';
import type { AuthLayoutSurfaceProps } from '../types';

export function AuthPanel({ className, children }: AuthLayoutSurfaceProps) {
  return (
    <AppPanel variant="elevated" className={cn('p-6', className)}>
      {children}
    </AppPanel>
  );
}
