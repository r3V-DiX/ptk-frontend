'use client';
// src/features/auth/components/loading/InputSkeleton.tsx
// A single 44px control placeholder (Task 8) — for replacing one input
// inline (e.g. the target field in an OTP row) without the label bar.

import { cn } from '@/lib/cn';
import { SkeletonBar } from './SkeletonBar';

export interface InputSkeletonProps {
  className?: string;
}

export function InputSkeleton({ className }: InputSkeletonProps) {
  return <SkeletonBar className={cn('h-11 w-full', className)} />;
}

export default InputSkeleton;
