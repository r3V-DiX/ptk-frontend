'use client';
// src/features/auth/layouts/AuthActions.tsx
// Action placement (AU-4 §4.10) — the structural enforcement of
// "one primary action per screen". Primary renders full-width and
// first; secondary sits beneath it; tertiary (a link) renders last.
// The action components themselves (LoadingButton, SecondaryButton)
// land with the form foundation in a later part.

import React from 'react';
import { cn } from '@/lib/cn';

interface AuthActionsProps {
  /** The screen's primary action — full-width, first in DOM order. */
  primary?: React.ReactNode;
  /** A secondary action, stacked below the primary. */
  secondary?: React.ReactNode;
  /** A tertiary action (link), rendered last and centered. */
  tertiary?: React.ReactNode;
  className?: string;
}

export function AuthActions({ primary, secondary, tertiary, className }: AuthActionsProps) {
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="w-full">{primary}</div>
      {secondary != null && <div className="w-full">{secondary}</div>}
      {tertiary != null && <div className="flex w-full items-center justify-center">{tertiary}</div>}
    </div>
  );
}
