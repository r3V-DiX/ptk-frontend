'use client';

import Link from 'next/link';
import {
  Star,
  SquaresFour,
  Pulse,
  Stack,
  CalendarCheck,
  Warning,
  Crosshair,
  ChartBar,
  Wrench,
  Briefcase,
  Users,
  ShieldCheck,
  User,
  Gear,
  MagnifyingGlass,
  ShareNetwork,
  Buildings,
  CreditCard,
  Cpu,
  Bug,
  Robot,
} from '@phosphor-icons/react';
import { useSidebarStore } from '@/lib/store/sideBarStore';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface NavItem {
  href:   string;
  label:  string;
  exact?: boolean;
  icon:   React.ReactNode;
}

export interface NavWorkspace {
  label: string;
  items: NavItem[];
}

// ─── Product IA navigation structure ─────────────────────────────────────────
// Groups: Overview → Assets & Operations → Vulnerabilities → Engagements & Reporting → Configuration
// Routes are unchanged — grouping and labels reflect the Security Operations Lifecycle.

export const NAV_WORKSPACES: NavWorkspace[] = [
  {
    label: 'Overview',
    items: [
      { href: '/dashboard', label: 'Dashboard', exact: true, icon: <SquaresFour size={18} weight="regular" /> },
    ],
  },
  {
    label: 'Assets & Operations',
    items: [
      { href: '/dashboard/targets',         label: 'Targets',        icon: <Crosshair     size={18} weight="regular" /> },
      { href: '/dashboard/ai-pentest',      label: 'AI PenTest',     icon: <Robot         size={18} weight="regular" /> },
      { href: '/dashboard/scans',           label: 'Scans',          icon: <Pulse         size={18} weight="regular" /> },
      { href: '/dashboard/bulk-scans',      label: 'Bulk Scans',     icon: <Stack         size={18} weight="regular" /> },
      { href: '/dashboard/scheduled-scans', label: 'Scheduled',          icon: <CalendarCheck size={18} weight="regular" /> },
      { href: '/firmware/dashboard',        label: 'IoT & Firmware Lab', icon: <Cpu           size={18} weight="regular" /> },
      { href: '/dashboard/tools',           label: 'Tools',              icon: <Wrench        size={18} weight="regular" /> },
    ],
  },
  {
    label: 'Vulnerabilities',
    items: [
      { href: '/dashboard/findings', label: 'Findings',             icon: <Warning      size={18} weight="regular" /> },
      { href: '/dashboard/exploits', label: 'Exploit Intelligence', icon: <Bug          size={18} weight="regular" /> },
      { href: '/dashboard/graph',    label: 'Threat Graph',         icon: <ShareNetwork size={18} weight="regular" /> },
    ],
  },
  {
    label: 'Reporting',
    items: [
      { href: '/dashboard/reports',     label: 'Reports',     icon: <ChartBar  size={18} weight="regular" /> },
    ],
  },
  {
    label: 'Configuration',
    items: [
      { href: '/dashboard/billing',      label: 'Plans & Billing', icon: <CreditCard  size={18} weight="regular" /> },
      { href: '/dashboard/profile',      label: 'Profile',         icon: <User        size={18} weight="regular" /> },
      { href: '/dashboard/settings',     label: 'Settings',        icon: <Gear        size={18} weight="regular" /> },
    ],
  },
];


export const NAV_MAIN        = NAV_WORKSPACES[0].items;
export const NAV_ASSETS      = NAV_WORKSPACES[1].items;  // Targets, Scans, Bulk, Scheduled, Tools
export const NAV_VULNS       = NAV_WORKSPACES[2].items;  // Findings, Threat Graph
export const NAV_REPORTING   = NAV_WORKSPACES[3].items;  // Reports
export const NAV_ENGAGEMENTS = NAV_REPORTING;
export const NAV_REPORTS     = NAV_REPORTING;
export const NAV_MANAGE      = [];
export const NAV_SYSTEM      = NAV_WORKSPACES[4].items;  // Organization, Settings
export const NAV_CONFIG      = NAV_WORKSPACES[4].items;

