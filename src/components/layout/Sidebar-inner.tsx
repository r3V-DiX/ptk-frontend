'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Plus, CaretLeft, CaretRight, X, SignOut as LogOut, SidebarSimple } from '@phosphor-icons/react';
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';
import { useSidebarStore } from '@/lib/store/sideBarStore';
import { useWorkspaceStore } from '@/lib/store/workspaceStore';
import { getWorkspaceMeta } from '@/lib/shell/workspaces';
import { loadRecents, buildRecentItems, type RecentPage } from '@/lib/shell/palette-items';
import { LogoutConfirmModal } from '@/components/ui/GlobalModals';
import {
  NAV_MAIN, NAV_ASSETS, NAV_VULNS, NAV_REPORTS, NAV_MANAGE, NAV_SYSTEM, NAV_ADMIN,
  NavLink, SectionLabel, findNavItem, type NavItem,
} from './Sidebar-nav';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';

// ─── Types ────────────────────────────────────────────────────────────────────

interface SidebarInnerProps {
  isMobile:      boolean;
  collapsed:     boolean;
  /** True when the collapsed rail is hover-expanded into an overlay. */
  expanded:      boolean;
  onNavigate:    () => void;
}

// ─── SidebarInner ─────────────────────────────────────────────────────────────
// Content-only. All chrome/state (width, hover-expand, labels, tooltips) lives
// in shell.css + the <aside> wrapper in Sidebar.tsx. No inline style mutation.

import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';

