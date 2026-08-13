'use client';
// src/features/auth/components/loading/SkeletonBar.tsx
// The base shimmer bar (Task 8). Reuses the design system's `.skeleton`
// class (themes.css) — one source of truth for the skeleton shimmer, no
// duplicated CSS. Pure decoration: aria-hidden, not focusable, and it
// carries no live-region role — the composite skeleton components
// (FieldSkeleton/FormSkeleton) own the announcement instead.

import { cn } from '@/lib/cn';

export interface SkeletonBarProps {
  className?: string;
}

export function SkeletonBar({ className }: SkeletonBarProps) {
  return <div aria-hidden="true" className={cn('skeleton', className)} />;
}

export default SkeletonBar;
