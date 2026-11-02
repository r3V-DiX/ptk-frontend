'use client';

import { Fragment, useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Plus, CaretLeft, CaretRight, X, SignOut as LogOut, SidebarSimple, SquaresFour } from '@phosphor-icons/react';
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';
import { useSidebarStore } from '@/lib/store/sideBarStore';
import { useWorkspaceStore } from '@/lib/store/workspaceStore';
import { getWorkspaceMeta } from '@/lib/shell/workspaces';
import { LogoutConfirmModal } from '@/components/ui/GlobalModals';
import { NavLink, SectionLabel, type NavItem, type NavWorkspace } from './Sidebar-nav';
import { NavGroup } from './Sidebar-group';
import { toNavItem } from './nav-icons';
import { SIDEBAR_NAV, findNavLink, findNavEntry, flattenNavLinks, getActiveHref, isNavGroup, type NavLinkConfig, type NavEntryConfig } from './nav-config';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SidebarInnerProps {
  isMobile:              boolean;
  collapsed:             boolean;
  /** True when the collapsed rail is hover-expanded into an overlay. */
  expanded:              boolean;
  onNavigate:            () => void;
  navWorkspaces?:        NavWorkspace[];
  brandHref?:            string;
  showAdminBadge?:       boolean;
  hideCta?:              boolean;
  hideFavoritesRecents?: boolean;
  showBackToDashboard?:  boolean;
  allowPinning?:         boolean;
}

// ─── SidebarInner ─────────────────────────────────────────────────────────────
// Content-only. All chrome/state (width, hover-expand, labels, tooltips) lives
// in shell.css + the <aside> wrapper in Sidebar.tsx. No inline style mutation.

import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';

