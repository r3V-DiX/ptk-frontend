'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Play,
  Upload,
  FileText,
  UserPlus,
  type LucideIcon,
} from 'lucide-react';
import { useShortcut, useKeyboardScope } from '@/lib/keyboard';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';

interface Action {
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
  shortcut?: string;
  iconBg?: string;
  activeColor?: string;
}

export function QuickActions({ className }: { className?: string }) {
  const router = useRouter();
  const { isPersonalContext } = usePersonalContext();
  useKeyboardScope('dashboard');

  useShortcut('n', () => router.push('/dashboard/scans/new'), { scope: 'dashboard' });
  useShortcut('i', () => router.push('/dashboard/targets'),   { scope: 'dashboard' });
  useShortcut('r', () => router.push('/dashboard/reports'),   { scope: 'dashboard' });

  const actions: Action[] = [
    {
      label: 'New Scan',
      description: 'Start security scan',
      href: '/dashboard/scans/new',
      icon: Play,
      shortcut: 'n',
      activeColor: 'var(--accent-primary)',
      iconBg: 'var(--accent-subtle)',
    },
    {
      label: 'Import Targets',
      description: 'Add scope assets',
      href: '/dashboard/targets',
      icon: Upload,
      shortcut: 'i',
      activeColor: '#3B82F6',
      iconBg: 'rgba(59, 130, 246, 0.12)',
    },
    {
      label: 'Security Reports',
      description: 'Export assessments',
      href: '/dashboard/reports',
      icon: FileText,
      shortcut: 'r',
      activeColor: 'var(--accent-primary)',
      iconBg: 'var(--accent-subtle)',
    },
    ...(!isPersonalContext
      ? [{
          label: 'Invite Member',
          description: 'Add team analyst',
          href: '/dashboard/org-settings',
          icon: UserPlus,
          activeColor: '#10B981',
          iconBg: 'rgba(16, 185, 129, 0.12)',
        }]
      : []),
  ];

  return (
    <section
      aria-label="Quick Actions"
      className={`@container flex flex-col justify-between rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-xs transition-all hover:border-[var(--border-strong)] ${className ?? ''}`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
            Quick Actions
          </h2>
          <span className="text-[11px] text-[var(--text-muted)] font-medium">Common operations</span>
        </div>
      </div>

      <div className={`mt-4 grid gap-2.5 h-full ${
        isPersonalContext
          ? 'grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 @[540px]:grid-cols-3'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 @[420px]:grid-cols-2'
      }`}>
        {actions.map(({ label, description, href, icon: IconComponent, shortcut, activeColor, iconBg }) => {
          const isPrimary = label === 'New Scan';
          return (
            <Link
              key={label}
              href={href}
              className={`group flex items-center justify-between rounded-xl border p-2.5 sm:p-3 no-underline transition-all active:scale-[0.98] ${
                isPrimary
                  ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)]/40 hover:bg-[var(--accent-subtle)]/70 hover:border-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 hover:bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg border shadow-2xs transition-colors"
                  style={{
                    backgroundColor: iconBg ?? 'var(--bg-elevated)',
                    color: activeColor ?? 'var(--accent-primary)',
                    borderColor: `color-mix(in srgb, ${activeColor ?? 'var(--accent-primary)'} 30%, transparent)`,
                  }}
                >
                  <IconComponent size={15} strokeWidth={2.2} />
                </span>

                <div className="min-w-0 flex-1">
                  <span className="font-bold text-xs text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors block truncate">
                    {label}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] font-medium block truncate mt-0.5">
                    {description}
                  </span>
                </div>
              </div>

              {shortcut && (
                <kbd className="shrink-0 ml-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[var(--text-muted)] group-hover:text-[var(--text-secondary)] shadow-2xs">
                  {shortcut.toUpperCase()}
                </kbd>
              )}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
