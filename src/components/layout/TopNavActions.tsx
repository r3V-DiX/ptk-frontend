'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Sparkles, ChevronDown, User, Settings, LogOut, Plus } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';
import { useNotificationContext } from '@/contexts/notification-context';
import { useShellStore } from '@/lib/store/shellStore';
import { ACTION_ITEMS } from '@/lib/shell/palette-items';
import ThemeToggle from '@/components/ui/ThemeToggle';
import NotificationBell from '@/components/ui/NotificationBell';
import { LogoutConfirmModal } from '@/components/ui/GlobalModals';
import { OrgSwitcher } from '@/components/shell/OrgSwitcher';
import WorkspaceSwitcher from '@/components/shell/WorkspaceSwitcher';

// ─── SessionStatus ─────────────────────────────────────────────────────────────
// Feeds off the shared notification SSE connection (single instance) — the
// green dot means the realtime stream is alive, not that an HTTP call was made.

function SessionStatus() {
  const { isConnected } = useNotificationContext();
  return (
    <span
      className="sh-session"
      title={isConnected ? 'Realtime updates connected' : 'Realtime updates disconnected'}
    >
      <span className={`sh-session__dot${isConnected ? ' sh-session__dot--live' : ''}`} aria-hidden="true" />
      <span className="tn-username">{isConnected ? 'Live' : 'Offline'}</span>
    </span>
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
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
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
    <div ref={wrapRef} className="tn-quick-actions">
      <button
        type="button"
        className="sh-icon-btn sh-quick-add"
        onClick={() => setOpen(v => !v)}
        aria-label="Quick actions"
        aria-haspopup="menu"
        aria-expanded={open}
        title="Quick actions"
      >
        <Plus size={15} strokeWidth={2} />
      </button>

      {open && (
        <div className="sh-dropdown" role="menu" aria-label="Quick actions">
          <div className="sh-dropdown__header">Quick actions</div>
          <div className="sh-dropdown__list">
            {ACTION_ITEMS.map(item => (
              <Link
                key={item.id}
                href={item.href ?? '#'}
                role="menuitem"
                className="sh-dropdown__item"
                onClick={() => setOpen(false)}
              >
                <span className="sh-dd-item__icon">{item.icon}</span>
                <span className="sh-dd-item__body">
                  <span className="sh-dd-item__title">{item.label}</span>
                  {item.sublabel && <span className="sh-dd-item__hint">{item.sublabel}</span>}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── TopNavActions ────────────────────────────────────────────────────────────
// Right-hand cluster of the top navigation. Styling is token-driven via
// shell.css classes — no inline style mutation, no hardcoded colors.

export function TopNavActions() {
  const router = useRouter();
  const { user, isPlatformAdmin, orgRole, logout } = useAuth();
  const { openCommandPalette, toggleCopilot } = useShellStore();

  const [userMenuOpen,    setUserMenuOpen]    = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const fullName = getFullName(user);
  const initials = fullName.trim().split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?';
  const email    = user?.email ?? '';
  const role     = isPlatformAdmin
    ? 'Platform Admin'
    : orgRole
    ? `Org ${orgRole.charAt(0).toUpperCase() + orgRole.slice(1)}`
    : 'User';

  useEffect(() => {
    const onMouse = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setUserMenuOpen(false); };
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
      <div className="sh-topnav-actions">

        {/* ── 1. Global search → command palette ─────────────── */}
        <button
          type="button"
          className="sh-search"
          onClick={openCommandPalette}
          title="Global search — Ctrl K"
          aria-label="Open global search"
        >
          <span className="sh-search__inner">
            <Search size={13} strokeWidth={2} />
            <span className="sh-search__hint">
              Search assets, IPs, CVEs, findings…
            </span>
          </span>
          <span className="sh-kbd" aria-hidden="true">Ctrl K</span>
        </button>

        {/* ── 2. AI Copilot ──────────────────────────────────── */}
        <button
          type="button"
          className="sh-copilot-pill"
          onClick={toggleCopilot}
          title="AI Security Copilot — ask about your attack surface"
          aria-label="Toggle AI Security Copilot"
        >
          <Sparkles size={13} strokeWidth={2} />
          <span className="sh-copilot-label">AI Copilot</span>
        </button>

        <span className="sh-divider" aria-hidden="true" />

        {/* ── 3. Org + workspace switchers ───────────────────── */}
        <div className="tn-org-slot">
          <OrgSwitcher />
          <WorkspaceSwitcher />
        </div>

        <span className="sh-divider" aria-hidden="true" />

        {/* ── 4. Quick actions ───────────────────────────────── */}
        <QuickActions />

        {/* ── 5. Utility actions ─────────────────────────────── */}
        <ThemeToggle />
        <NotificationBell />
        <SessionStatus />

        <span className="sh-divider" aria-hidden="true" />

        {/* ── 6. User profile ────────────────────────────────── */}
        <div ref={userMenuRef} className="tn-user-wrap">
          <button
            type="button"
            className="sh-user-trigger"
            onClick={() => setUserMenuOpen(v => !v)}
            aria-label="User menu"
            aria-expanded={userMenuOpen}
            aria-haspopup="menu"
          >
            <span className="sh-avatar">{initials}</span>
            <span className="tn-username sh-user-trigger__meta">
              <span className="sh-user-trigger__name">{fullName || 'User'}</span>
              <span className="sh-user-trigger__role">{role}</span>
            </span>
            <ChevronDown size={11} strokeWidth={2} className="tn-username sh-user-trigger__chevron" aria-hidden="true" />
          </button>

          {userMenuOpen && (
            <div className="sh-dropdown sh-user-menu" role="menu" aria-label="User menu">
              {/* Identity header */}
              <div className="sh-user-menu__head">
                <span className="sh-avatar">{initials}</span>
                <div className="sh-user-menu__head-body">
                  <p className="sh-user-menu__name">{fullName || 'User'}</p>
                  <p className="sh-user-menu__email">{email}</p>
                </div>
              </div>

              <div className="sh-dropdown__list sh-user-menu__list">
                {([
                  { href: '/dashboard/profile',  label: 'Profile',  Icon: User     },
                  { href: '/dashboard/settings', label: 'Settings', Icon: Settings },
                ] as { href: string; label: string; Icon: typeof User }[]).map(({ href, label, Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    role="menuitem"
                    className="sh-dropdown__item"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    <span className="sh-dd-item__icon"><Icon size={13} strokeWidth={2} /></span>
                    <span className="sh-dd-item__title">{label}</span>
                  </Link>
                ))}

                <div role="separator" className="sh-user-menu__sep" />

                <button
                  type="button"
                  role="menuitem"
                  className="sh-dropdown__item sh-user-menu__signout"
                  onClick={() => { setUserMenuOpen(false); setLogoutModalOpen(true); }}
                >
                  <span className="sh-dd-item__icon"><LogOut size={13} strokeWidth={2} /></span>
                  <span className="sh-dd-item__title">Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <LogoutConfirmModal
        open={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onLogout={handleLogoutConfirm}
      />
    </>
  );
}

export { SessionStatus };
