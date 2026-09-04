'use client';

import React from 'react';
import {
  LayoutGrid,
  Cpu,
  Activity,
  ShieldCheck,
  Key,
  Package,
  FileText,
  ShieldAlert,
  Binary,
  Layers,
} from 'lucide-react';
import type { NavWorkspace } from './Sidebar-nav';

export const FIRMWARE_NAV_WORKSPACES: NavWorkspace[] = [
  {
    label: 'Overview',
    items: [
      { href: '/firmware/dashboard', label: 'Dashboard',   exact: true, icon: <LayoutGrid  size={17} strokeWidth={2.2} /> },
      { href: '/firmware/assets',    label: 'Assets',                   icon: <Cpu         size={17} strokeWidth={2.2} /> },
      { href: '/firmware/audits',    label: 'Audits',                   icon: <Activity    size={17} strokeWidth={2.2} /> },
    ],
  },
  {
    label: 'Analysis',
    items: [
      { href: '/firmware/mitigations', label: 'Mitigations',            icon: <ShieldCheck size={17} strokeWidth={2.2} /> },
      { href: '/firmware/secrets',     label: 'Secrets',                icon: <Key         size={17} strokeWidth={2.2} /> },
      { href: '/firmware/sbom',        label: 'SBOM',                   icon: <Package     size={17} strokeWidth={2.2} /> },
    ],
  },
  {
    label: 'Reporting',
    items: [
      { href: '/firmware/compliance',  label: 'Compliance',             icon: <ShieldAlert size={17} strokeWidth={2.2} /> },
      { href: '/firmware/reports',     label: 'Reports',                icon: <FileText    size={17} strokeWidth={2.2} /> },
    ],
  },
];
