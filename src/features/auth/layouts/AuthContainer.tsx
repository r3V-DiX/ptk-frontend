'use client';
// src/features/auth/layouts/AuthContainer.tsx
// The 440px task column (AU-3 §3.8, AU-4 §4.4) — the fixed measure
// every auth screen works inside. Fluid below 440px; centering comes
// from the parent (AuthContent) or mx-auto for standalone use.
// Structural only — no brand content, responsive or motion (Parts 2+).

import React from 'react';
import { cn } from '@/lib/cn';
import { AUTH_COLUMN_CLASS } from '../utils';
import type { AuthLayoutSurfaceProps } from '../types';

export function AuthContainer({ className, children }: AuthLayoutSurfaceProps) {
  return <div className={cn(AUTH_COLUMN_CLASS, className)}>{children}</div>;
}
