'use client';
// src/features/auth/layouts/AuthContent.tsx
// The task region (AU-4 §4.7) — centers the 440px task column. Uses
// auto margins on AuthContainer instead of justify-center so tall content
// aligns to the top and the page scrolls naturally (no centering-clip
// overflow, no nested scrollbar, no duplicate scrollbars).
// Entrance: slide-up (rise-in) via the existing ptk-slide-up keyframe.

import React from 'react';
import { cn } from '@/lib/cn';
import { AuthContainer } from './AuthContainer';
import type { AuthLayoutSurfaceProps } from '../types';
import '../styles/auth-layout.css';

export function AuthContent({ className, children }: AuthLayoutSurfaceProps) {
  return (
    <div className={cn('auth-slide-up flex min-w-0 w-full flex-1 flex-col items-center px-4 py-3 sm:py-5', className)}>
      <AuthContainer className="my-auto">{children}</AuthContainer>
    </div>
  );
}