// Legacy aliases — kept so any external imports don't break
export const NAV_EXPOSURE = NAV_ASSETS;
export const NAV_SECURITY = NAV_ASSETS;

export const NAV_ADMIN: NavItem = {
  href: '/admin/dashboard', label: 'Admin Portal', icon: <ShieldCheck size={18} weight="regular" />,
};

export const NAV_PROFILE: NavItem = {
  href: '/dashboard/profile', label: 'Profile', icon: <User size={18} weight="regular" />,
};

// Search item used in header quick-nav (future command palette)
export const NAV_SEARCH: NavItem = {
  href: '/dashboard/search', label: 'Search', icon: <MagnifyingGlass size={18} weight="regular" />,
};

// ─── Flat lookup ──────────────────────────────────────────────────────────────
// Used by the sidebar Favorites + Recent sections to resolve a stored href
// back to a full NavItem (icon + label).

export const NAV_ALL: NavItem[] = [
  ...NAV_WORKSPACES.flatMap(w => w.items),
  NAV_PROFILE,
  NAV_ADMIN,
];

export function findNavItem(href: string): NavItem | undefined {
  return NAV_ALL.find(i => i.href === href);
}

// ─── NavLink ──────────────────────────────────────────────────────────────────
// Styling lives in shell.css — this component only manages state (active,
// pinned) and renders the labelled structure. No inline style mutation.

export function NavLink({
  item, active, onNavigate, locked, allowPinning = true,
}: {
  item: NavItem; active: boolean; onNavigate?: () => void; locked?: boolean; allowPinning?: boolean;
}) {
  const pinned        = useSidebarStore(s => s.isFavorite(item.href));
  const toggleFavorite = useSidebarStore(s => s.toggleFavorite);

  return (
    <div className="sh-nav-link-row">
      <Link
        href={item.href}
        onClick={onNavigate}
        className={`sh-nav-link${active ? ' sh-nav-link--active' : ''}${locked ? ' sh-nav-link--locked' : ''}`}
        aria-current={active ? 'page' : undefined}
        data-tour={item.href === '/dashboard/scans' ? 'nav-scans' : undefined}
      >
        {active && <span className="sh-nav-link__indicator" aria-hidden="true" />}
        <span className="sh-nav-link__icon">{item.icon}</span>
        <span className="sh-nav-link__label flex items-center justify-between flex-1 pr-1">
          <span>{item.label}</span>
          {locked && <span className="text-[10px] opacity-75" title="Locked feature — Upgrade required">🔒</span>}
        </span>
        <span className="sh-nav-link__tooltip" aria-hidden="true">
          {item.label} {locked ? '(Locked)' : ''}
        </span>
      </Link>
      {allowPinning && (
        <button
          type="button"
          className={`sh-nav-link__star${pinned ? ' sh-nav-link__star--pinned' : ''}`}
          onClick={(e) => { e.stopPropagation(); toggleFavorite(item.href); }}
          aria-label={`${pinned ? 'Unpin' : 'Pin'} ${item.label}`}
          aria-pressed={pinned}
          title={pinned ? 'Unpin from favorites' : 'Pin to favorites'}
        >
          <Star size={14} weight={pinned ? 'fill' : 'regular'} />
        </button>
      )}
    </div>
  );
}

// ─── SectionLabel ─────────────────────────────────────────────────────────────
// In the collapsed rail this collapses to a divider (pure CSS) so group
// separation is preserved without consuming vertical space.

export function SectionLabel({
  label, current,
}: {
  label: string; current?: boolean;
}) {
  return (
    <div className={`sh-sidebar__group-label${current ? ' sh-sidebar__group-label--current' : ''}`}>
      {label}
    </div>
  );
}
