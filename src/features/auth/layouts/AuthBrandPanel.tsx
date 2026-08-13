'use client';
// src/features/auth/layouts/AuthBrandPanel.tsx
// The enterprise brand panel of the split frame (AU-3 §3.5, AU-4 §4.6).
// Pentoolkit branding: Shield mark + wordmark, one static promise line,
// and a subtle decorative background (indigo glow + faint dot grid).
// No carousel, no rotating messages, no animated demo — calm and
// professional. Theme-aware (tokens only): navy in dark, slate in light.
//
// Responsive collapse (Task 4): full column on desktop (lg:), compressed
// stacked band on tablet (md:), compact horizontal header on mobile.

import React from 'react';
import { cn } from '@/lib/cn';
import { Shield } from 'lucide-react';
import type { AuthLayoutSurfaceProps } from '../types';
import '../styles/auth-layout.css';

export function AuthBrandPanel({ className, children }: AuthLayoutSurfaceProps) {
  return (
    <div
      className={cn(
        'relative flex w-full flex-col overflow-hidden bg-[var(--bg-secondary)]',
        'px-6 py-5 md:justify-center md:p-6 lg:justify-center lg:px-10 lg:py-10',
        className,
      )}
    >
      {/* Subtle decorative background — static, token-only, never interactive.
          Content is `relative` and later in DOM order, so it stacks above
          these layers without any explicit z-index. */}
      <div aria-hidden="true" className="auth-brand-glow pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="auth-brand-glow--bottom pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="auth-brand-grid pointer-events-none absolute inset-0 opacity-40" />

      {/* Brand content — row header (mobile) → stacked band (tablet) → column (desktop). */}
      <div className="relative flex w-full items-center gap-3 md:flex-col md:items-center md:gap-5 lg:items-start lg:gap-8">
        <div className="flex shrink-0 items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-accent">
            <Shield size={22} aria-hidden="true" className="text-accent-foreground" />
          </div>
          <span className="text-lg font-bold tracking-tight text-foreground">Pentoolkit</span>
        </div>

        <div className="hidden lg:block lg:w-full lg:max-w-xs">
          <p className="m-0 text-[var(--text-md)] leading-relaxed text-secondary-foreground">
            Professional security scanning for modern teams. Every scan tells you
            what was found, why it matters, and how to fix it.
          </p>
        </div>

        {children}
      </div>
    </div>
  );
}
