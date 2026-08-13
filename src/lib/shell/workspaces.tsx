'use client';

// src/lib/shell/workspaces.tsx
// Workspace metadata — maps WorkspaceId → the IA module's label, description,
// icon, and search keywords. Consumed by the WorkspaceSwitcher, the sidebar
// (active-module emphasis), and the command palette (org/workspace commands).

import React from 'react';
import {
  LayoutDashboard, Crosshair, AlertTriangle, FileBarChart, Settings,
} from 'lucide-react';
import { type WorkspaceId } from '@/lib/store/workspaceStore';

export interface WorkspaceMeta {
  id: WorkspaceId;
  label: string;
  description: string;
  icon: React.ReactNode;
  keywords: string[];
}

export const WORKSPACES: WorkspaceMeta[] = [
  {
    id: 'overview',
    label: 'Overview',
    description: 'Dashboard & security posture',
    icon: <LayoutDashboard size={16} strokeWidth={1.5} />,
    keywords: ['overview', 'dashboard', 'home', 'score', 'posture'],
  },
  {
    id: 'assets',
    label: 'Assets',
    description: 'Targets, scans & schedules',
    icon: <Crosshair size={16} strokeWidth={1.5} />,
    keywords: ['assets', 'targets', 'scans', 'exposure', 'schedules', 'bulk'],
  },
  {
    id: 'vulnerabilities',
    label: 'Vulnerabilities',
    description: 'Findings & threat graph',
    icon: <AlertTriangle size={16} strokeWidth={1.5} />,
    keywords: ['vulnerabilities', 'findings', 'issues', 'cves', 'graph'],
  },
  {
    id: 'reporting',
    label: 'Reporting',
    description: 'Reports, engagements & clients',
    icon: <FileBarChart size={16} strokeWidth={1.5} />,
    keywords: ['reporting', 'reports', 'engagements', 'clients', 'exports'],
  },
  {
    id: 'administration',
    label: 'Administration',
    description: 'Tools, org, profile & settings',
    icon: <Settings size={16} strokeWidth={1.5} />,
    keywords: ['administration', 'tools', 'organization', 'profile', 'settings', 'admin'],
  },
];

export function getWorkspaceMeta(id: WorkspaceId): WorkspaceMeta {
  return WORKSPACES.find((w) => w.id === id) ?? WORKSPACES[0];
}
