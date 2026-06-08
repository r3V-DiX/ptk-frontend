'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard, Activity, Layers, Calendar, AlertTriangle, Crosshair,
  FileBarChart, Wrench, Briefcase, Users, ShieldCheck, User, Settings, Shield,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface NavItem {
  href:   string;
  label:  string;
  exact?: boolean;
  icon:   React.ReactNode;
}

// ─── Nav groups ───────────────────────────────────────────────────────────────

export const NAV_MAIN: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', exact: true, icon: <LayoutDashboard size={18} strokeWidth={1.5} /> },
];

export const NAV_SECURITY: NavItem[] = [
  { href: '/dashboard/scans',           label: 'Scans',      icon: <Activity size={18} strokeWidth={1.5} />      },
  { href: '/dashboard/bulk-scans',      label: 'Bulk Scans', icon: <Layers size={18} strokeWidth={1.5} />        },
  { href: '/dashboard/scheduled-scans', label: 'Scheduled',  icon: <Calendar size={18} strokeWidth={1.5} />      },
  { href: '/dashboard/findings',        label: 'Findings',   icon: <AlertTriangle size={18} strokeWidth={1.5} /> },
  { href: '/dashboard/targets',         label: 'Targets',    icon: <Crosshair size={18} strokeWidth={1.5} />     },
];

export const NAV_REPORTS: NavItem[] = [
  { href: '/dashboard/reports', label: 'Reports', icon: <FileBarChart size={18} strokeWidth={1.5} /> },
  { href: '/dashboard/tools',   label: 'Tools',   icon: <Wrench size={18} strokeWidth={1.5} />       },
];

export const NAV_MANAGE: NavItem[] = [
  { href: '/dashboard/engagements', label: 'Engagements', icon: <Briefcase size={18} strokeWidth={1.5} /> },
  { href: '/dashboard/clients',     label: 'Clients',     icon: <Users size={18} strokeWidth={1.5} />     },
];

export const NAV_SYSTEM: NavItem[] = [
  { href: '/dashboard/profile',  label: 'Profile',  icon: <User size={18} strokeWidth={1.5} />     },
  { href: '/dashboard/settings', label: 'Settings', icon: <Settings size={18} strokeWidth={1.5} /> },
  { href: '/privacy-center',     label: 'Privacy',  icon: <Shield size={18} strokeWidth={1.5} />   },
];

export const NAV_ADMIN: NavItem = {
  href: '/dashboard/admin', label: 'Admin', icon: <ShieldCheck size={18} strokeWidth={1.5} />,
};

// ─── NavLink ──────────────────────────────────────────────────────────────────

export function NavLink({
  item, active, collapsed, onNavigate,
}: {
  item: NavItem; active: boolean; collapsed: boolean; onNavigate?: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  const iconColor = active
    ? 'var(--accent-primary)'
    : hovered
      ? 'var(--text-primary)'
      : 'var(--text-muted)';

  const bgColor = active
    ? 'var(--accent-subtle)'
    : hovered
      ? 'var(--bg-elevated)'
      : 'transparent';

  const labelColor = active || hovered
    ? 'var(--text-primary)'
    : 'var(--text-secondary)';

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
        fontWeight:     active ? 600 : 400,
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

// ─── Section label ────────────────────────────────────────────────────────────

export function SectionLabel({ label, collapsed, first }: { label: string; collapsed: boolean; first?: boolean }) {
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
