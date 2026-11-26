'use client';
// Path: src/features/scheduled-scans/components/AddScheduleButton.tsx
// Shared "Add Schedule" button for Individual Target, Group Target and Global Scans pages.
// Navigates to the existing Create Schedule page (no modal). `pulse` plays a one-off highlight.

import { useState } from 'react';
import Link from 'next/link';
import { CalendarClock } from 'lucide-react';

export type AddScheduleSize = 'sm' | 'md';

const SIZES: Record<AddScheduleSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-11 px-4 text-[13px] rounded-xl gap-2',
};

/** Query string for the Create Schedule page. Values are encoded; ids never reach the DOM unescaped. */
export function buildAddScheduleHref(scope: { kind: 'global' } | { kind: 'target'; host: string; id: string } | { kind: 'group'; id: string }): string {
  const base = '/dashboard/scheduled-scans/new';
  // `from` lets the form return to this target's page instead of the global Scheduled list.
  if (scope.kind === 'target') return `${base}?target=${encodeURIComponent(scope.host)}&from=${encodeURIComponent(scope.id)}`;
  if (scope.kind === 'group') return `${base}?group=${encodeURIComponent(scope.id)}`;
  return base;
}

interface Props {
  href: string;
  pulse?: boolean;
  size?: AddScheduleSize;
  className?: string;
}

export function AddScheduleButton({ href, pulse = false, size = 'sm', className = '' }: Props) {
  const [clicked, setClicked] = useState(false);
  const isPulsing = pulse && !clicked;

  return (
    <Link
      href={href}
      onClick={() => setClicked(true)}
      title="Add a recurring scheduled scan"
      data-nudge={isPulsing ? 'true' : undefined}
      className={`ptk-add-schedule relative inline-flex items-center justify-center font-semibold whitespace-nowrap no-underline cursor-pointer border ${
        isPulsing
          ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] shadow-sm'
          : 'border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] shadow-2xs'
      } transition-colors ${SIZES[size]} ${className}`}
    >
      <CalendarClock size={size === 'md' ? 15 : 13} strokeWidth={2.2} aria-hidden="true" className="text-[var(--accent-primary)]" />
      <span>Add Schedule</span>
      {isPulsing && (
        <span className="relative flex h-2 w-2 ml-0.5" aria-hidden="true">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-primary)] opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--accent-primary)]" />
        </span>
      )}
    </Link>
  );
}
