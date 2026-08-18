'use client';

import React from 'react';
import {
  LayoutGrid,
  Users,
  Building2,
  Wrench,
  CreditCard,
  ClipboardList,
  HeartPulse,
} from 'lucide-react';
import type { NavWorkspace } from './Sidebar-nav';

export const ADMIN_NAV_WORKSPACES: NavWorkspace[] = [
  {
    label: 'Platform Governance',
    items: [
      { href: '/admin/dashboard',     label: 'Overview',             exact: true, icon: <LayoutGrid    size={18} /> },
      { href: '/admin/users',         label: 'Users',                icon: <Users         size={18} /> },
      { href: '/admin/organizations', label: 'Organizations',        icon: <Building2     size={18} /> },
      { href: '/admin/tools',         label: 'Scanner Fleet',        icon: <Wrench        size={18} /> },
      { href: '/admin/plans',         label: 'Plans & Entitlements', icon: <CreditCard    size={18} /> },
    ],
  },
  {
    label: 'Security & Operations',
    items: [
      { href: '/admin/audit-logs',    label: 'Audit & Security',     icon: <ClipboardList size={18} /> },
      { href: '/admin/health',        label: 'System Health',        icon: <HeartPulse    size={18} /> },
    ],
  },
];
