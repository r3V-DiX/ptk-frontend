'use client';
// src/features/dashboard/components/QuickActions.tsx
// FI-3.6 Section 2 — Quick Actions. Five app-launcher cards with real,
// dashboard-scoped keyboard shortcuts (N / I / R). Stronger icon presence
// (18px on 40px chips), clear label + caption, a corner kbd badge that
// teaches each shortcut, and a hover that fills the icon chip and slides
// the "Open →" affordance. Motion-safe hover + entrance; no new fetches.

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Play, Upload, FileText, UserPlus, Building2, ArrowRight } from 'lucide-react';
import { useShortcut, useKeyboardScope } from '@/lib/keyboard';

interface Action {
  label: string;
  description: string;
  href: string;
  icon: typeof Play;
  /** Bare-key shortcut — registered only when present. */
  shortcut?: string;
}

const ACTIONS: Action[] = [
  { label: 'Start Scan',     description: 'Run a new security scan', href: '/dashboard/scans/new',   icon: Play,      shortcut: 'n' },
  { label: 'Import Targets', description: 'Bulk-add assets',         href: '/dashboard/targets',     icon: Upload,    shortcut: 'i' },
  { label: 'Generate Report', description: 'Create a PDF report',    href: '/dashboard/reports',     icon: FileText,  shortcut: 'r' },
  { label: 'Invite Member',  description: 'Add a teammate',          href: '/dashboard/org-settings', icon: UserPlus },
  { label: 'New Workspace',  description: 'Organize your work',      href: '/dashboard/org-settings', icon: Building2 },
];

export function QuickActions() {
  const router = useRouter();
  useKeyboardScope('dashboard');

  useShortcut('n', () => router.push('/dashboard/scans/new'), { scope: 'dashboard' });
  useShortcut('i', () => router.push('/dashboard/targets'),   { scope: 'dashboard' });
  useShortcut('r', () => router.push('/dashboard/reports'),   { scope: 'dashboard' });

  return (
    <section aria-labelledby="quick-actions-title" className="min-w-0 rounded-lg border border-border bg-card shadow-card motion-safe:animate-[ptk-slide-up_350ms_ease-out_both] [animation-delay:40ms]">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-5 py-3.5">
        <h2 id="quick-actions-title" className="dash-card-title">Quick actions</h2>
        <span className="dash-caption">
          Press <kbd className="ptk-kbd">N</kbd> to start a scan
        </span>
      </div>

      <ul className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 xl:grid-cols-5">
        {ACTIONS.map(({ label, description, href, icon: Icon, shortcut }) => (
          <li key={label}>
            <Link
              href={href}
              className="group flex h-full flex-col rounded-lg border border-border bg-card p-4 no-underline transition-[transform,box-shadow,border-color] duration-200 ease-out motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-[var(--accent-border)] motion-safe:hover:shadow-lg motion-safe:active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <div className="flex w-full items-start justify-between">
                <span className="flex size-10 items-center justify-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] transition-colors duration-200 ease-out group-hover:bg-[var(--accent-primary)] group-hover:text-[var(--text-inverse)]">
                  <Icon size={18} strokeWidth={2} />
                </span>
                {shortcut && (
                  <kbd className="ptk-kbd opacity-60 transition-opacity group-hover:opacity-100">{shortcut.toUpperCase()}</kbd>
                )}
              </div>

              <span className="mt-3 text-sm font-semibold text-foreground">{label}</span>
              <span className="mt-0.5 text-xs leading-snug text-muted-foreground">{description}</span>

              <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-medium text-[var(--accent-primary)]">
                Open
                <ArrowRight size={12} strokeWidth={2} className="transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
