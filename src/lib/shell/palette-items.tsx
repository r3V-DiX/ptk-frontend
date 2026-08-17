'use client';

// ─── Command Palette Static Items ────────────────────────────────────────────
// Extracted to keep CommandPalette.tsx under 350 lines.

import React from 'react';
import {
  LayoutDashboard, Crosshair, AlertTriangle, Activity, Layers, Calendar,
  FileBarChart, Briefcase, Users, Wrench, User, Settings, ShieldCheck,
  Plus, FileText, Target, Clock, Network, Building2,
} from 'lucide-react';

export type ItemCategory = 'context' | 'navigation' | 'action' | 'recent' | 'ai' | 'workspace';

export interface PaletteItem {
  id:        string;
  label:     string;
  sublabel?: string;
  category:  ItemCategory;
  icon:      React.ReactNode;
  href?:     string;
  action?:   () => void;
  keywords:  string[];
  badge?:    string;
  pinned?:   boolean;
}

export const NAV_ITEMS: PaletteItem[] = [
  { id: 'nav-dashboard',       label: 'Dashboard',       sublabel: 'Overview & security score',   category: 'navigation', href: '/dashboard',                  icon: <LayoutDashboard size={14} strokeWidth={1.5} />, keywords: ['home', 'overview', 'dashboard', 'score']              },
  { id: 'nav-targets',         label: 'Targets',         sublabel: 'Asset & exposure management', category: 'navigation', href: '/dashboard/targets',           icon: <Crosshair size={14} strokeWidth={1.5} />,       keywords: ['assets', 'hosts', 'domains', 'targets', 'exposure']   },
  { id: 'nav-scans',           label: 'Scans',           sublabel: 'Security scan runs',          category: 'navigation', href: '/dashboard/scans',             icon: <Activity size={14} strokeWidth={1.5} />,        keywords: ['scans', 'scanning', 'runs', 'nmap', 'nuclei']         },
  { id: 'nav-bulk-scans',      label: 'Bulk Scans',      sublabel: 'Mass scanning operations',    category: 'navigation', href: '/dashboard/bulk-scans',        icon: <Layers size={14} strokeWidth={1.5} />,          keywords: ['bulk', 'mass', 'multiple scans', 'batch']             },
  { id: 'nav-scheduled',       label: 'Scheduled Scans', sublabel: 'Automated scan schedules',    category: 'navigation', href: '/dashboard/scheduled-scans',   icon: <Calendar size={14} strokeWidth={1.5} />,        keywords: ['schedule', 'cron', 'recurring', 'automated']          },
  { id: 'nav-tools',           label: 'Tools',           sublabel: 'nmap, nuclei, and more',      category: 'navigation', href: '/dashboard/tools',             icon: <Wrench size={14} strokeWidth={1.5} />,          keywords: ['tools', 'nmap', 'nuclei', 'scanner', 'modules']       },
  { id: 'nav-findings',        label: 'Findings',        sublabel: 'Vulnerabilities & issues',    category: 'navigation', href: '/dashboard/findings',          icon: <AlertTriangle size={14} strokeWidth={1.5} />,   keywords: ['vulnerabilities', 'issues', 'findings', 'cves', 'bugs'] },
  { id: 'nav-threat-graph',    label: 'Threat Graph',    sublabel: 'Interactive attack topology', category: 'navigation', href: '/dashboard/graph',             icon: <Network size={14} strokeWidth={1.5} />,         keywords: ['threat graph', 'graph', 'topology', 'attack map']      },
  { id: 'nav-engagements',     label: 'Engagements',     sublabel: 'Pentest project scoping',     category: 'navigation', href: '/dashboard/engagements',       icon: <Briefcase size={14} strokeWidth={1.5} />,       keywords: ['engagements', 'projects', 'pentest', 'scope']         },
  { id: 'nav-clients',         label: 'Clients',         sublabel: 'Customer organizations',      category: 'navigation', href: '/dashboard/clients',           icon: <Users size={14} strokeWidth={1.5} />,           keywords: ['clients', 'customers', 'organizations', 'orgs']       },
  { id: 'nav-reports',         label: 'Reports',         sublabel: 'PDF, DOCX & CSV exports',     category: 'navigation', href: '/dashboard/reports',           icon: <FileBarChart size={14} strokeWidth={1.5} />,    keywords: ['reports', 'pdf', 'export', 'documents', 'download']   },
  { id: 'nav-organization',    label: 'Organization',    sublabel: 'Org policy, team & seats',    category: 'navigation', href: '/dashboard/org-settings',      icon: <Building2 size={14} strokeWidth={1.5} />,       keywords: ['org', 'organization', 'team', 'members', 'seats']      },
  { id: 'nav-settings',        label: 'Settings',        sublabel: 'App preferences',             category: 'navigation', href: '/dashboard/settings',          icon: <Settings size={14} strokeWidth={1.5} />,        keywords: ['settings', 'preferences', 'config', 'options']        },
  { id: 'nav-profile',         label: 'Profile',         sublabel: 'Account settings',            category: 'navigation', href: '/dashboard/profile',           icon: <User size={14} strokeWidth={1.5} />,            keywords: ['profile', 'account', 'user', 'me', 'avatar']          },
  { id: 'nav-admin',           label: 'Admin Portal',    sublabel: 'User & feature management',   category: 'navigation', href: '/admin/dashboard',             icon: <ShieldCheck size={14} strokeWidth={1.5} />,     keywords: ['admin', 'administration', 'manage', 'portal', 'users'] },
];

