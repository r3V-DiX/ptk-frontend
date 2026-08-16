import {
  SquaresFour,
  Users,
  Buildings,
  Wrench,
  CreditCard,
  ClipboardText,
  Heartbeat,
} from '@phosphor-icons/react';

export interface AdminNavItem {
  href:  string;
  label: string;
  icon:  React.ReactNode;
}

export interface AdminNavSection {
  label: string;
  items: AdminNavItem[];
}

export const NAV_SECTIONS: AdminNavSection[] = [
  {
    label: 'Platform Governance',
    items: [
      { href: '/admin/dashboard',     label: 'Overview',             icon: <SquaresFour   size={16} weight="regular" /> },
      { href: '/admin/users',         label: 'Users',                icon: <Users         size={16} weight="regular" /> },
      { href: '/admin/organizations', label: 'Organizations',        icon: <Buildings     size={16} weight="regular" /> },
      { href: '/admin/tools',         label: 'Scanner Fleet',        icon: <Wrench        size={16} weight="regular" /> },
      { href: '/admin/plans',         label: 'Plans & Entitlements', icon: <CreditCard    size={16} weight="regular" /> },
    ],
  },
  {
    label: 'Security & Operations',
    items: [
      { href: '/admin/audit-logs',    label: 'Audit & Security',     icon: <ClipboardText size={16} weight="regular" /> },
      { href: '/admin/health',        label: 'System Health',        icon: <Heartbeat     size={16} weight="regular" /> },
    ],
  },
];
