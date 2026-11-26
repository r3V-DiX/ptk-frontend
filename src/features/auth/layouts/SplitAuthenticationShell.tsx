'use client';

import React from 'react';
import { cn } from '@/lib/cn';
import { AuthBrandPanel } from './AuthBrandPanel';
import { AuthContent } from './AuthContent';
import { AuthFooter } from './AuthFooter';

interface SplitAuthenticationShellProps {
  /** Brand region rendered in the left panel. */
  brand?: React.ReactNode;
  /** Optional footer strip — rendered inside the scrollable right column. */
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
        className="hidden md:flex shrink-0 md:sticky md:top-0 md:h-screen md:w-[46%] lg:w-[48%] xl:w-[46%] border-r border-slate-800/80"
      >
        {brand}
      </AuthBrandPanel>

      {/* Right column owns its own scroll on desktop, with clean dot matrix background */}
      <div className="auth-dot-matrix flex min-w-0 flex-1 flex-col min-h-screen md:min-h-0 md:h-screen md:overflow-y-auto relative">
        {/* Mobile-only brand header */}
        <div className="md:hidden flex items-center justify-center pt-6 pb-1">
          <img
            src="/logo.svg"
            alt="Pentoolkit"
            className="h-8 w-auto object-contain select-none"
          />
        </div>
        <AuthContent className="flex-1">{children}</AuthContent>
        {footer != null && <AuthFooter className="shrink-0">{footer}</AuthFooter>}
      </div>
    </div>
  );
}

export default SplitAuthenticationShell;