export function SidebarInner({
  isMobile,
  collapsed,
  expanded,
  onNavigate,
  navWorkspaces,
  brandHref = '/dashboard',
  showAdminBadge = false,
  hideCta = false,
  hideFavoritesRecents = false,
  showBackToDashboard = false,
  allowPinning = true,
}: SidebarInnerProps) {
  const { user, logout, completeLogout } = useAuth();
  const { isOrgMember, isPersonalContext } = usePersonalContext();
  const { activeOrg } = useOrgs();
  const { data: policy } = useOrganizationPolicy();
  const isSuspended = policy?.is_suspended ?? false;

  const pathname = usePathname();
  // One owner per route: the longest-matching link wins (see getActiveHref).
  const activeHref = getActiveHref(
    pathname,
    navWorkspaces ? navWorkspaces.flatMap(w => w.items) : flattenNavLinks(),
  );

  const fullName  = getFullName(user);
  const initials  = fullName.trim().split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '??';
  const email     = user?.email ?? '';

  const rawRole = activeOrg?.my_role || (user as any)?.orgRole || '';
  const cleanRole = rawRole.toLowerCase().replace(/^role_/, '').trim();
  const displayRole =
    cleanRole === 'owner' ? 'Owner'
    : cleanRole === 'admin' ? 'Admin'
    : cleanRole === 'analyst' || cleanRole === 'member' ? 'Analyst'
    : cleanRole === 'viewer' ? 'Viewer'
    : '';

  const toggle       = useSidebarStore(s => s.toggle);
  const setCollapsed = useSidebarStore(s => s.setCollapsed);
  const favorites    = useSidebarStore(s => s.favorites);
  const activeWs     = useWorkspaceStore(s => s.active);

  const [showLogout, setShowLogout] = useState(false);

  const handleLogoutConfirm = async () => {
    await logout(undefined, { redirect: false });
    setShowLogout(false);
  };

  // Escape closes the mobile drawer.
  useEffect(() => {
    if (!isMobile) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onNavigate(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isMobile, onNavigate]);

  // Desktop keyboard nav: ← collapses the rail, → expands it (Linear-style).
  useEffect(() => {
    if (isMobile) return;
    const handler = (e: KeyboardEvent) => {
      if (!(e.target as HTMLElement)?.closest?.('.sh-sidebar')) return;
      if (e.key === 'ArrowLeft')  { e.preventDefault(); setCollapsed(true); }
      if (e.key === 'ArrowRight') { e.preventDefault(); setCollapsed(false); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isMobile, setCollapsed]);

  // Favorites section only renders when the rail is expanded enough
  // to read them (mobile drawer or hover-expanded overlay).
  const showExtras = isMobile || expanded;
  // Saved favorites that no longer map to a sidebar link are skipped quietly.
  const favEntries: NavEntryConfig[] = favorites
    .map(href => findNavEntry(href))
    .filter((e): e is NavEntryConfig => {
      if (!e) return false;
      if ('orgMemberOnly' in e && e.orgMemberOnly && !isOrgMember) return false;
      return true;
    });

  const currentWsLabel = getWorkspaceMeta(activeWs).label;
  const groupIsCurrent = (label: string) => label === currentWsLabel;

  return (
    <div className="sh-sidebar__inner">
      {/* ── Header ──────────────────────────────────────────── */}
      <div className={`sh-sidebar__header${showAdminBadge ? ' sh-sidebar__header--admin' : ''}`}>
        <div className="sh-sidebar__header-top">
          <Link href={brandHref} className="sh-sidebar__brand" aria-label="Pentoolkit Dashboard">
            <Image
              className="sh-sidebar__logo sh-sidebar__logo--full"
              src="/logo.svg"
              alt="Pentoolkit"
              width={130}
              height={36}
              unoptimized
              priority
              loading="eager"
            />
            <Image
              className="sh-sidebar__logo sh-sidebar__logo--icon"
              src="/icon.svg"
              alt="Pentoolkit"
              width={28}
              height={28}
              unoptimized
            />
          </Link>
          {!isMobile && (
            <button
              type="button"
              className="sh-sidebar__toggle-btn"
              onClick={toggle}
              aria-label={collapsed ? 'Expand sidebar' : 'Minimize sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Minimize sidebar'}
            >
              <SidebarSimple size={16} />
            </button>
          )}
          {isMobile && (
            <button
              type="button"
              className="sh-icon-btn sh-sidebar__close"
              onClick={onNavigate}
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
          )}
        </div>
        {showAdminBadge && (
          <div className="sh-sidebar__admin-badge">
            <span className="sh-sidebar__admin-dot" />
            <span>Platform Control Plane</span>
          </div>
        )}
      </div>

      {/* ── CTA ─────────────────────────────────────────────── */}
      {!hideCta && (
        <Link href="/dashboard/scans/new" onClick={onNavigate} className="sh-sidebar__cta" data-tour="nav-new-scan">
          <Plus size={15} strokeWidth={2} />
          <span className="sh-sidebar__label">New Scan</span>
        </Link>
      )}

      {isSuspended && (
        <div className="mx-3 my-1 p-2 bg-rose-500/15 border border-rose-500/30 rounded text-[11px] text-rose-400 text-center font-bold tracking-tight">
          Organization Suspended
        </div>
      )}

      {/* ── Navigation ──────────────────────────────────────── */}
      <nav className="sh-sidebar__nav" aria-label="Primary">
        {/* Favorites — pinned from any nav row's star */}
        {!hideFavoritesRecents && showExtras && favEntries.length > 0 && (
          <>
            <SectionLabel label="Favorites" />
            {favEntries.map(entry => {
              if (isNavGroup(entry)) {
                return (
                  <NavGroup
                    key={`fav-${entry.id}`}
                    group={entry}
                    activeHref={activeHref}
                    collapsed={collapsed}
                    onNavigate={onNavigate}
                    allowPinning={allowPinning}
                  />
                );
              }
              return (
                <NavLink
                  key={`fav-${entry.href}`}
                  item={toNavItem(entry)}
                  active={entry.href === activeHref}
                  onNavigate={onNavigate}
                  allowPinning={allowPinning}
                />
              );
            })}
          </>
        )}

        {navWorkspaces ? (
          navWorkspaces.map(workspace => (
            <div key={workspace.label}>
              <SectionLabel label={workspace.label} current={groupIsCurrent(workspace.label)} />
              {workspace.items.map(item => (
                <NavLink
                  key={item.href}
                  item={item}
                  active={item.href === activeHref}
                  onNavigate={onNavigate}
                  allowPinning={allowPinning}
                />
              ))}
            </div>
          ))
        ) : (
          SIDEBAR_NAV.map(section => (
            <Fragment key={section.id}>
              <SectionLabel label={section.label} current={groupIsCurrent(section.label)} />
              {section.entries.map(entry => {
                if (isNavGroup(entry)) {
                  return (
                    <NavGroup
                      key={entry.id}
                      group={entry}
                      activeHref={activeHref}
                      collapsed={collapsed}
                      onNavigate={onNavigate}
                      allowPinning={allowPinning}
                    />
                  );
                }
                if (entry.orgMemberOnly && !isOrgMember) return null;
                return (
                  <NavLink
                    key={entry.href}
                    item={toNavItem(entry)}
                    active={entry.href === activeHref}
                    onNavigate={onNavigate}
                    allowPinning={allowPinning}
                  />
                );
              })}
            </Fragment>
          ))
        )}

        <div style={{ minHeight: 12 }} />
      </nav>

      {/* ── Footer ──────────────────────────────────────────── */}
      <div className="sh-sidebar__footer">
        {!isMobile && (
          <button
            type="button"
            className="sh-sidebar__collapse-btn"
            onClick={toggle}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <CaretRight size={15} weight="bold" /> : <><CaretLeft size={15} weight="bold" /><span>Collapse</span></>}
          </button>
        )}

        {showExtras && (
          <Link
            href="/dashboard/profile"
            onClick={onNavigate}
            className="sh-sidebar__user"
            style={{ textDecoration: 'none', cursor: 'pointer' }}
            title="View Profile"
          >
            <div className="sh-sidebar__avatar">{initials}</div>
            <div className="sh-sidebar__user-meta">
              <div className="flex items-center gap-1.5 min-w-0">
                <p className="sh-sidebar__user-name truncate">{fullName || 'User'}</p>
                {displayRole && !isPersonalContext && (
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.2 rounded border flex-shrink-0 uppercase ${
                      cleanRole === 'owner'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        : cleanRole === 'admin'
                        ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    }`}
                  >
                    {displayRole}
                  </span>
                )}
              </div>
              <p className="sh-sidebar__user-email truncate">
                {!isPersonalContext && activeOrg ? activeOrg.name : email}
              </p>
            </div>
          </Link>
        )}

        {showBackToDashboard && (
          <Link
            href="/dashboard"
            onClick={onNavigate}
            className="sh-sidebar__back-btn"
            title={collapsed && !expanded ? 'Back to User Dashboard' : undefined}
          >
            <SquaresFour size={15} strokeWidth={2} />
            <span className="sh-sidebar__label">Back to User Dashboard</span>
          </Link>
        )}

        <button
          type="button"
          className="sh-sidebar__signout"
          onClick={() => setShowLogout(true)}
          title={collapsed && !expanded ? 'Sign out' : undefined}
        >
          <LogOut size={15} strokeWidth={2} />
          <span className="sh-sidebar__label">Sign out</span>
        </button>
      </div>

      {/* Reused GlobalModals confirmation — no duplicate modal code here */}
      <LogoutConfirmModal
        open={showLogout}
        onCancel={() => setShowLogout(false)}
        onLogout={handleLogoutConfirm}
        onAfterClose={() => completeLogout()}
      />
    </div>
  );
}
