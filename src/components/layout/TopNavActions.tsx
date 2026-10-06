'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, ChevronDown, User, Settings, LogOut, Plus, CreditCard, Building2 } from 'lucide-react';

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
import WorkspaceSwitcher from '@/components/shell/WorkspaceSwitcher';
import { CreateOrgModal } from '@/components/shell/CreateOrgModal';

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
  const router = useRouter();
  const { user, isPlatformAdmin, orgRole, logout } = useAuth();
  const { activeOrg, switchOrg } = useOrgs();
  const { isPersonalContext } = usePersonalContext();
  const { openCommandPalette } = useShellStore();

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [createOrgOpen, setCreateOrgOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    const onMouse = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setUserMenuOpen(false);
    };
    if (userMenuOpen) {
      document.addEventListener('mousedown', onMouse);
      document.addEventListener('keydown', onKey);
    }
    return () => {
      document.removeEventListener('mousedown', onMouse);
      document.removeEventListener('keydown', onKey);
    };
  }, [userMenuOpen]);

  const handleLogoutConfirm = async () => {
    await logout();
    setLogoutModalOpen(false);
    router.push('/login');
  };

  return (
    <>
      <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3 flex-1 justify-end min-w-0">
        {/* ── 1. Global Command & Search Trigger ── */}
        <div className="flex-1 min-w-[180px] max-w-xs md:max-w-sm lg:max-w-md xl:max-w-lg ml-4 lg:ml-8 mr-1 hidden md:block">
          <button
            type="button"
            onClick={openCommandPalette}
            title="Global search — Ctrl K or ⌘K"
            aria-label="Open global search command palette"
            className="w-full flex items-center justify-between gap-3 h-9 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-card)] text-xs text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-all cursor-pointer shadow-2xs group"
          >
            <span className="flex items-center gap-2.5 truncate">
              <Search size={15} className="text-[var(--text-muted)] group-hover:text-[var(--accent-primary-text)] transition-colors flex-shrink-0" />
              <span className="truncate font-normal">Search assets, IP ranges, CVE vulnerabilities, tools...</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-default)] font-mono text-[10px] font-bold text-[var(--text-muted)] flex-shrink-0 shadow-2xs">
              <kbd>⌘</kbd><kbd>K</kbd>
            </span>
          </button>
        </div>

        {/* ── 2. Context Switchers (Org & IA Workspace) ── */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          <OrgSwitcher />
          <div className="hidden sm:block">
            <WorkspaceSwitcher />
          </div>
        </div>

        <div className="h-4 w-px bg-[var(--border-default)] flex-shrink-0 hidden sm:block" />

        {/* ── 3. Utility Group (Add, Theme, Notification, Live Badge) ── */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          <div className="hidden sm:block">
            <QuickActions />
          </div>
          <ThemeToggle />
          <NotificationBell />
          <div className="hidden md:block">
            <SessionStatus />
          </div>
        </div>

        <div className="h-4 w-px bg-[var(--border-default)] flex-shrink-0 hidden sm:block" />

        {/* ── 4. User Profile Dropdown ── */}
        <div ref={userMenuRef} className="relative flex-shrink-0">
          <button
            type="button"
            onClick={() => setUserMenuOpen((v) => !v)}
            aria-label="User profile menu"
            aria-expanded={userMenuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-1.5 sm:gap-2.5 p-1 sm:pr-2.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--border-strong)] transition-all cursor-pointer shadow-2xs"
          >
            <div className="w-7.5 h-7.5 rounded-lg bg-[var(--accent-primary)] text-[var(--text-inverse)] flex items-center justify-center font-bold text-xs shadow-2xs">
              {initials}
            </div>
            <div className="hidden xl:flex flex-col text-left">
              <span className="text-xs font-bold text-[var(--text-primary)] leading-tight truncate max-w-[130px]">
                {fullName || 'Operator'}
              </span>
              <span className="text-[10px] font-medium text-[var(--text-muted)] leading-tight">
                {role}
              </span>
            </div>
            <ChevronDown size={12} className="text-[var(--text-muted)] transition-transform duration-150" />
          </button>

          {userMenuOpen && (
            <div
              className="absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-24px)] rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl p-2 z-50 animate-fadeUp space-y-1"
              role="menu"
              aria-label="User menu"
            >
              {/* User Identity Header */}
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
                    {!isPersonalContext && activeOrg ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[10px] font-bold text-[var(--accent-primary-text)] truncate max-w-[170px]">
                        <span>{formattedOrgRole}</span>
                        <span className="text-[var(--text-muted)]">•</span>
                        <span className="truncate text-[var(--text-secondary)]">{activeOrg.name}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-default)] text-[10px] font-medium text-[var(--text-muted)]">
                        <span>Personal Workspace</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Navigation Items */}
              <div className="space-y-0.5 pt-1">
                <Link
                  href="/dashboard/profile"
                  role="menuitem"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors no-underline"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <User size={14} className="text-[var(--text-muted)]" />
                  <span>Profile Settings</span>
                </Link>

                <Link
                  href="/dashboard/billing"
                  role="menuitem"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors no-underline"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <CreditCard size={14} className="text-[var(--text-muted)]" />
                  <span>Plans & Billing</span>
                </Link>

                <Link
                  href="/dashboard/settings"
                  role="menuitem"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors no-underline"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <Settings size={14} className="text-[var(--text-muted)]" />
                  <span>Platform Preferences</span>
                </Link>

                <button
                  type="button"
                  role="menuitem"
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--accent-primary-text)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer text-left"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setCreateOrgOpen(true);
                  }}
                >
                  <Building2 size={14} className="text-[var(--accent-primary-text)]" />
                  <span>Create Organization</span>
                </button>

                <div className="my-1 border-t border-[var(--border-subtle)]" />

                <button
                  type="button"
                  role="menuitem"
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical-bg)] transition-colors cursor-pointer"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setLogoutModalOpen(true);
                  }}
                >
                  <LogOut size={14} />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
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
      />
    </>
  );
}

export { SessionStatus };
