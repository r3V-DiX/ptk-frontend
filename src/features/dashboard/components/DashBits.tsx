'use client';
// src/features/dashboard/components/DashBits.tsx
// Tiny shared bits used by several dashboard sections: the "view all"
// link, the empty-state block, and the inline widget status
// (loading / unavailable). Token-driven via Tailwind + theme vars.

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/cn';

// ─── MoreLink — "View all →" header action ─────────────────────────────────

export function MoreLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="db-lnk inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-[var(--text-muted)] no-underline hover:text-[var(--accent-primary)]"
    >
      {label}
      <ArrowRight aria-hidden="true" size={13} strokeWidth={2} className="db-arr" />
    </Link>
  );
}

// ─── Empty state ────────────────────────────────────────────────────────────

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: string;
  ctaLabel?: string;
  ctaHref?: string;
  className?: string;
}

export function EmptyState({ icon, title, description, ctaLabel, ctaHref, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2.5 px-5 py-9 text-center', className)}>
      <div className="flex size-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
        {icon}
      </div>
      <p className="m-0 text-sm font-semibold text-[var(--text-primary)]">{title}</p>
      {description && <p className="m-0 max-w-[300px] text-xs leading-relaxed text-[var(--text-muted)]">{description}</p>}
      {ctaLabel && ctaHref && (
        <Link
          href={ctaHref}
          className="db-btn mt-1 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-inverse)] no-underline"
        >
          {ctaLabel}
        </Link>
      )}
    </div>
  );
}

// ─── Widget inline status (self-fetching widgets) ───────────────────────────

export function WidgetState({ loading, message }: { loading: boolean; message?: string }) {
  return (
    <div className="flex items-center gap-2 px-4 py-4 text-xs text-[var(--text-muted)]">
      {loading && <span className="size-3 rounded-full border-[1.5px] border-[var(--accent-primary)] border-t-transparent animate-[ptk-spin_0.7s_linear_infinite]" />}
      {message}
    </div>
  );
}
