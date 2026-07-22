'use client';

import { useState } from 'react';
import Link from 'next/link';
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
  PenTool,
  FlaskConical,
  Wand2,
  Building2,
} from 'lucide-react';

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

// ─── PEPS 5-workspace navigation structure ───────────────────────────────────
// Structure: Security Command Center → Exposure Management → Security Operations
//            → Reporting & Compliance → Administration
// Routes are unchanged — only grouping/labels follow PEPS spec.

export const NAV_WORKSPACES: NavWorkspace[] = [
  {
    label: 'Security Command Center',
    items: [
      { href: '/dashboard', label: 'Dashboard', exact: true, icon: <LayoutDashboard size={18} strokeWidth={1.5} /> },
    ],
  },
  {
    label: 'Exposure Management',
    items: [
      { href: '/dashboard/targets',  label: 'Targets',  icon: <Crosshair    size={18} strokeWidth={1.5} /> },
      { href: '/dashboard/findings', label: 'Findings', icon: <AlertTriangle size={18} strokeWidth={1.5} /> },
      { href: '/dashboard/graph',    label: 'Threat Graph', icon: <Network  size={18} strokeWidth={1.5} /> },
    ],
  },
  {
    label: 'Security Operations',
    items: [
      { href: '/dashboard/scans',           label: 'Scans',      icon: <Activity  size={18} strokeWidth={1.5} /> },
      { href: '/dashboard/bulk-scans',      label: 'Bulk Scans', icon: <Layers    size={18} strokeWidth={1.5} /> },
      { href: '/dashboard/scheduled-scans', label: 'Scheduled',  icon: <Calendar  size={18} strokeWidth={1.5} /> },
    ],
  },
  {
    label: 'Reporting',
    items: [
      { href: '/dashboard/reports',             label: 'Reports',        icon: <FileBarChart  size={18} strokeWidth={1.5} /> },
      { href: '/dashboard/reports/wizard',      label: 'Report Wizard',  icon: <Wand2         size={18} strokeWidth={1.5} /> },
      { href: '/dashboard/reports/builder/new', label: 'Report Builder', icon: <PenTool       size={18} strokeWidth={1.5} /> },
      { href: '/dashboard/reports/studio',      label: 'Report Studio',  icon: <FlaskConical  size={18} strokeWidth={1.5} /> },
      { href: '/dashboard/engagements',         label: 'Engagements',    icon: <Briefcase    size={18} strokeWidth={1.5} /> },
      { href: '/dashboard/clients',             label: 'Clients',        icon: <Users        size={18} strokeWidth={1.5} /> },
    ],
  },
  {
    label: 'Administration',
    items: [
      { href: '/dashboard/tools',        label: 'Tools',         icon: <Wrench     size={18} strokeWidth={1.5} /> },
      { href: '/dashboard/org-settings', label: 'Organization',  icon: <Building2  size={18} strokeWidth={1.5} /> },
      { href: '/dashboard/profile',      label: 'Profile',       icon: <User       size={18} strokeWidth={1.5} /> },
      { href: '/dashboard/settings',     label: 'Settings',      icon: <Settings   size={18} strokeWidth={1.5} /> },
    ],
  },
];

// Kept for legacy compatibility — internal consumers that still import named
// groups can migrate incrementally; NAV_WORKSPACES is the source of truth.
export const NAV_MAIN      = NAV_WORKSPACES[0].items;
export const NAV_EXPOSURE  = NAV_WORKSPACES[1].items;  // Targets, Findings, Threat Graph
export const NAV_SECURITY  = NAV_WORKSPACES[2].items;
export const NAV_REPORTS   = NAV_WORKSPACES[3].items.filter(i => i.href === '/dashboard/reports');
export const NAV_MANAGE    = NAV_WORKSPACES[3].items.slice(1); // wizard, builder, studio, engagements, clients
export const NAV_SYSTEM    = NAV_WORKSPACES[4].items;          // Tools, Organization, Profile, Settings
export const NAV_ADMIN: NavItem = {
  href: '/admin/dashboard', label: 'Admin', icon: <ShieldCheck size={18} strokeWidth={1.5} />,
};

// Search item used in header quick-nav (future command palette)
export const NAV_SEARCH: NavItem = {
  href: '/dashboard/search', label: 'Search', icon: <Search size={18} strokeWidth={1.5} />,
};

// ─── NavLink ──────────────────────────────────────────────────────────────────

export function NavLink({
  item, active, collapsed, onNavigate,
}: {
  item: NavItem; active: boolean; collapsed: boolean; onNavigate?: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  const iconColor  = active ? 'var(--accent-primary)' : hovered ? 'var(--text-primary)'   : 'var(--text-muted)';
  const bgColor    = active ? 'var(--accent-subtle)'  : hovered ? 'var(--bg-elevated)'    : 'transparent';
  const labelColor = active || hovered                ? 'var(--text-primary)'              : 'var(--text-secondary)';

  return (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      onClick={onNavigate}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display:        'flex',
        alignItems:     'center',
        gap:            10,
        minHeight:      36,
        padding:        collapsed ? '0' : '0 14px',
        borderRadius:   'var(--radius-md)',
        fontSize:       13,
        fontFamily:     'var(--font-sans)',
        fontWeight:     500,
        lineHeight:     '18px',
        textDecoration: 'none',
        letterSpacing:  '-0.01em',
        transition:     'background 150ms ease, color 150ms ease',
        color:          labelColor,
        background:     bgColor,
        justifyContent: collapsed ? 'center' : 'flex-start',
        position:       'relative',
        whiteSpace:     'nowrap',
        overflow:       'hidden',
        marginBottom:   2,
      }}
    >
      {/* Active indicator bar — left edge */}
      {active && !collapsed && (
        <span style={{
          position:     'absolute',
          left:         0,
          top:          6,
          bottom:       6,
          width:        3,
          borderRadius: '0 3px 3px 0',
          background:   'var(--accent-primary)',
          boxShadow:    '0 0 6px var(--accent-primary)',
        }} />
      )}
      <span style={{
        flexShrink:     0,
        display:        'flex',
        alignItems:     'center',
        width:          20,
        justifyContent: 'center',
        color:          iconColor,
        transition:     'color 150ms ease',
      }}>
        {item.icon}
      </span>
      {!collapsed && (
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {item.label}
        </span>
      )}
    </Link>
  );
}

// ─── SectionLabel ─────────────────────────────────────────────────────────────

export function SectionLabel({
  label, collapsed, first,
}: {
  label: string; collapsed: boolean; first?: boolean;
}) {
  if (collapsed) return <div style={{ height: first ? 4 : 16 }} />;
  return (
    <div style={{
      padding:       '0 10px',
      marginTop:     first ? 4 : 20,
      marginBottom:  6,
      fontSize:      'var(--text-xs)',
      fontFamily:    'var(--font-sans)',
      fontWeight:    500,
      letterSpacing: '0.04em',
      textTransform: 'uppercase' as const,
      color:         'var(--text-muted)',
      userSelect:    'none' as const,
    }}>
      {label}
    </div>
  );
}
