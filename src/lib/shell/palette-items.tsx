'use client';
// src/lib/shell/palette-items.tsx
// Command Palette Items Registry — Phosphor Icons & Hallmark Tokens

import React from 'react';
import {
  SquaresFour,
  Crosshair,
  WarningCircle,
  Pulse,
  Stack,
  CalendarBlank,
  ChartBar,
  Briefcase,
  Users,
  Wrench,
  User,
  Gear,
  ShieldCheck,
  Plus,
  FileText,
  Clock,
  GitFork,
  Buildings,
  Sparkle,
} from '@phosphor-icons/react';

export type ItemCategory = 'context' | 'navigation' | 'action' | 'recent' | 'ai' | 'workspace';

export interface PaletteItem {
  id: string;
  label: string;
  sublabel?: string;
  category: ItemCategory;
  icon: React.ReactNode;
  href?: string;
  action?: () => void;
  keywords: string[];
  badge?: string;
  pinned?: boolean;
}

export const AI_ITEMS: PaletteItem[] = [
  {
    id: 'ai-open-copilot',
    label: 'Open AI Security Copilot',
    sublabel: 'Interactive chat for vulnerability analysis, script generation & investigation',
    category: 'ai',
    icon: <Sparkle size={15} weight="fill" color="var(--accent-primary)" />,
    keywords: ['ai', 'copilot', 'chat', 'ask', 'prompt', 'assistant', 'gpt', 'llm', '?'],
  },
  {
    id: 'ai-explain-posture',
    label: 'Analyze Workspace Security Posture',
    sublabel: 'Generate comprehensive risk breakdown & exposure score diagnosis',
    category: 'ai',
    icon: <Sparkle size={15} weight="fill" color="var(--accent-primary)" />,
    keywords: ['ai', 'posture', 'risk', 'score', 'analysis', 'analyze', 'audit', '?'],
  },
  {
    id: 'ai-remediation-guide',
    label: 'Generate Remediation Guidance',
    sublabel: 'Produce step-by-step patch verification & config mitigation guides',
    category: 'ai',
    icon: <Sparkle size={15} weight="fill" color="var(--accent-primary)" />,
    keywords: ['ai', 'remediation', 'fix', 'patch', 'mitigation', 'guide', 'steps', '?'],
  },
  {
    id: 'ai-exploit-poc',
    label: 'Draft Proof of Concept & Attack Vector',
    sublabel: 'Simulate exploitation vectors and test defense mechanisms',
    category: 'ai',
    icon: <Sparkle size={15} weight="fill" color="var(--accent-primary)" />,
    keywords: ['ai', 'poc', 'exploit', 'attack', 'vector', 'path', 'payload', '?'],
  },
];

export const NAV_ITEMS: PaletteItem[] = [
  {
    id: 'nav-dashboard',
    label: 'Dashboard',
    sublabel: 'Overview & security posture score',
    category: 'navigation',
    href: '/dashboard',
    icon: <SquaresFour size={15} />,
    keywords: ['home', 'overview', 'dashboard', 'score', '/'],
  },
  {
    id: 'nav-targets',
    label: 'Targets',
    sublabel: 'Asset inventory & exposure perimeter',
    category: 'navigation',
    href: '/dashboard/targets',
    icon: <Crosshair size={15} />,
    keywords: ['assets', 'hosts', 'domains', 'targets', 'exposure', '/'],
  },
  {
    id: 'nav-scans',
    label: 'Scans',
    sublabel: 'Security scan jobs & execution logs',
    category: 'navigation',
    href: '/dashboard/scans',
    icon: <Pulse size={15} />,
    keywords: ['scans', 'scanning', 'runs', 'nmap', 'nuclei', '/'],
  },
  {
    id: 'nav-bulk-scans',
    label: 'Bulk Scans',
    sublabel: 'Mass multi-target scanning operations',
    category: 'navigation',
    href: '/dashboard/bulk-scans',
    icon: <Stack size={15} />,
    keywords: ['bulk', 'mass', 'multiple scans', 'batch', '/'],
  },
  {
    id: 'nav-scheduled',
    label: 'Scheduled Scans',
    sublabel: 'Automated recurring scan cron schedules',
    category: 'navigation',
    href: '/dashboard/scheduled-scans',
    icon: <CalendarBlank size={15} />,
    keywords: ['schedule', 'cron', 'recurring', 'automated', '/'],
  },
  {
    id: 'nav-tools',
    label: 'Tools Arsenal',
    sublabel: 'Security scanner modules (Port Scanner, Vuln Scanner, Web Scanner)',
    category: 'navigation',
    href: '/dashboard/tools',
    icon: <Wrench size={15} />,
    keywords: ['tools', 'port scanner', 'vuln scanner', 'scanner', 'modules', 'arsenal', '/'],
  },
  {
    id: 'nav-findings',
    label: 'Findings & Vulns',
    sublabel: 'Vulnerability triage console & CVEs',
    category: 'navigation',
    href: '/dashboard/findings',
    icon: <WarningCircle size={15} />,
    keywords: ['vulnerabilities', 'issues', 'findings', 'cves', 'bugs', 'triage', '/'],
  },
  {
    id: 'nav-threat-graph',
    label: 'Threat Graph',
    sublabel: 'Interactive attack topology & blast radius',
    category: 'navigation',
    href: '/dashboard/graph',
    icon: <GitFork size={15} />,
    keywords: ['threat graph', 'graph', 'topology', 'attack map', 'blast radius', '/'],
  },
  {
    id: 'nav-engagements',
    label: 'Engagements',
    sublabel: 'Pentest project scoping & team milestones',
    category: 'navigation',
    href: '/dashboard/engagements',
    icon: <Briefcase size={15} />,
    keywords: ['engagements', 'projects', 'pentest', 'scope', '/'],
  },
  {
    id: 'nav-clients',
    label: 'Clients',
    sublabel: 'Customer organizations & client portfolios',
    category: 'navigation',
    href: '/dashboard/clients',
    icon: <Users size={15} />,
    keywords: ['clients', 'customers', 'organizations', 'orgs', '/'],
  },
  {
    id: 'nav-reports',
    label: 'Reports & Exports',
    sublabel: 'PDF, DOCX & CSV compliance export generator',
    category: 'navigation',
    href: '/dashboard/reports',
    icon: <ChartBar size={15} />,
    keywords: ['reports', 'pdf', 'export', 'documents', 'download', '/'],
  },
  {
    id: 'nav-organization',
    label: 'Organization Settings',
    sublabel: 'Team members, seats, posture & policies',
    category: 'navigation',
    href: '/dashboard/org-settings',
    icon: <Buildings size={15} />,
    keywords: ['org', 'organization', 'team', 'members', 'seats', 'policy', '/'],
  },
  {
    id: 'nav-settings',
    label: 'Settings',
    sublabel: 'Application preferences & API keys',
    category: 'navigation',
    href: '/dashboard/settings',
    icon: <Gear size={15} />,
    keywords: ['settings', 'preferences', 'config', 'options', 'api keys', '/'],
  },
  {
    id: 'nav-profile',
    label: 'Profile',
    sublabel: 'Account details & security credentials',
    category: 'navigation',
    href: '/dashboard/profile',
    icon: <User size={15} />,
    keywords: ['profile', 'account', 'user', 'me', 'avatar', '/'],
  },
  {
    id: 'nav-admin',
    label: 'Admin Portal',
    sublabel: 'Platform user & feature administration',
    category: 'navigation',
    href: '/admin/dashboard',
    icon: <ShieldCheck size={15} />,
    keywords: ['admin', 'administration', 'manage', 'portal', 'users', '/'],
  },
];

