'use client';
// src/features/dashboard/components/DashBits.tsx
// Tiny shared bits used by several dashboard sections: the "view all"
// link, the empty-state block, a severity badge, and the inline widget
// status (loading / unavailable). Token-driven via Tailwind + FI-1 vars.

import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';

// ─── MoreLink — "View all →" header action ─────────────────────────────────

export function MoreLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      className="group/ml inline-flex items-center gap-0.5 whitespace-nowrap text-xs font-medium text-[var(--accent-primary)] transition-opacity hover:underline"
    >
      {label}
      <ChevronRight
        aria-hidden="true"
        size={12}
        strokeWidth={2}
        className="transition-transform duration-150 ease-out group-hover/ml:translate-x-0.5"
      />
    </a>
  );
}

// ─── Severity badge ─────────────────────────────────────────────────────────

const SEV_MAP: Record<string, { text: string; bg: string; border: string }> = {
  critical: { text: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)' },
  high:     { text: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',     border: 'var(--sev-high-border)' },
  medium:   { text: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',   border: 'var(--sev-medium-border)' },
  low:      { text: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',      border: 'var(--sev-low-border)' },
  info:     { text: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',     border: 'var(--sev-info-border)' },
};

export function SevBadge({ severity, className }: { severity: string; className?: string }) {
  const cfg = SEV_MAP[severity?.toLowerCase()] ?? SEV_MAP.info;
  return (
    <span
      className={cn(
        'inline-flex items-center rounded px-1.5 py-0.5 text-xs font-bold uppercase tracking-[0.05em]',
        className,
      )}
      style={{ color: cfg.text, backgroundColor: cfg.bg, border: `1px solid ${cfg.border}` }}
    >
      {severity}
    </span>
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
      <div className="flex size-11 items-center justify-center rounded-md border border-border bg-[var(--bg-elevated)] text-muted-foreground">
        {icon}
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {description && <p className="mt-0 max-w-[300px] text-xs leading-relaxed text-muted-foreground">{description}</p>}
      {ctaLabel && ctaHref && (
        <a
          href={ctaHref}
          className="mt-1 inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-inverse)] no-underline"
        >
          {ctaLabel}
        </a>
      )}
    </div>
  );
}

// ─── Widget inline status (self-fetching widgets) ───────────────────────────

export function WidgetState({ loading, message }: { loading: boolean; message?: string }) {
  return (
    <div className="flex items-center gap-2 px-4 py-4 text-xs text-muted-foreground">
      {loading && <span className="size-3 rounded-full border-[1.5px] border-[var(--accent-primary)] border-t-transparent animate-[ptk-spin_0.7s_linear_infinite]" />}
      {message}
    </div>
  );
}
