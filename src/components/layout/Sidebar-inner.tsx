'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Plus, CaretLeft, CaretRight, X, SignOut as LogOut, SidebarSimple, SquaresFour, Buildings } from '@phosphor-icons/react';
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';
import { useSidebarStore } from '@/lib/store/sideBarStore';
import { useWorkspaceStore } from '@/lib/store/workspaceStore';
import { getWorkspaceMeta } from '@/lib/shell/workspaces';
import { LogoutConfirmModal } from '@/components/ui/GlobalModals';
import { CreateOrgModal } from '@/components/shell/CreateOrgModal';
import {
  NAV_MAIN, NAV_ASSETS, NAV_VULNS, NAV_REPORTING, NAV_REPORTS, NAV_CONFIG, NAV_ADMIN,
  NavLink, SectionLabel, findNavItem, type NavItem, type NavWorkspace,
} from './Sidebar-nav';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import { isPublicEmailDomain } from '@/lib/auth/emailDomain';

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
  const { user, isPlatformAdmin, logout, completeLogout } = useAuth();
  const isAdmin = isPlatformAdmin;
  const isPublicEmail = isPublicEmailDomain(user?.email);
  const canCreateOrg = !isPublicEmail || isAdmin;
  const { isOrgMember, isPersonalContext } = usePersonalContext();
  const { activeOrg, switchOrg } = useOrgs();
  const { data: policy } = useOrganizationPolicy();
  const entitlements = policy?.entitlements;
  const isSuspended = policy?.is_suspended ?? false;

  const pathname = usePathname();
  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : (pathname === href || pathname.startsWith(href + '/'));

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
  const [showCreateOrg, setShowCreateOrg] = useState(false);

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
  const favItems = favorites
    .map(findNavItem)
    .filter((i): i is NavItem => i !== undefined);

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
        {!hideFavoritesRecents && showExtras && favItems.length > 0 && (
          <>
            <SectionLabel label="Favorites" />
            {favItems.map(item => (
              <NavLink key={item.href} item={item} active={isActive(item.href, item.exact)} onNavigate={onNavigate} allowPinning={allowPinning} />
            ))}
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
                  active={isActive(item.href, item.exact)}
                  onNavigate={onNavigate}
                  allowPinning={allowPinning}
                />
              ))}
            </div>
          ))
        ) : (
          <>
            {/* Overview */}
            <SectionLabel label="Overview" current={groupIsCurrent('Overview')} />
            {NAV_MAIN.map(item => (
              <NavLink key={item.href} item={item} active={isActive(item.href, item.exact)} onNavigate={onNavigate} allowPinning={allowPinning} />
            ))}
            {isOrgMember && (
              <NavLink
                item={{ href: '/dashboard/org-settings', label: 'Organization', icon: <Buildings size={18} weight="regular" /> }}
                active={isActive('/dashboard/org-settings')}
                onNavigate={onNavigate}
                allowPinning={allowPinning}
              />
            )}

            {/* Assets & Operations — Targets + Scans + Bulk + Scheduled + Tools */}
            <SectionLabel label="Assets & Operations" current={groupIsCurrent('Assets & Operations')} />
            {NAV_ASSETS.map(item => {
              let locked = false;
              if (!isAdmin) {
                if (item.href.includes('bulk-scans') && entitlements) locked = !entitlements.bulk_scans;
                if (item.href.includes('scheduled-scans') && entitlements) locked = !entitlements.scheduled_scans;
              }
              return (
                <NavLink
                  key={item.href}
                  item={item}
                  active={isActive(item.href)}
                  onNavigate={onNavigate}
                  locked={locked}
                  allowPinning={allowPinning}
                />
              );
            })}

            {/* Vulnerabilities — Findings + Threat Graph */}
            <SectionLabel label="Vulnerabilities" current={groupIsCurrent('Vulnerabilities')} />
            {NAV_VULNS.map(item => {
              let locked = false;
              if (!isAdmin) {
                if (item.href.includes('graph') && entitlements) locked = !entitlements.threat_graph;
              }
              return (
                <NavLink
                  key={item.href}
                  item={item}
                  active={isActive(item.href)}
                  onNavigate={onNavigate}
                  locked={locked}
                  allowPinning={allowPinning}
                />
              );
            })}

            {/* Reporting — Reports */}
            <SectionLabel label="Reporting" current={groupIsCurrent('Reporting')} />
            {NAV_REPORTING.map(item => (
              <NavLink
                key={item.href}
                item={item}
                active={isActive(item.href)}
                onNavigate={onNavigate}
                allowPinning={allowPinning}
              />
            ))}

            {/* Configuration — Plans, Profile, Settings, Org */}
            <SectionLabel label="Configuration" current={groupIsCurrent('Configuration')} />
            {NAV_CONFIG.map(item => (
              <NavLink key={item.href} item={item} active={isActive(item.href)} onNavigate={onNavigate} allowPinning={allowPinning} />
            ))}
            {!isOrgMember && canCreateOrg && (
              <button
                type="button"
                onClick={() => setShowCreateOrg(true)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--accent-primary-text)] hover:bg-[var(--accent-subtle)] transition-colors w-full text-left cursor-pointer border-0 bg-transparent"
                title="Create an organization"
              >
                <Buildings size={18} weight="regular" />
                <span className="truncate">Create Organization</span>
              </button>
            )}
            {isAdmin && (
              <NavLink item={NAV_ADMIN} active={isActive('/admin')} onNavigate={onNavigate} allowPinning={allowPinning} />
            )}
          </>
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

      {showCreateOrg && (
        <CreateOrgModal
          onClose={() => setShowCreateOrg(false)}
          onCreated={async (newOrgId) => {
            setShowCreateOrg(false);
            await switchOrg(newOrgId);
          }}
        />
      )}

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