export const ACTION_ITEMS: PaletteItem[] = [
  { id: 'act-new-scan',        label: 'New Scan',            sublabel: 'Start scanning a target',   category: 'action', href: '/dashboard/scans/new',           icon: <Plus size={14} strokeWidth={2} />,              keywords: ['new scan', 'start scan', 'create scan', 'run'],  pinned: true  },
  { id: 'act-schedule',        label: 'Schedule Scan',       sublabel: 'Set up recurring scan',     category: 'action', href: '/dashboard/scheduled-scans/new', icon: <Calendar size={14} strokeWidth={1.5} />,        keywords: ['schedule', 'new schedule', 'recurring', 'cron']        },
  { id: 'act-add-target',      label: 'Add Target',          sublabel: 'Register a new asset',      category: 'action', href: '/dashboard/targets',             icon: <Target size={14} strokeWidth={1.5} />,          keywords: ['add target', 'new target', 'asset', 'register']        },
  { id: 'act-new-engagement',  label: 'New Engagement',      sublabel: 'Create project scope',      category: 'action', href: '/dashboard/engagements',         icon: <Briefcase size={14} strokeWidth={1.5} />,       keywords: ['engagement', 'project', 'scope', 'pentest']           },
  { id: 'act-gen-report',      label: 'Generate Report',     sublabel: 'Export findings as PDF',    category: 'action', href: '/dashboard/reports',             icon: <FileText size={14} strokeWidth={1.5} />,        keywords: ['report', 'generate', 'export', 'pdf', 'create']       },
];

// ─── Recent pages store ───────────────────────────────────────────────────────

const RECENTS_KEY = 'ptk_recent_pages';
const MAX_RECENTS = 5;

export interface RecentPage { href: string; label: string; ts: number }

export function loadRecents(): RecentPage[] {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem(RECENTS_KEY) ?? '[]') as RecentPage[]; }
  catch { return []; }
}

export function recordRecentPage(href: string, label: string) {
  if (typeof window === 'undefined') return;
  try {
    const pages = loadRecents().filter(p => p.href !== href);
    pages.unshift({ href, label, ts: Date.now() });
    localStorage.setItem(RECENTS_KEY, JSON.stringify(pages.slice(0, MAX_RECENTS)));
  } catch { /* non-fatal */ }
}

export function buildRecentItems(recents: RecentPage[]): PaletteItem[] {
  return recents.map(p => ({
    id:       `recent-${p.href}`,
    label:    p.label,
    sublabel: p.href,
    category: 'recent' as ItemCategory,
    href:     p.href,
    icon:     <Clock size={14} strokeWidth={1.5} />,
    keywords: [p.label, p.href],
  }));
}

// ─── Fuzzy match ──────────────────────────────────────────────────────────────

export function fuzzyMatch(query: string, item: PaletteItem): boolean {
  if (!query) return true;
  const text = [item.label, item.sublabel ?? '', ...item.keywords].join(' ').toLowerCase();
  return query.toLowerCase().split(' ').every(w => w === '' || text.includes(w));
}
