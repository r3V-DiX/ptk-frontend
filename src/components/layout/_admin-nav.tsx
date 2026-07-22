import {
  LayoutDashboard, Users, ShieldAlert, ClipboardList,
  Shield, ScanLine, CalendarClock, Lock, Zap, Wrench,
} from 'lucide-react';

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
      { href: '/admin/dashboard', label: 'Dashboard',   icon: <LayoutDashboard size={16} strokeWidth={1.5} /> },
    ],
  },
  {
    label: 'Management',
    items: [
      { href: '/admin/users',           label: 'Users',            icon: <Users        size={16} strokeWidth={1.5} /> },
      { href: '/admin/features',        label: 'Features',         icon: <Zap          size={16} strokeWidth={1.5} /> },
      { href: '/admin/tools',           label: 'Tools',            icon: <Wrench       size={16} strokeWidth={1.5} /> },
      { href: '/admin/scans',           label: 'Scans',            icon: <ScanLine     size={16} strokeWidth={1.5} /> },
      { href: '/admin/scheduled-scans', label: 'Scheduled Scans',  icon: <CalendarClock size={16} strokeWidth={1.5} /> },
    ],
  },
  {
    label: 'Compliance',
    items: [
      { href: '/admin/privacy',     label: 'Privacy',     icon: <Lock        size={16} strokeWidth={1.5} /> },
      { href: '/admin/audit-logs',  label: 'Audit Logs',  icon: <ClipboardList size={16} strokeWidth={1.5} /> },
      { href: '/admin/system-logs', label: 'System Logs', icon: <ShieldAlert  size={16} strokeWidth={1.5} /> },
    ],
  },
];