export function SidebarInner({ isMobile, collapsed, expanded, onNavigate }: SidebarInnerProps) {
  const { user, isPlatformAdmin, logout } = useAuth();
  const isAdmin = isPlatformAdmin;
  const { isPersonal, isOrgMember } = usePersonalContext();
  const { data: policy } = useOrganizationPolicy();
  const entitlements = policy?.entitlements;
  const isSuspended = policy?.is_suspended ?? false;

  const pathname = usePathname();
  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : (pathname === href || pathname.startsWith(href + '/'));

  const fullName  = getFullName(user);
  const initials  = fullName.trim().split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '??';
  const email     = user?.email ?? '';

  const toggle       = useSidebarStore(s => s.toggle);
  const setCollapsed = useSidebarStore(s => s.setCollapsed);
  const favorites    = useSidebarStore(s => s.favorites);
  const activeWs     = useWorkspaceStore(s => s.active);

  const [showLogout, setShowLogout] = useState(false);

  // Recents are recorded by the command palette on every route change;
  // the sidebar just mirrors them on mount (lazy initializer — avoids a
  // synchronous setState-in-effect cascade).
  const [recents] = useState<RecentPage[]>(() => loadRecents());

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

  // Favorites + Recent sections only render when the rail is expanded enough
  // to read them (mobile drawer or hover-expanded overlay).
  const showExtras = isMobile || expanded;
  const favItems = favorites
    .map(findNavItem)
    .filter((i): i is NavItem => i !== undefined);
  const recentItems = buildRecentItems(recents);

  const currentWsLabel = getWorkspaceMeta(activeWs).label;
  const groupIsCurrent = (label: string) => label === currentWsLabel;

  return (
    <div className="sh-sidebar__inner">
      {/* ── Header ──────────────────────────────────────────── */}
      <div className="sh-sidebar__header">
        <Link href="/dashboard" className="sh-sidebar__brand" aria-label="Pentoolkit Dashboard">
          <Image
            className="sh-sidebar__logo sh-sidebar__logo--full"
            src="/logo.svg"
            alt="Pentoolkit"
            width={130}
            height={36}
            unoptimized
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

      {/* ── New Scan CTA ────────────────────────────────────── */}
      <Link href="/dashboard/scans/new" onClick={onNavigate} className="sh-sidebar__cta">
        <Plus size={15} strokeWidth={2} />
        <span className="sh-sidebar__label">New Scan</span>
      </Link>

      {isSuspended && (
        <div className="mx-3 my-1 p-2 bg-rose-500/15 border border-rose-500/30 rounded text-[11px] text-rose-400 text-center font-bold tracking-tight">
          Organization Suspended
        </div>
      )}

      {/* ── Navigation ──────────────────────────────────────── */}
      <nav className="sh-sidebar__nav" aria-label="Primary">
        {/* Favorites — pinned from any nav row's star */}
        {showExtras && favItems.length > 0 && (
          <>
            <SectionLabel label="Favorites" />
            {favItems.map(item => (
              <NavLink key={item.href} item={item} active={isActive(item.href, item.exact)} onNavigate={onNavigate} />
            ))}
          </>
        )}

        {/* Overview */}
        <SectionLabel label="Overview" current={groupIsCurrent('Overview')} />
        {NAV_MAIN.map(item => (
          <NavLink key={item.href} item={item} active={isActive(item.href, item.exact)} onNavigate={onNavigate} />
        ))}

        {/* Assets — Targets + Scans + Bulk (discoverable) + Scheduled (discoverable) */}
        <SectionLabel label="Assets" current={groupIsCurrent('Assets')} />
        {NAV_ASSETS.map(item => {
          let locked = false;
          if (item.href.includes('bulk-scans') && entitlements) locked = !entitlements.bulk_scans;
          if (item.href.includes('scheduled-scans') && entitlements) locked = !entitlements.scheduled_scans;
          return (
            <NavLink
              key={item.href}
              item={item}
              active={isActive(item.href)}
              onNavigate={onNavigate}
              locked={locked}
            />
          );
        })}

        {/* Vulnerabilities — Findings + Threat Graph (discoverable) */}
        <SectionLabel label="Vulnerabilities" current={groupIsCurrent('Vulnerabilities')} />
        {NAV_VULNS.map(item => {
          let locked = false;
          if (item.href.includes('graph') && entitlements) locked = !entitlements.threat_graph;
          return (
            <NavLink
              key={item.href}
              item={item}
              active={isActive(item.href)}
              onNavigate={onNavigate}
              locked={locked}
            />
          );
        })}

        {/* Reporting — Reports + Engagements/Clients (discoverable) */}
        <SectionLabel label="Reporting" current={groupIsCurrent('Reporting')} />
        {NAV_REPORTS.map(item => (
          <NavLink key={item.href} item={item} active={isActive(item.href)} onNavigate={onNavigate} />
        ))}
        {NAV_MANAGE.map(item => {
          let locked = false;
          if (item.href.includes('engagements') && entitlements) locked = !entitlements.engagements;
          if (item.href.includes('clients') && entitlements) locked = !entitlements.clients;
          return (
            <NavLink
              key={item.href}
              item={item}
              active={isActive(item.href)}
              onNavigate={onNavigate}
              locked={locked}
            />
          );
        })}

        {/* Administration — Org (org members only) + Profile + Settings */}
        <SectionLabel label="Administration" current={groupIsCurrent('Administration')} />
        {NAV_SYSTEM.filter(item => {
          // Hide Organization settings for personal users (no org membership)
          if (item.href.includes('org-settings')) return isOrgMember;
          return true;
        }).map(item => (
          <NavLink key={item.href} item={item} active={isActive(item.href)} onNavigate={onNavigate} />
        ))}
        {isAdmin && (
          <NavLink item={NAV_ADMIN} active={isActive('/admin')} onNavigate={onNavigate} />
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
          <div className="sh-sidebar__user">
            <div className="sh-sidebar__avatar">{initials}</div>
            <div className="sh-sidebar__user-meta">
              <p className="sh-sidebar__user-name">{fullName || 'User'}</p>
              <p className="sh-sidebar__user-email">{email}</p>
            </div>
          </div>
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
        onLogout={logout}
      />
    </div>
  );
}
