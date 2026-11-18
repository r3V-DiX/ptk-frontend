'use client';

import { useState, useRef, useEffect } from 'react';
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
    ? 'bg-[var(--status-success)] animate-pulse'
    : isReconnecting
    ? 'bg-amber-400 animate-pulse'
    : isAuthError
    ? 'bg-rose-500'
    : 'bg-[var(--text-muted)]';

  return (
    <div
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[11px] font-mono text-[var(--text-secondary)] shadow-2xs cursor-default select-none transition-colors"
      title={title}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} aria-hidden="true" />
      <span className="font-bold text-[10px] uppercase tracking-wider">{label}</span>
    </div>
  );
}

// ─── Quick actions (New Scan, Schedule, Add Target, …) ───────────────────────

function QuickActions() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onMouse = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    if (open) {
      document.addEventListener('mousedown', onMouse);
      document.addEventListener('keydown', onKey);
    }
    return () => {
      document.removeEventListener('mousedown', onMouse);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        className="w-8.5 h-8.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer transition-all shadow-2xs"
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
          className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xl p-1.5 z-50 animate-fadeUp space-y-0.5"
          role="menu"
          aria-label="Quick actions"
        >
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-subtle)] mb-1">
            Quick Actions
          </div>
          {ACTION_ITEMS.map((item) => (
            <Link
              key={item.id}
              href={item.href ?? '#'}
              role="menuitem"
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors no-underline"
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
        <div className="flex-1 min-w-[120px] max-w-[180px] lg:max-w-xs xl:max-w-md ml-2 lg:ml-4 mr-1 hidden md:block">
          <button
            type="button"
            onClick={openCommandPalette}
            title="Global search — Ctrl K or ⌘K"
            aria-label="Open global search command palette"
            className="w-full flex items-center justify-between gap-2 h-8.5 px-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-card)] text-xs text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-all cursor-pointer shadow-2xs group"
          >
            <span className="flex items-center gap-2 truncate min-w-0">
              <Search size={14} className="text-[var(--text-muted)] group-hover:text-[var(--accent-primary-text)] transition-colors flex-shrink-0" />
              <span className="truncate font-normal hidden xl:inline">Search assets, CVEs, tools...</span>
              <span className="truncate font-normal inline xl:hidden">Search...</span>
            </span>
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-default)] font-mono text-[10px] font-bold text-[var(--text-muted)] flex-shrink-0 shadow-2xs">
              <kbd>⌘</kbd><kbd>K</kbd>
            </span>
          </button>
        </div>

        {/* ── 2. Context Switcher (Org) & Ask Copilot ── */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          <OrgSwitcher />
          <AskCopilotNav />
        </div>

        <div className="h-4 w-px bg-[var(--border-default)] flex-shrink-0 hidden lg:block" />

        {/* ── 3. Utility Group (Add, Theme, Notification, Live Badge) ── */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          <div className="hidden sm:block">
            <QuickActions />
          </div>
          <ThemeToggle />
          <NotificationBell />
          <div className="hidden xl:block">
            <SessionStatus />
          </div>
        </div>

        <div className="h-4 w-px bg-[var(--border-default)] flex-shrink-0 hidden lg:block" />

        {/* ── 4. User Profile Menu ── */}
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

      {createOrgOpen && (
        <CreateOrgModal
          onClose={() => setCreateOrgOpen(false)}
          onCreated={async (newOrgId) => {
            setCreateOrgOpen(false);
            await switchOrg(newOrgId);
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
