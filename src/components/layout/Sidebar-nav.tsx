'use client';

import Link from 'next/link';
import { Star } from 'lucide-react';
import {
  LayoutDashboard,
  Activity,
  Layers,
  Calendar,
  AlertTriangle,
  Crosshair,
  FileBarChart,
  Wrench,
  Briefcase,
  Users,
  ShieldCheck,
  User,
  Settings,
  Search,
  Network,
  Building2,
} from 'lucide-react';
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
// Groups: Overview → Assets → Vulnerabilities → Reporting → Administration
// Routes are unchanged — only grouping/labels reflect product IA.

export const NAV_WORKSPACES: NavWorkspace[] = [
  {
    label: 'Overview',
    items: [
      { href: '/dashboard', label: 'Dashboard', exact: true, icon: <LayoutDashboard size={18} strokeWidth={2} /> },
    ],
  },
  {
    label: 'Assets',
    items: [
      { href: '/dashboard/targets',         label: 'Targets',    icon: <Crosshair size={18} strokeWidth={2} /> },
      { href: '/dashboard/scans',           label: 'Scans',      icon: <Activity  size={18} strokeWidth={2} /> },
      { href: '/dashboard/bulk-scans',      label: 'Bulk Scans', icon: <Layers    size={18} strokeWidth={2} /> },
      { href: '/dashboard/scheduled-scans', label: 'Scheduled',  icon: <Calendar  size={18} strokeWidth={2} /> },
    ],
  },
  {
    label: 'Vulnerabilities',
    items: [
      { href: '/dashboard/findings', label: 'Findings',     icon: <AlertTriangle size={18} strokeWidth={2} /> },
      { href: '/dashboard/graph',    label: 'Threat Graph', icon: <Network       size={18} strokeWidth={2} /> },
    ],
  },
  {
    label: 'Reporting',
    items: [
      { href: '/dashboard/reports',     label: 'Reports',     icon: <FileBarChart size={18} strokeWidth={2} /> },
      { href: '/dashboard/engagements', label: 'Engagements', icon: <Briefcase    size={18} strokeWidth={2} /> },
      { href: '/dashboard/clients',     label: 'Clients',     icon: <Users        size={18} strokeWidth={2} /> },
    ],
  },
  {
    label: 'Administration',
    items: [
      { href: '/dashboard/tools',        label: 'Tools',        icon: <Wrench    size={18} strokeWidth={2} /> },
      { href: '/dashboard/org-settings', label: 'Organization', icon: <Building2 size={18} strokeWidth={2} /> },
      { href: '/dashboard/profile',      label: 'Profile',      icon: <User      size={18} strokeWidth={2} /> },
      { href: '/dashboard/settings',     label: 'Settings',     icon: <Settings  size={18} strokeWidth={2} /> },
    ],
  },
];

export const NAV_MAIN    = NAV_WORKSPACES[0].items;
export const NAV_ASSETS  = NAV_WORKSPACES[1].items;  // Targets, Scans, Bulk, Scheduled
export const NAV_VULNS   = NAV_WORKSPACES[2].items;  // Findings, Threat Graph
export const NAV_REPORTS = NAV_WORKSPACES[3].items.filter(i => i.href === '/dashboard/reports');
export const NAV_MANAGE  = NAV_WORKSPACES[3].items.slice(1); // Engagements, Clients
export const NAV_SYSTEM  = NAV_WORKSPACES[4].items;          // Tools, Organization, Profile, Settings

// Legacy aliases — kept so any external imports don't break
export const NAV_EXPOSURE = NAV_ASSETS;
export const NAV_SECURITY = NAV_ASSETS;

export const NAV_ADMIN: NavItem = {
  href: '/admin/dashboard', label: 'Admin', icon: <ShieldCheck size={18} strokeWidth={2} />,
};

// Search item used in header quick-nav (future command palette)
export const NAV_SEARCH: NavItem = {
  href: '/dashboard/search', label: 'Search', icon: <Search size={18} strokeWidth={2} />,
};

// ─── Flat lookup ──────────────────────────────────────────────────────────────
// Used by the sidebar Favorites + Recent sections to resolve a stored href
// back to a full NavItem (icon + label).

export const NAV_ALL: NavItem[] = [
  ...NAV_WORKSPACES.flatMap(w => w.items),
  NAV_ADMIN,
];

export function findNavItem(href: string): NavItem | undefined {
  return NAV_ALL.find(i => i.href === href);
}

// ─── NavLink ──────────────────────────────────────────────────────────────────
// Styling lives in shell.css — this component only manages state (active,
// pinned) and renders the labelled structure. No inline style mutation.

export function NavLink({
  item, active, onNavigate,
}: {
  item: NavItem; active: boolean; onNavigate?: () => void;
}) {
  const pinned        = useSidebarStore(s => s.isFavorite(item.href));
  const toggleFavorite = useSidebarStore(s => s.toggleFavorite);

  return (
    <div className="sh-nav-link-row">
      <Link
        href={item.href}
        onClick={onNavigate}
        className={`sh-nav-link${active ? ' sh-nav-link--active' : ''}`}
        aria-current={active ? 'page' : undefined}
      >
        {active && <span className="sh-nav-link__indicator" aria-hidden="true" />}
        <span className="sh-nav-link__icon">{item.icon}</span>
        <span className="sh-nav-link__label">{item.label}</span>
        <span className="sh-nav-link__tooltip" aria-hidden="true">{item.label}</span>
      </Link>
      <button
        type="button"
        className={`sh-nav-link__star${pinned ? ' sh-nav-link__star--pinned' : ''}`}
        onClick={(e) => { e.stopPropagation(); toggleFavorite(item.href); }}
        aria-label={`${pinned ? 'Unpin' : 'Pin'} ${item.label}`}
        aria-pressed={pinned}
        title={pinned ? 'Unpin from favorites' : 'Pin to favorites'}
      >
        <Star size={13} strokeWidth={2} fill={pinned ? 'currentColor' : 'none'} />
      </button>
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