export const ACTION_ITEMS: PaletteItem[] = [
  {
    id: 'act-new-scan',
    label: 'New Scan',
    sublabel: 'Launch automated scanner against a target',
    category: 'action',
    href: '/dashboard/scans/new',
    icon: <Plus size={15} weight="bold" />,
    keywords: ['new scan', 'start scan', 'create scan', 'run', '>'],
    pinned: true,
  },
  {
    id: 'act-schedule',
    label: 'Schedule Scan',
    sublabel: 'Set up recurring automated cron scans',
    category: 'action',
    href: '/dashboard/scheduled-scans/new',
    icon: <CalendarBlank size={15} />,
    keywords: ['schedule', 'new schedule', 'recurring', 'cron', '>'],
  },
  {
    id: 'act-add-target',
    label: 'Add Target Asset',
    sublabel: 'Register domain, IP, or CIDR to workspace',
    category: 'action',
    href: '/dashboard/targets',
    icon: <Crosshair size={15} />,
    keywords: ['add target', 'new target', 'asset', 'register', '>'],
  },
  {
    id: 'act-new-engagement',
    label: 'New Engagement',
    sublabel: 'Create scoped security audit project',
    category: 'action',
    href: '/dashboard/engagements',
    icon: <Briefcase size={15} />,
    keywords: ['engagement', 'project', 'scope', 'pentest', '>'],
  },
  {
    id: 'act-gen-report',
    label: 'Generate Report',
    sublabel: 'Compile executive PDF vulnerability report',
    category: 'action',
    href: '/dashboard/reports',
    icon: <FileText size={15} />,
    keywords: ['report', 'generate', 'export', 'pdf', 'create', '>'],
  },
];

// ─── Recent pages store ───────────────────────────────────────────────────────

const RECENTS_KEY = 'ptk_recent_pages';
const MAX_RECENTS = 5;

export interface RecentPage {
  href: string;
  label: string;
  ts: number;
}

export function loadRecents(): RecentPage[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(RECENTS_KEY) ?? '[]') as RecentPage[];
  } catch {
    return [];
  }
}

export function recordRecentPage(href: string, label: string) {
  if (typeof window === 'undefined') return;
  try {
    const pages = loadRecents().filter((p) => p.href !== href);
    pages.unshift({ href, label, ts: Date.now() });
    localStorage.setItem(RECENTS_KEY, JSON.stringify(pages.slice(0, MAX_RECENTS)));
  } catch {
    /* non-fatal */
  }
}

export function buildRecentItems(recents: RecentPage[]): PaletteItem[] {
  return recents.map((p) => ({
    id: `recent-${p.href}`,
    label: p.label,
    sublabel: p.href,
    category: 'recent' as ItemCategory,
    href: p.href,
    icon: <Clock size={15} />,
    keywords: [p.label, p.href],
  }));
}

// ─── Fuzzy match ──────────────────────────────────────────────────────────────

export function fuzzyMatch(query: string, item: PaletteItem): boolean {
  if (!query) return true;
  const q = query.toLowerCase().trim();
  const text = [item.label, item.sublabel ?? '', ...item.keywords].join(' ').toLowerCase();
  return q.split(' ').every((w) => w === '' || text.includes(w));
}
