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
    label: 'Assets & Operations',
    description: 'Targets, scans, tools & schedules',
    icon: <Crosshair size={16} strokeWidth={1.5} />,
    keywords: ['assets', 'targets', 'scans', 'exposure', 'schedules', 'bulk', 'tools'],
  },
  {
    id: 'vulnerabilities',
    label: 'Security',
    description: 'Findings & intelligence',
    icon: <AlertTriangle size={16} strokeWidth={1.5} />,
    keywords: ['security', 'vulnerabilities', 'findings', 'issues', 'cves', 'intelligence', 'exploits', 'graph'],
  },
  {
    id: 'reporting',
    label: 'Reporting',
    description: 'Security & compliance reports',
    icon: <FileBarChart size={16} strokeWidth={1.5} />,
    keywords: ['reporting', 'reports', 'exports', 'audit', 'compliance'],
  },
  {
    id: 'administration',
    label: 'Configuration',
    description: 'Organization & workspace settings',
    icon: <Settings size={16} strokeWidth={1.5} />,
    keywords: ['configuration', 'organization', 'settings', 'admin', 'profile'],
  },
];

export function getWorkspaceMeta(id: WorkspaceId): WorkspaceMeta {
  return WORKSPACES.find((w) => w.id === id) ?? WORKSPACES[0];
}
