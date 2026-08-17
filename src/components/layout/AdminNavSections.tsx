'use client';

import React from 'react';
import {
  SquaresFour,
  Users,
  Buildings,
  Wrench,
  CreditCard,
  ClipboardText,
  Heartbeat,
} from '@phosphor-icons/react';
import type { NavWorkspace } from './Sidebar-nav';

export const ADMIN_NAV_WORKSPACES: NavWorkspace[] = [
  {
    label: 'Platform Governance',
    items: [
      { href: '/admin/dashboard',     label: 'Overview',             exact: true, icon: <SquaresFour   size={18} weight="regular" /> },
      { href: '/admin/users',         label: 'Users',                icon: <Users         size={18} weight="regular" /> },
      { href: '/admin/organizations', label: 'Organizations',        icon: <Buildings     size={18} weight="regular" /> },
      { href: '/admin/tools',         label: 'Scanner Fleet',        icon: <Wrench        size={18} weight="regular" /> },
      { href: '/admin/plans',         label: 'Plans & Entitlements', icon: <CreditCard    size={18} weight="regular" /> },
    ],
  },
  {
    label: 'Security & Operations',
    items: [
      { href: '/admin/audit-logs',    label: 'Audit & Security',     icon: <ClipboardText size={18} weight="regular" /> },
      { href: '/admin/health',        label: 'System Health',        icon: <Heartbeat     size={18} weight="regular" /> },
    ],
  },
];
