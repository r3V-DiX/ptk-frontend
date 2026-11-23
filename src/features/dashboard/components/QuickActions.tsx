'use client';
// src/features/dashboard/components/QuickActions.tsx
// Common operations with N / I / R keyboard shortcuts. The provider already
// ignores bare keys while typing in an input; the handlers additionally stay
// quiet while any modal (command palette, confirm dialog, …) is open.

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Play, Upload, FileText, UserPlus, type LucideIcon } from 'lucide-react';
import { useShortcut, useKeyboardScope } from '@/lib/keyboard';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { DashCard } from './DashCard';
import { stagger } from './dashboard-motion';

interface Action {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
  shortcut?: string;
}

const isModalOpen = () => document.querySelector('[aria-modal="true"]') !== null;

export function QuickActions({ className }: { className?: string }) {
  const router = useRouter();
  const { isPersonalContext } = usePersonalContext();
  useKeyboardScope('dashboard');

  const shortcut = (path: string) => (e: KeyboardEvent) => {
    if (isModalOpen()) return;
    e.preventDefault();
    router.push(path);
  };
  const opts = { scope: 'dashboard', preventDefault: false } as const;
  useShortcut('n', shortcut('/dashboard/scans/new'), opts);
  useShortcut('i', shortcut('/dashboard/targets'), opts);
  useShortcut('r', shortcut('/dashboard/reports'), opts);

  const actions: Action[] = [
    { label: 'New Scan', description: 'Start security scan', href: '/dashboard/scans/new', icon: Play, shortcut: 'N' },
    { label: 'Import Targets', description: 'Add scope assets', href: '/dashboard/targets', icon: Upload, shortcut: 'I' },
    { label: 'Security Reports', description: 'Export assessments', href: '/dashboard/reports', icon: FileText, shortcut: 'R' },
    ...(!isPersonalContext
      ? [{ label: 'Invite Member', description: 'Add team analyst', href: '/dashboard/org-settings', icon: UserPlus }]
      : []),
  ];

  return (
    <DashCard title="Quick actions" subtitle="Common operations" className={className} bodyClassName="justify-center">
      <div className="@container">
        <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 @md:grid-cols-2">
        {actions.map(({ label, description, href, icon: Icon, shortcut: key }, i) => (
          <li key={label} style={stagger(i)} className="db-in min-w-0">
            <Link
              href={href}
              title={key ? `${label} (${key})` : label}
              aria-keyshortcuts={key}
              className="db-row db-row-static group flex h-full items-center gap-3 rounded-xl border border-[var(--border-subtle)] p-3 no-underline hover:border-[var(--border-strong)]"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[var(--accent-subtle)] text-[var(--accent-primary)] transition-[background-color,color,transform] duration-500 [transition-timing-function:var(--db-ease)] group-hover:bg-[var(--accent-primary)] group-hover:text-[var(--text-inverse)] motion-safe:group-hover:scale-105">
                <Icon size={16} strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <b className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text-primary)]">
                  <span className="truncate">{label}</span>
                  {key ? (
                    <kbd className="hidden shrink-0 2xl:inline rounded-[5px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-px font-mono text-[10px] font-medium text-[var(--text-muted)]">{key}</kbd>
                  ) : (
                    <ArrowRight size={13} aria-hidden="true" className="db-arr shrink-0 -translate-x-1 text-[var(--text-muted)] opacity-0 transition-[opacity,transform] duration-500 group-hover:translate-x-0 group-hover:text-[var(--accent-primary)] group-hover:opacity-100" />
                  )}
                </b>
                <small className="block truncate text-xs text-[var(--text-muted)]">{description}</small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      </div>
    </DashCard>
  );
}
