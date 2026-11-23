'use client';
// src/features/dashboard/components/DashCard.tsx
// Shared dashboard surface — one card vocabulary for every section.
// Lift/glow hover and the scroll-reveal entrance live in dashboard.css
// (.db-card, .db-rv); CursorGlowGrid plays the reveal.

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface DashCardProps {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Section heading level; defaults to h2 so the page has a real outline. */
  as?: 'h2' | 'h3';
  children: ReactNode;
}

export function DashCard({
  title,
  subtitle,
  actions,
  className,
  bodyClassName,
  as: Heading = 'h2',
  children,
}: DashCardProps) {
  const hasHeader = Boolean(title || subtitle || actions);

  return (
    <section
      className={cn('db-card db-rv flex flex-col p-5 sm:p-[22px]', className)}
    >
      {hasHeader && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <Heading className="m-0 truncate text-sm font-semibold tracking-tight text-[var(--text-primary)]">{title}</Heading>}
            {subtitle && <p className="m-0 mt-0.5 truncate text-xs text-[var(--text-muted)]" title={subtitle}>{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={cn('flex min-w-0 flex-1 flex-col', bodyClassName)}>{children}</div>
    </section>
  );
}
