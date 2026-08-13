'use client';
// src/features/auth/layouts/SplitAuthenticationShell.tsx
// The two-panel frame (AU-4 §4.2) — brand panel left, task panel right.
//
// Fix (Sprint FI-A6): previously the outer wrapper used `min-h-screen` and
// AuthFooter was appended as a full-width sibling BELOW the already-100vh
// row. That pushed total document height past the viewport, causing the
// whole page (including the sticky brand panel) to scroll just to reveal
// the footer/terms text. Now the desktop layout is locked to exactly
// 100vh (`md:h-screen md:overflow-hidden`) and the footer lives INSIDE the
// right column, which scrolls independently if its own content (form +
// footer) is taller than the viewport. The brand panel never scrolls.
//
// Responsive (Task 4): desktop split (brand ≈44%, sticky, fixed height),
// tablet compressed band (md:, ≈220px), mobile single column — natural
// document flow, no forced height (stacking needs to scroll normally).

import React from 'react';
import { cn } from '@/lib/cn';
import { AuthBrandPanel } from './AuthBrandPanel';
import { AuthContent } from './AuthContent';
import { AuthFooter } from './AuthFooter';

interface SplitAuthenticationShellProps {
  /** Brand region rendered in the left panel. */
  brand?: React.ReactNode;
  /** Optional footer strip — now rendered inside the scrollable right column. */
  footer?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

export function SplitAuthenticationShell({
  brand,
  footer,
  className,
  children,
}: SplitAuthenticationShellProps) {
  return (
    <div className={cn('flex w-full flex-col md:h-screen md:flex-row md:overflow-hidden', className)}>
      <AuthBrandPanel
        className="shrink-0 md:sticky md:top-0 md:h-screen md:w-[220px] lg:sticky lg:top-0 lg:h-screen lg:w-[44%]"
      >
        {brand}
      </AuthBrandPanel>

      {/* Right column owns its own scroll on desktop, so the brand panel
          never moves and the page itself never grows past 100vh. */}
      <div className="flex min-w-0 flex-1 flex-col md:h-screen md:overflow-y-auto">
        <AuthContent className="flex-1">{children}</AuthContent>
        {footer != null && <AuthFooter className="shrink-0">{footer}</AuthFooter>}
      </div>
    </div>
  );
}