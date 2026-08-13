'use client';
// src/features/auth/components/feedback/EmptyFieldState.tsx
// Placeholder block for an empty / optional section inside a form (Task
// 7) — e.g. a contacts list that has no entries yet. Completely inert:
// no role, no focusable elements, no live region. The surrounding field
// group stays in the normal document flow, so keyboard users skip past
// it without interruption.

import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface EmptyFieldStateProps {
  /** Optional leading icon (lucide-react only). */
  icon?: LucideIcon;
  /** Short statement, e.g. "No contacts yet". */
  title: string;
  /** One-line guidance on what the user can do next. */
  description?: React.ReactNode;
  className?: string;
}

export function EmptyFieldState({ icon: Icon, title, description, className }: EmptyFieldStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border bg-[var(--bg-subtle)] px-4 py-6 text-center',
        className,
      )}
    >
      {Icon ? <Icon aria-hidden="true" size={18} className="mb-1 shrink-0 text-muted-foreground" /> : null}
      <span className="text-sm font-medium text-foreground">{title}</span>
      {description ? <span className="text-xs text-muted-foreground">{description}</span> : null}
    </div>
  );
}

export default EmptyFieldState;
