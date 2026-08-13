'use client';
// src/features/auth/layouts/AuthSection.tsx
// The spacing-rhythm group (AU-4 §4.9) — a vertical block that groups
// one logical screen region (headline / form / actions) at the 24px
// section rhythm. Screens compose AuthSection blocks inside AuthContent.

import React from 'react';
import { cn } from '@/lib/cn';
import type { AuthLayoutSurfaceProps } from '../types';

export function AuthSection({ className, children }: AuthLayoutSurfaceProps) {
  return <div className={cn('flex flex-col gap-6', className)}>{children}</div>;
}
