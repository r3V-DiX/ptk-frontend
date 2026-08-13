'use client';
// src/features/auth/components/fields/FieldCharacterCount.tsx
// Live character counter under a control (AU-4 §5.11 — textarea "char
// hint"). Tabular digits keep the width stable as the count changes,
// and it turns critical-red once the limit is exceeded. Rendered with
// aria-live="polite" so assistive tech announces the count as it
// changes; AuthField links it to the control via aria-describedby.

import { cn } from '@/lib/cn';

export interface FieldCharacterCountProps {
  current: number;
  max: number;
  id?: string;
  className?: string;
}

export function FieldCharacterCount({ current, max, id, className }: FieldCharacterCountProps) {
  const over = current > max;
  return (
    <span
      id={id}
      aria-live="polite"
      className={cn('text-xs tabular-nums', over ? 'text-[var(--sev-critical)]' : 'text-muted-foreground', className)}
    >
      {current}/{max}
    </span>
  );
}

export default FieldCharacterCount;
