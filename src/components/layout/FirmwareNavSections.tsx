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
    label: 'Firmware Intelligence',
    items: [
      { href: '/firmware/dashboard', label: 'Overview',             exact: true, icon: <LayoutGrid  size={17} strokeWidth={2.2} /> },
      { href: '/firmware/assets',    label: 'Firmware Fleet',                    icon: <Cpu         size={17} strokeWidth={2.2} /> },
      { href: '/firmware/audits',    label: 'Audit Runs & Queue',                icon: <Activity    size={17} strokeWidth={2.2} /> },
    ],
  },
  {
    label: 'Deep Static Analysis',
    items: [
      { href: '/firmware/mitigations', label: 'Binary Mitigations',              icon: <ShieldCheck size={17} strokeWidth={2.2} /> },
      { href: '/firmware/secrets',     label: 'Secrets & Key Hunter',            icon: <Key         size={17} strokeWidth={2.2} /> },
      { href: '/firmware/sbom',        label: 'SBOM & Supply Chain',             icon: <Package     size={17} strokeWidth={2.2} /> },
    ],
  },
  {
    label: 'Governance & Exports',
    items: [
      { href: '/firmware/compliance',  label: 'CRA & NIST Compliance',           icon: <ShieldAlert size={17} strokeWidth={2.2} /> },
      { href: '/firmware/reports',     label: 'Executive Reports',               icon: <FileText    size={17} strokeWidth={2.2} /> },
    ],
  },
];
