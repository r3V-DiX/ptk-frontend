'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { Building2, ChevronDown, CreditCard, LogOut, Settings, ShieldCheck, User, type LucideIcon } from 'lucide-react';
import { getProfileMenu, type ProfileMenuItemId } from './nav-config';

// ─── ProfileMenu ──────────────────────────────────────────────────────────────
// Top-right user menu, rendered from PROFILE_MENU (nav-config.ts). Follows the
// WAI-ARIA menu-button pattern: aria-haspopup/aria-expanded trigger, arrow-key
// roving focus, Home/End, Escape and outside click close, focus returns to the
// trigger. Admin Portal is only part of the markup for platform admins; the
// route itself is still guarded server-side and by its own route guard.

const ITEM_ICONS: Record<ProfileMenuItemId, LucideIcon> = {
  'profile':      User,
  'settings':     Settings,
  'billing':      CreditCard,
  'admin-portal': ShieldCheck,
  'create-org':   Building2,
  'sign-out':     LogOut,
};

const ITEM_BASE =
  'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-left no-underline cursor-pointer transition-colors duration-150 ' +
  'hover:bg-[var(--bg-elevated)] focus-visible:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--focus-ring)]';

const ITEM_TONE: Partial<Record<ProfileMenuItemId, string>> = {
  'create-org': 'text-[var(--accent-primary-text)]',
  'sign-out':   'font-semibold text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical-bg)]',
};

const ITEM_DEFAULT_TONE = 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]';

export interface ProfileMenuProps {
  fullName:        string;
  initials:        string;
  email:           string;
  /** Subtitle under the name in the trigger, e.g. "Platform Admin". */
  roleLabel:       string;
  /** Active organization badge; null renders the personal-workspace badge. */
  orgBadge:        { role: string; name: string } | null;
  isPlatformAdmin: boolean;
  onCreateOrg:     () => void;
  onSignOut:       () => void;
}

export function ProfileMenu({
  fullName, initials, email, roleLabel, orgBadge, isPlatformAdmin, onCreateOrg, onSignOut,
}: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const wrapRef    = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef    = useRef<HTMLDivElement>(null);
  const initialFocus = useRef<'first' | 'last'>('first');
  const menuId     = useId();
  const triggerId  = `${menuId}-trigger`;

  const entries = getProfileMenu(isPlatformAdmin);

  const getItems = () =>
    Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  // Outside click / Escape while open.
  useEffect(() => {
    if (!open) return;
    const onMouse = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(true);
    };
    document.addEventListener('mousedown', onMouse);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onMouse);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);

  // Move focus into the menu each time it opens.
  useEffect(() => {
    if (!open) return;
    const items = getItems();
    (initialFocus.current === 'last' ? items[items.length - 1] : items[0])?.focus();
  }, [open]);

  const onTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    initialFocus.current = e.key === 'ArrowUp' ? 'last' : 'first';
    setOpen(true);
  };

  const onMenuKeyDown = (e: React.KeyboardEvent) => {
    const items = getItems();
    const index = items.indexOf(document.activeElement as HTMLElement);
    let next: number | null = null;
    if (e.key === 'ArrowDown') next = (index + 1) % items.length;
    else if (e.key === 'ArrowUp') next = (index - 1 + items.length) % items.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    else if (e.key === 'Tab') { setOpen(false); return; }
    if (next === null) return;
    e.preventDefault();
    items[next]?.focus();
  };

  const runAction = (action: () => void) => {
    close(true);
    action();
  };

  return (
    <div ref={wrapRef} className="relative flex-shrink-0">
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        onClick={() => { initialFocus.current = 'first'; setOpen((v) => !v); }}
        onKeyDown={onTriggerKeyDown}
        aria-label="User profile menu"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        className="flex items-center gap-1.5 sm:gap-2.5 p-1 sm:pr-2.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--border-strong)] transition-colors duration-150 cursor-pointer shadow-2xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
      >
        <div className="w-7.5 h-7.5 rounded-lg bg-[var(--accent-primary)] text-[var(--text-inverse)] flex items-center justify-center font-bold text-xs shadow-2xs">
          {initials}
        </div>
        <div className="hidden xl:flex flex-col text-left">
          <span className="text-xs font-bold text-[var(--text-primary)] leading-tight truncate max-w-[130px]">
            {fullName || 'Operator'}
          </span>
          <span className="text-[10px] font-medium text-[var(--text-muted)] leading-tight">
            {roleLabel}
          </span>
        </div>
        <ChevronDown size={12} className="text-[var(--text-muted)]" aria-hidden="true" />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-24px)] rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl p-2 z-50 space-y-1">
          {/* Identity header — informational, outside the menu role */}
          <div className="p-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] rounded-xl flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary)] text-[var(--text-inverse)] flex items-center justify-center font-bold text-xs flex-shrink-0 shadow-2xs mt-0.5">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[var(--text-primary)] m-0 truncate">
                {fullName || 'Operator'}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] m-0 truncate font-mono">
                {email}
              </p>
              <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                {orgBadge ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[10px] font-bold text-[var(--accent-primary-text)] truncate max-w-[170px]">
                    <span>{orgBadge.role}</span>
                    <span className="text-[var(--text-muted)]">•</span>
                    <span className="truncate text-[var(--text-secondary)]">{orgBadge.name}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-default)] text-[10px] font-medium text-[var(--text-muted)]">
                    <span>Personal Workspace</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-labelledby={triggerId}
            onKeyDown={onMenuKeyDown}
            className="space-y-0.5 pt-1"
          >
            {entries.map((entry, i) => {
              if (entry.kind === 'divider') {
                return <div key={`divider-${i}`} role="separator" className="my-1 border-t border-[var(--border-subtle)]" />;
              }
              const Icon = ITEM_ICONS[entry.id];
              const className = `${ITEM_BASE} ${ITEM_TONE[entry.id] ?? ITEM_DEFAULT_TONE}`;
              const content = (
                <>
                  <Icon size={14} className={ITEM_TONE[entry.id] ? undefined : 'text-[var(--text-muted)]'} aria-hidden="true" />
                  <span>{entry.label}</span>
                </>
              );
              if (entry.kind === 'link') {
                return (
                  <Link
                    key={entry.id}
                    href={entry.href}
                    role="menuitem"
                    tabIndex={-1}
                    className={className}
                    onClick={() => setOpen(false)}
                  >
                    {content}
                  </Link>
                );
              }
              return (
                <button
                  key={entry.id}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  className={className}
                  onClick={() => runAction(entry.id === 'create-org' ? onCreateOrg : onSignOut)}
                >
                  {content}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
