'use client';
// src/features/dashboard/components/DashCard.tsx
// Shared dashboard surface — one card vocabulary for every section.
// Tailwind utilities + FI-1 tokens via the @theme bridge (bg-card,
// border-border, text-muted-foreground). Optional hover elevation uses
// motion-safe so reduced-motion users get no movement.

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
  /** Apply the hover-lift treatment (for interactive/quick-scan cards). */
  hover?: boolean;
  children: ReactNode;
}

export function DashCard({
  title,
  subtitle,
  actions,
  className,
  bodyClassName,
  as: Heading = 'h2',
  hover = false,
  children,
}: DashCardProps) {
  const hasHeader = Boolean(title || subtitle || actions);

  return (
    <section
      className={cn(
        'min-w-0 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden',
        hover &&
          'transition-[transform,box-shadow,border-color] duration-200 ease-out motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-[var(--border-strong)] motion-safe:hover:shadow-md',
        className,
      )}
    >
      {hasHeader && (
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3 bg-[var(--bg-elevated)]/40">
          <div className="min-w-0">
            {title && <Heading className="text-sm font-bold text-[var(--text-primary)] m-0 truncate">{title}</Heading>}
            {subtitle && <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0 truncate" title={subtitle}>{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={cn('p-5', bodyClassName)}>{children}</div>
    </section>
  );
}
