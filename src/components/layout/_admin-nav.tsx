import {
  SquaresFour,
  Users,
  ShieldWarning,
  ClipboardText,
  Scan,
  CalendarCheck,
  LockKey,
  Lightning,
  Wrench,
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
    label: 'Overview',
    items: [
      { href: '/admin/dashboard', label: 'Dashboard',   icon: <SquaresFour size={16} weight="regular" /> },
    ],
  },
  {
    label: 'Management',
    items: [
      { href: '/admin/users',           label: 'Users',            icon: <Users         size={16} weight="regular" /> },
      { href: '/admin/features',        label: 'Features',         icon: <Lightning     size={16} weight="regular" /> },
      { href: '/admin/tools',           label: 'Tools',            icon: <Wrench        size={16} weight="regular" /> },
      { href: '/admin/scans',           label: 'Scans',            icon: <Scan          size={16} weight="regular" /> },
      { href: '/admin/scheduled-scans', label: 'Scheduled Scans',  icon: <CalendarCheck size={16} weight="regular" /> },
    ],
  },
  {
    label: 'Compliance',
    items: [
      { href: '/admin/privacy',     label: 'Privacy',     icon: <LockKey       size={16} weight="regular" /> },
      { href: '/admin/audit-logs',  label: 'Audit Logs',  icon: <ClipboardText size={16} weight="regular" /> },
      { href: '/admin/system-logs', label: 'System Logs', icon: <ShieldWarning size={16} weight="regular" /> },
    ],
  },
];
