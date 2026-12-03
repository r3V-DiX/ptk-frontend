'use client';

import React from 'react';
import {
  LayoutGrid,
  Users,
  Building2,
  Wrench,
  CreditCard,
  Receipt,
  ClipboardList,
  HeartPulse,
  Activity,
  CalendarClock,
  SlidersHorizontal,
  ShieldAlert,
  Box,
  Megaphone,
  Mail,
  Cpu,
  Terminal,
} from 'lucide-react';
import type { NavWorkspace } from './Sidebar-nav';

export const ADMIN_NAV_WORKSPACES: NavWorkspace[] = [
  {
    label: 'Platform Governance',
    items: [
      { href: '/admin/dashboard',     label: 'Overview',             exact: true, icon: <LayoutGrid    size={17} strokeWidth={2.2} /> },
      { href: '/admin/announcements', label: 'Announcements',        icon: <Megaphone     size={17} strokeWidth={2.2} /> },
      { href: '/admin/users',         label: 'Users',                icon: <Users         size={17} strokeWidth={2.2} /> },
      { href: '/admin/organizations', label: 'Organizations',        icon: <Building2     size={17} strokeWidth={2.2} /> },
      { href: '/admin/plans',         label: 'Plans & Entitlements', icon: <CreditCard    size={17} strokeWidth={2.2} /> },
      { href: '/admin/billing',       label: 'Billing & Revenue',    icon: <Receipt       size={17} strokeWidth={2.2} /> },
      { href: '/admin/inquiries',     label: 'Contact Inquiries',    icon: <Mail          size={17} strokeWidth={2.2} /> },
    ],
  },
  {
    label: 'Fleet & Execution',
    items: [
      { href: '/admin/scans',           label: 'Cluster Scans & Queue', icon: <Activity      size={17} strokeWidth={2.2} /> },
      { href: '/admin/scheduled-scans', label: 'Scheduled Scan Fleet',  icon: <CalendarClock size={17} strokeWidth={2.2} /> },
      { href: '/admin/firmware',        label: 'Firmware & IoT Lab',    icon: <Cpu           size={17} strokeWidth={2.2} /> },
      { href: '/admin/tools',           label: 'Scanner Fleet',         icon: <Wrench        size={17} strokeWidth={2.2} /> },
      { href: '/admin/docker',          label: 'Docker & Container Fleet', icon: <Box        size={17} strokeWidth={2.2} /> },
    ],
  },
  {
    label: 'Security & Compliance',
    items: [
      { href: '/admin/features',      label: 'Severity Rules',       icon: <SlidersHorizontal size={17} strokeWidth={2.2} /> },
      { href: '/admin/audit-logs',    label: 'Audit & Security',     icon: <ClipboardList size={17} strokeWidth={2.2} /> },
      { href: '/admin/system-logs',   label: 'System Logs',          icon: <Terminal      size={17} strokeWidth={2.2} /> },
      { href: '/admin/privacy',       label: 'DPDP & Privacy',       icon: <ShieldAlert   size={17} strokeWidth={2.2} /> },
      { href: '/admin/health',        label: 'System Health',        icon: <HeartPulse    size={17} strokeWidth={2.2} /> },
      { href: '/admin/llm-observability', label: 'LLM Observability', icon: <Activity     size={17} strokeWidth={2.2} /> },
    ],
  },
];
