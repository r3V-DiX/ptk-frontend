'use client';

import { useState, useRef, useEffect, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { Search, Plus } from 'lucide-react';

import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';
import { useNotificationContext } from '@/contexts/notification-context';
import { useWebSocket } from '@/contexts/websocket-context';
import { useShellStore } from '@/lib/store/shellStore';
import { ACTION_ITEMS } from '@/lib/shell/palette-items';
import ThemeToggle from '@/components/ui/ThemeToggle';
import NotificationBell from '@/components/ui/NotificationBell';
import { LogoutConfirmModal } from '@/components/ui/GlobalModals';
import { OrgSwitcher } from '@/components/shell/OrgSwitcher';
import { AskCopilotNav } from '@/components/shell/AskCopilotNav';
import { CreateOrgModal } from '@/components/shell/CreateOrgModal';
import { ProfileMenu } from './ProfileMenu';

// ─── SessionStatus ─────────────────────────────────────────────────────────────
// Feeds off the shared WebSocket telemetry connection (single instance) — the
// status reflects live connectivity, reconnection with backoff, or offline fallback.

function SessionStatus() {
  const { isConnected, status, state } = useWebSocket();
  const isReconnecting = status === 'reconnecting';
  const isAuthError = status === 'auth_error';

  const label = isConnected
    ? 'LIVE'
    : isReconnecting
    ? 'SYNCING'
    : isAuthError
    ? 'AUTH ERR'
    : 'OFFLINE';

  const title = isConnected
    ? `Realtime security telemetry connected${typeof state.latencyMs === 'number' ? ` (${state.latencyMs}ms)` : ''}`
    : isReconnecting
    ? `Reconnecting to realtime telemetry (attempt ${state.reconnectAttempts})...`
    : isAuthError
    ? 'Authentication failed on realtime stream'
    : 'Realtime telemetry offline (REST polling active)';

  const dotColor = isConnected
    ? 'bg-[var(--status-success)] tn-live__dot--on'
    : isReconnecting
    ? 'bg-amber-400 animate-pulse'
    : isAuthError
    ? 'bg-rose-500'
    : 'bg-[var(--text-muted)]';

  return (
    <div className="tn-live" title={title}>
      <span className={`tn-live__dot ${dotColor}`} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

// Entrance stagger index consumed by .tn-in (shell-topnav.css).
const stagger = (i: number) => ({ '--i': i }) as CSSProperties;

const menuItems = (root: HTMLElement | null) =>
  Array.from(root?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

// ─── ActionCluster ────────────────────────────────────────────────────────────
// Shared surface for the icon buttons. A single highlight pill glides to the
// hovered / focused `.sh-icon-btn`.

function ActionCluster({ children }: { children: ReactNode }) {
  const clusterRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState({ x: 0, visible: false });

  const moveTo = (target: EventTarget) => {
    const btn = (target as HTMLElement).closest('.sh-icon-btn');
    if (!btn || !clusterRef.current) return;
    setPill({ x: btn.getBoundingClientRect().left - clusterRef.current.getBoundingClientRect().left, visible: true });
  };
  const hide = () => setPill((p) => ({ ...p, visible: false }));

  return (
    <div
      ref={clusterRef}
      role="group"
      aria-label="Quick tools"
      className="tn-cluster tn-in"
      style={stagger(3)}
      onMouseOver={(e) => moveTo(e.target)}
      onFocus={(e) => moveTo(e.target)}
      onMouseLeave={hide}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) hide(); }}
    >
      <span
        className="tn-hl"
        aria-hidden="true"
        style={{ transform: `translate3d(${pill.x}px,0,0)`, opacity: pill.visible ? 1 : 0 }}
      />
      {children}
    </div>
  );
}

// ─── Quick actions (New Scan, Schedule, Add Target, …) ───────────────────────

function QuickActions() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onMouse = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('mousedown', onMouse);
    document.addEventListener('keydown', onKey);
    menuItems(menuRef.current)[0]?.focus();
    return () => {
      document.removeEventListener('mousedown', onMouse);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const onMenuKeyDown = (e: ReactKeyboardEvent) => {
    const items = menuItems(menuRef.current);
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

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        className={open ? 'sh-icon-btn sh-icon-btn--active' : 'sh-icon-btn'}
        onClick={() => setOpen((v) => !v)}
        aria-label="Quick creation actions"
        aria-haspopup="menu"
        aria-expanded={open}
        title="Quick actions"
      >
        <Plus size={16} strokeWidth={2.2} />
      </button>

      {open && (
        <div
          ref={menuRef}
          className="tn-menu tn-menu--sm tn-anim space-y-0.5"
          role="menu"
          aria-label="Quick actions"
          onKeyDown={onMenuKeyDown}
        >
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-subtle)] mb-1">
            Quick Actions
          </div>
          {ACTION_ITEMS.map((item) => (
            <Link
              key={item.id}
              href={item.href ?? '#'}
              role="menuitem"
              tabIndex={-1}
              className="tn-menu-item flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors no-underline"
              onClick={() => setOpen(false)}
            >
              <span className="text-[var(--accent-primary)]">{item.icon}</span>
              <span className="flex-1 truncate">{item.label}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';

// ─── TopNavActions ────────────────────────────────────────────────────────────

export function TopNavActions() {
  const { user, isPlatformAdmin, orgRole, logout, completeLogout } = useAuth();
  const { activeOrg, switchOrg } = useOrgs();
  const { isPersonalContext } = usePersonalContext();
  const { openCommandPalette } = useShellStore();

  const [createOrgOpen, setCreateOrgOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const fullName = getFullName(user);
  const initials = fullName.trim().split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || 'U';
  const email = user?.email ?? '';

  const rawRole = activeOrg?.my_role || orgRole || '';
  const cleanOrgRole = rawRole.toLowerCase().replace(/^role_/, '').trim();
  const formattedOrgRole =
    cleanOrgRole === 'owner' ? 'Owner'
    : cleanOrgRole === 'admin' ? 'Admin'
    : cleanOrgRole === 'analyst' || cleanOrgRole === 'member' ? 'Analyst'
    : cleanOrgRole === 'viewer' ? 'Viewer'
    : 'Member';

  const role = isPlatformAdmin
    ? 'Platform Admin'
    : isPersonalContext
    ? 'Personal Account'
    : formattedOrgRole;

  const handleLogoutConfirm = async () => {
    await logout(undefined, { redirect: false });
    setLogoutModalOpen(false);
  };

  return (
    <>
      <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-2.5 flex-1 justify-end min-w-0">
        {/* ── 1. Global Command & Search Trigger ── */}
        <div className="tn-search-wrap tn-in hidden md:block" style={stagger(1)}>
          <button
            type="button"
            onClick={openCommandPalette}
            title="Global search — Ctrl K or ⌘K"
            aria-label="Open global search command palette"
            className="tn-search"
          >
            <span className="tn-search__label">
              <Search size={14} />
              <span className="truncate hidden xl:inline">Search assets, CVEs, tools...</span>
              <span className="truncate inline xl:hidden">Search...</span>
            </span>
            <span className="tn-kbd" aria-hidden="true">
              <kbd>⌘</kbd><kbd>K</kbd>
            </span>
          </button>
        </div>

        {/* ── 2. Context Switcher (Org) & Ask Copilot ── */}
        <div className="tn-in flex items-center gap-1.5 sm:gap-2 flex-shrink-0" style={stagger(2)}>
          <OrgSwitcher />
          <AskCopilotNav />
        </div>

        {/* ── 3. Utility Group (Add, Theme, Notification) ── */}
        <ActionCluster>
          <div className="hidden sm:block">
            <QuickActions />
          </div>
          <ThemeToggle />
          <NotificationBell />
        </ActionCluster>

        <div className="tn-in hidden xl:block" style={stagger(4)}>
          <SessionStatus />
        </div>

        {/* ── 4. User Profile Menu ── */}
        <div className="tn-in flex-shrink-0" style={stagger(5)}>
          <ProfileMenu
            fullName={fullName}
            initials={initials}
            email={email}
            roleLabel={role}
            orgBadge={!isPersonalContext && activeOrg ? { role: formattedOrgRole, name: activeOrg.name } : null}
            isPlatformAdmin={isPlatformAdmin}
            onCreateOrg={() => setCreateOrgOpen(true)}
            onSignOut={() => setLogoutModalOpen(true)}
          />
        </div>
      </div>

      {createOrgOpen && (
        <CreateOrgModal
          onClose={() => setCreateOrgOpen(false)}
          onCreated={async (newOrgId, newOrg) => {
            setCreateOrgOpen(false);
            await switchOrg(newOrgId, newOrg);
          }}
        />
      )}

      <LogoutConfirmModal
        open={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onLogout={handleLogoutConfirm}
        onAfterClose={() => completeLogout()}
      />
    </>
  );
}

export { SessionStatus };
