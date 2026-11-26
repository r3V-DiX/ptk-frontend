'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { Building2, Check, ChevronDown, ChevronRight, CreditCard, ExternalLink, Headphones, Home, LogOut, Settings, ShieldCheck, User, type LucideIcon } from 'lucide-react';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { OrgAvatar } from '@/components/ui/ptk/OrgAvatar';
import { useWebSocket } from '@/contexts/websocket-context';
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
  'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-sans font-semibold tracking-[-0.01em] text-left no-underline cursor-pointer transition-colors duration-150 ' +
  'hover:bg-[var(--bg-elevated)] focus-visible:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--focus-ring)]';

const ITEM_TONE: Partial<Record<ProfileMenuItemId, string>> = {
  'sign-out': 'font-semibold text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical-bg)]',
};

const ITEM_DEFAULT_TONE = 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]';

export interface ProfileMenuProps {
  fullName:        string;
  initials:        string;
  avatarUrl?:      string | null;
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
  fullName, initials, avatarUrl, email, roleLabel, orgBadge, isPlatformAdmin, onCreateOrg, onSignOut,
}: ProfileMenuProps) {
  const { orgs, activeOrg, switchOrg } = useOrgs();
  const { isPersonalContext } = usePersonalContext();
  const { isConnected, status, state } = useWebSocket();
  const isPersonalActive = isPersonalContext || !activeOrg;

  const isReconnecting = status === 'reconnecting';
  const statusRingClass = isConnected
    ? 'ring-2 ring-emerald-500'
    : isReconnecting
    ? 'ring-2 ring-amber-400 animate-pulse'
    : 'ring-2 ring-red-500';
  const statusDotClass = isConnected
    ? 'bg-emerald-500 animate-pulse'
    : isReconnecting
    ? 'bg-amber-400 animate-pulse'
    : 'bg-red-500';
  const statusTitle = isConnected
    ? `Live telemetry connected${typeof state.latencyMs === 'number' ? ` (${state.latencyMs}ms)` : ''}`
    : isReconnecting
    ? `Syncing / reconnecting (attempt ${state.reconnectAttempts})...`
    : 'Telemetry offline';

  const [open, setOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  useEffect(() => { setImgError(false); }, [avatarUrl]);
  const showAvatarImg = Boolean(avatarUrl && !imgError);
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
        title={statusTitle}
        className="tn-me tn-chip"
      >
        <div className="relative">
          <div className="tn-me__av overflow-hidden" aria-hidden="true">
            {showAvatarImg ? (
              <img
                src={avatarUrl!}
                alt={fullName || 'User avatar'}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              initials
            )}
          </div>
          <span
            className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ${statusDotClass} ring-2 ring-[var(--bg-card)]`}
            aria-hidden="true"
          />
        </div>
        <div className="hidden xl:flex flex-col text-left min-w-0">
          <span className="text-[13px] font-sans font-semibold tracking-[-0.01em] text-[var(--text-primary)] leading-tight truncate max-w-[130px]">
            {fullName || 'Operator'}
          </span>
          <span className="hidden 2xl:block text-[10px] font-medium text-[var(--text-muted)] leading-tight">
            {roleLabel}
          </span>
        </div>
        <ChevronDown size={12} className="tn-me__chev text-[var(--text-muted)] hidden sm:block" aria-hidden="true" />
      </button>

      {open && (
        <div className="tn-menu tn-menu--md tn-anim min-w-[310px] space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 font-sans shadow-xl">
          {/* Identity header — informational, outside the menu role */}
          <div className="relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 flex items-center gap-3.5">
            <div className="relative flex-shrink-0">
              <div className="w-12 h-12 rounded-full overflow-hidden bg-[var(--accent-primary)] text-[var(--text-inverse)] flex items-center justify-center font-bold text-sm shadow-sm">
                {showAvatarImg ? (
                  <img
                    src={avatarUrl!}
                    alt={fullName || 'User avatar'}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ${statusDotClass} ring-2 ring-[var(--bg-elevated)]`} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1 pr-6">
              <p className="text-sm font-bold text-[var(--text-primary)] m-0 truncate">
                {fullName || 'Operator'}
              </p>
              <p className="text-xs text-[var(--text-muted)] m-0 truncate font-sans">
                {email}
              </p>
              <div className="mt-1.5 flex items-center">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                  isConnected
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : isReconnecting
                    ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                    : 'bg-red-500/10 text-red-600 dark:text-red-400'
                }`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${statusDotClass}`} aria-hidden="true" />
                  <span>{isConnected ? 'Live' : isReconnecting ? 'Syncing' : 'Offline'}</span>
                </span>
              </div>
            </div>
            <Link
              href="/dashboard/profile"
              onClick={() => setOpen(false)}
              aria-label="Open profile"
              className="absolute top-3 right-3 inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-default)] transition-colors"
            >
              <ExternalLink size={13} />
            </Link>
          </div>

          {orgs.length > 0 && (
            <div className="border-b border-[var(--border-subtle)] pb-2.5 pt-1 space-y-1.5">
              <p className="px-2 text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Switch Workspace
              </p>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  void switchOrg(null);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                  isPersonalActive
                    ? 'border-l-[3px] border-l-[var(--accent-primary)] bg-[var(--accent-subtle)]'
                    : 'hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                  isPersonalActive
                    ? 'border-[var(--accent-border)] bg-[var(--bg-card)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)]'
                }`}>
                  <Home size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold text-[var(--text-primary)]">
                    Personal Workspace
                  </span>
                  <span className="block truncate text-[11px] text-[var(--text-muted)]">
                    Your personal space for security operations
                  </span>
                </span>
                {isPersonalActive ? (
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--text-inverse)]">
                    <Check size={12} strokeWidth={2.5} />
                  </span>
                ) : (
                  <span className="h-5 w-5 shrink-0 rounded-full border border-[var(--border-default)]" />
                )}
              </button>
              {orgs.map((org) => {
                const isSelected = !isPersonalActive && activeOrg?.id === org.id;
                const displayOrgName = org.name.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
                return (
                  <button
                    key={org.id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      void switchOrg(org.id, { name: org.name, logoUrl: org.logo_url ?? null });
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                      isSelected
                        ? 'border-l-[3px] border-l-[var(--accent-primary)] bg-[var(--accent-subtle)]'
                        : 'hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <OrgAvatar name={org.name} logoUrl={org.logo_url} size={32} showDot={false} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-[var(--text-primary)]">
                        {displayOrgName}
                      </span>
                      <span className="block truncate text-[11px] text-[var(--text-muted)]">
                        Organization workspace
                      </span>
                    </span>
                    {isSelected ? (
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--text-inverse)]">
                        <Check size={12} strokeWidth={2.5} />
                      </span>
                    ) : (
                      <span className="h-5 w-5 shrink-0 rounded-full border border-[var(--border-default)]" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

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
                    className={`${className}${entry.id === 'sign-out' ? ' rounded-xl bg-red-500/10 hover:bg-red-500/15 font-semibold mt-1' : ''}`}
                    onClick={() => setOpen(false)}
                  >
                    {content}
                    <ChevronRight size={14} className="ml-auto text-[var(--text-muted)]" aria-hidden="true" />
                  </Link>
                );
              }
              return (
                <button
                  key={entry.id}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  className={`${className}${entry.id === 'sign-out' ? ' rounded-xl bg-red-500/10 hover:bg-red-500/15 font-semibold mt-1' : ''}`}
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
