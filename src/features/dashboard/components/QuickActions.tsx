'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Play,
  Upload,
  FileText,
  UserPlus,
  Building2,
  ArrowRight,
  type LucideIcon,
} from 'lucide-react';
import { useShortcut, useKeyboardScope } from '@/lib/keyboard';

interface Action {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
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
    <section aria-labelledby="quick-actions-title" className="min-w-0 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-5 py-3 bg-[var(--bg-elevated)]/40">
        <h2 id="quick-actions-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
          Quick Actions
        </h2>
        <span className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 font-medium">
          Press <kbd className="rounded-md border border-[var(--border-default)] bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--text-secondary)] shadow-2xs">N</kbd> to start a scan
        </span>
      </div>

      <ul className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 xl:grid-cols-5 list-none m-0">
        {ACTIONS.map(({ label, description, href, icon: IconComponent, shortcut }) => (
          <li key={label}>
            <Link
              href={href}
              className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 no-underline transition-all duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] hover:shadow-2xs"
            >
              <div>
                <div className="flex w-full items-start justify-between">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] shadow-2xs transition-transform duration-150 group-hover:scale-105">
                    <IconComponent size={15} strokeWidth={2.2} />
                  </span>
                  {shortcut && (
                    <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--text-muted)] transition-colors group-hover:text-[var(--text-primary)]">
                      {shortcut.toUpperCase()}
                    </kbd>
                  )}
                </div>

                <div className="mt-3">
                  <span className="text-xs font-bold text-[var(--text-primary)] block">{label}</span>
                  <span className="mt-0.5 text-[11px] leading-snug text-[var(--text-muted)] block">{description}</span>
                </div>
              </div>

              <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent-primary)] group-hover:underline">
                <span>Open</span>
                <ArrowRight size={11} strokeWidth={2.5} className="transition-transform duration-150 group-hover:translate-x-0.5" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
