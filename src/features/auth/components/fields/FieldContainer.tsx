'use client';
// src/features/auth/components/fields/FieldContainer.tsx
// The vertical stacking primitive of the field anatomy (AU-3 §6):
// label → control → description/hint/count. Children are the field's
// control. One 6px rhythm separates every layer (design-system label
// margin-bottom 4px / note margin-top 3px — unified here so the whole
// module stays consistent).

import React from 'react';
import { cn } from '@/lib/cn';

export interface FieldContainerProps {
  className?: string;
  children?: React.ReactNode;
}

export function FieldContainer({ className, children }: FieldContainerProps) {
  return <div className={cn('flex flex-col gap-1.5', className)}>{children}</div>;
}

export default FieldContainer;
