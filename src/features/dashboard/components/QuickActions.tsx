'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Play,
  UploadSimple,
  FileText,
  UserPlus,
  Building,
  ArrowRight,
  type Icon,
} from '@phosphor-icons/react';
import { useShortcut, useKeyboardScope } from '@/lib/keyboard';

interface Action {
  label: string;
  description: string;
  href: string;
  icon: Icon;
  shortcut?: string;
}

const ACTIONS: Action[] = [
  { label: 'Start Scan',     description: 'Run a new security scan', href: '/dashboard/scans/new',   icon: Play,         shortcut: 'n' },
  { label: 'Import Targets', description: 'Bulk-add assets',         href: '/dashboard/targets',     icon: UploadSimple, shortcut: 'i' },
  { label: 'Generate Report', description: 'Create a PDF report',    href: '/dashboard/reports',     icon: FileText,     shortcut: 'r' },
  { label: 'Invite Member',  description: 'Add a teammate',          href: '/dashboard/org-settings', icon: UserPlus },
  { label: 'New Workspace',  description: 'Organize your work',      href: '/dashboard/org-settings', icon: Building },
];

export function QuickActions() {
  const router = useRouter();
  useKeyboardScope('dashboard');

  useShortcut('n', () => router.push('/dashboard/scans/new'), { scope: 'dashboard' });
  useShortcut('i', () => router.push('/dashboard/targets'),   { scope: 'dashboard' });
  useShortcut('r', () => router.push('/dashboard/reports'),   { scope: 'dashboard' });

  return (
    <section aria-labelledby="quick-actions-title" className="min-w-0 rounded-lg border border-border bg-card shadow-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-5 py-3">
        <h2 id="quick-actions-title" className="text-sm font-semibold tracking-tight text-text-primary">Quick actions</h2>
        <span className="text-xs text-text-muted">
          Press <kbd className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-text-secondary">N</kbd> to start a scan
        </span>
      </div>

      <ul className="grid grid-cols-2 gap-3.5 p-4 sm:grid-cols-3 xl:grid-cols-5">
        {ACTIONS.map(({ label, description, href, icon: IconComponent, shortcut }) => (
          <li key={label}>
            <Link
              href={href}
              className="group flex h-full flex-col rounded-lg border border-border bg-surface-1 p-3.5 no-underline transition-all duration-150 hover:border-[var(--border-strong)] hover:bg-surface-2 hover:shadow-sm"
            >
              <div className="flex w-full items-start justify-between">
                <span className="flex size-9 items-center justify-center rounded-md bg-primary/10 text-primary transition-transform duration-150 group-hover:scale-105">
                  <IconComponent size={16} weight="regular" />
                </span>
                {shortcut && (
                  <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] font-semibold text-text-muted transition-colors group-hover:text-text-primary">
                    {shortcut.toUpperCase()}
                  </kbd>
                )}
              </div>

              <span className="mt-3 text-xs font-semibold text-text-primary">{label}</span>
              <span className="mt-0.5 text-[11px] leading-snug text-text-muted">{description}</span>

              <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-medium text-primary">
                <span>Open</span>
                <ArrowRight size={12} weight="bold" className="transition-transform duration-150 group-hover:translate-x-0.5" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
