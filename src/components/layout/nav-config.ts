// src/components/layout/nav-config.ts
// Single source of truth for the app sidebar and the top-right profile menu.
// Pure data + helpers (no React, no path aliases) so it can be unit-tested
// directly with `node --test`. Icons are referenced by key and resolved in
// nav-icons.tsx. Routes are unchanged — only where they are linked from moves.

export type NavIconKey =
  | 'dashboard'
  | 'organization'
  | 'targets'
  | 'scans'
  | 'allScans'
  | 'bulkScans'
  | 'scheduled'
  | 'aiPentest'
  | 'firmware'
  | 'tools'
  | 'findings'
  | 'intelligence'
  | 'exploits'
  | 'threatGraph'
  | 'pqc'
  | 'reports';

/** Entitlement flags that lock a link (non-admins only). */
export type NavLockFeature = 'bulk_scans' | 'threat_graph' | 'pqc';

export interface NavLinkConfig {
  href: string;
  label: string;
  icon: NavIconKey;
  /** Match the pathname exactly instead of by prefix. */
  exact?: boolean;
  /** Extra path prefixes that also mark this link as the current page. */
  matches?: readonly string[];
  lockedBy?: NavLockFeature;
  /** Rendered for organization members only. */
  orgMemberOnly?: boolean;
  /** Anchor for the onboarding tour (data-tour). */
  tour?: string;
  /** One-line summary shown on the section landing page. */
  description?: string;
}

/** Collapsible sidebar parent. Its label toggles the children; it never navigates. */
export interface NavGroupConfig {
  id: string;
  label: string;
  icon: NavIconKey;
  /** The group's landing page: the key its favorite is stored under and where the collapsed rail links. */
  href: string;
  children: readonly NavLinkConfig[];
  tour?: string;
}

export type NavEntryConfig = NavLinkConfig | NavGroupConfig;

export function isNavGroup(entry: NavEntryConfig): entry is NavGroupConfig {
  return 'children' in entry;
}

export interface NavSectionConfig {
  id: string;
  /** Matches a workspace label in lib/shell/workspaces.tsx (active-module emphasis). */
  label: string;
  entries: readonly NavEntryConfig[];
}

/** A section landing page (Scans, Intelligence): a title and the existing pages it offers. */
export interface NavHubConfig {
  title: string;
  description: string;
  links: readonly NavLinkConfig[];
}

export const SCANS_HUB: NavHubConfig = {
  title: 'Scans',
  description: 'Run, review and batch your security scans.',
  links: [
    { href: '/dashboard/scans', label: 'All Scans', icon: 'allScans', description: 'Every scan run in this workspace, with status and findings.' },
    { href: '/dashboard/bulk-scans', label: 'Bulk Scans', icon: 'bulkScans', matches: ['/dashboard/scans/bulk'], lockedBy: 'bulk_scans', description: 'Scan many targets in a single batch.' },
  ],
};

export const INTELLIGENCE_HUB: NavHubConfig = {
  title: 'Intelligence',
  description: 'Exploit and threat intelligence for your assets.',
  links: [
    { href: '/dashboard/exploits', label: 'Exploit Intelligence', icon: 'exploits', description: 'Known exploits and exploitability signals for your findings.' },
    { href: '/dashboard/graph', label: 'Threat Graph', icon: 'threatGraph', lockedBy: 'threat_graph', description: 'Attack paths and blast radius across your assets.' },
  ],
};

export const SIDEBAR_NAV: readonly NavSectionConfig[] = [
  {
    id: 'overview',
    label: 'Overview',
    entries: [
      { href: '/dashboard', label: 'Dashboard', icon: 'dashboard', exact: true },
      { href: '/dashboard/org-settings', label: 'Organization', icon: 'organization', orgMemberOnly: true },
    ],
  },
  {
    id: 'assets',
    label: 'Assets & Operations',
    entries: [
      { href: '/dashboard/targets', label: 'Targets', icon: 'targets' },
      {
        id: 'scans',
        label: 'Scans',
        icon: 'scans',
        href: '/dashboard/scans-overview',
        tour: 'nav-scans',
        children: [...SCANS_HUB.links, { href: '/dashboard/scheduled-scans', label: 'Scheduled', icon: 'scheduled' }],
      },
      { href: '/dashboard/ai-pentest', label: 'AI Pentest', icon: 'aiPentest' },
      { href: '/firmware/dashboard', label: 'IoT & Firmware Lab', icon: 'firmware' },
    ],
  },
  {
    id: 'security',
    label: 'Security',
    entries: [
      { href: '/dashboard/findings', label: 'Findings', icon: 'findings' },
      { href: '/dashboard/pqc', label: 'PQC Readiness', icon: 'pqc', lockedBy: 'pqc', description: 'Post-quantum cryptography inventory, CBOM & AI code fixes.' },
      { href: '/threat-studio', label: 'Threat Studio', icon: 'intelligence', description: 'Architecture DFD, STRIDE & pentest verification.' },
      {
        id: 'intelligence',
        label: 'Intelligence',
        icon: 'intelligence',
        href: '/dashboard/intelligence',
        children: INTELLIGENCE_HUB.links,
      },
    ],
  },
  {
    id: 'reporting',
    label: 'Reporting',
    entries: [
      { href: '/dashboard/reports', label: 'Reports', icon: 'reports' },
    ],
  },
];

// ─── Profile menu ─────────────────────────────────────────────────────────────

export type ProfileMenuItemId =
  | 'profile'
  | 'settings'
  | 'billing'
  | 'admin-portal'
  | 'create-org'
  | 'sign-out';

export type ProfileMenuEntryConfig =
  | { kind: 'link'; id: ProfileMenuItemId; label: string; href: string; adminOnly?: boolean }
  | { kind: 'action'; id: ProfileMenuItemId; label: string }
  | { kind: 'divider' };

export const PROFILE_MENU: readonly ProfileMenuEntryConfig[] = [
  { kind: 'link', id: 'profile', label: 'Profile', href: '/dashboard/profile' },
  { kind: 'link', id: 'settings', label: 'Settings', href: '/dashboard/settings' },
  { kind: 'link', id: 'billing', label: 'Plans & Billing', href: '/dashboard/billing' },
  { kind: 'link', id: 'admin-portal', label: 'Admin Portal', href: '/admin/dashboard', adminOnly: true },
  { kind: 'divider' },
  { kind: 'action', id: 'create-org', label: 'Create Organization' },
  { kind: 'divider' },
  { kind: 'action', id: 'sign-out', label: 'Sign Out' },
];

/**
 * Profile menu entries visible to the viewer. Admin-only entries are removed
 * from the result (not merely hidden) so they never reach the markup of other
 * users. This is a UI convenience only — the routes enforce access themselves.
 */
export function getProfileMenu(isPlatformAdmin: boolean): ProfileMenuEntryConfig[] {
  return PROFILE_MENU.filter((e) => e.kind !== 'link' || !e.adminOnly || isPlatformAdmin);
}

// ─── Lookups & active-route matching ──────────────────────────────────────────

/** Every linkable sidebar destination: plain links, group landing pages and group children. */
export function flattenNavLinks(sections: readonly NavSectionConfig[] = SIDEBAR_NAV): NavLinkConfig[] {
  return sections.flatMap((s) =>
    s.entries.flatMap((e) =>
      isNavGroup(e)
        ? [{ href: e.href, label: e.label, icon: e.icon, tour: e.tour }, ...e.children]
        : [e],
    ),
  );
}

export function findNavLink(href: string): NavLinkConfig | undefined {
  return flattenNavLinks().find((l) => l.href === href);
}

/** Find a top-level nav entry (plain link or group) or a child link by href. */
export function findNavEntry(
  href: string,
  sections: readonly NavSectionConfig[] = SIDEBAR_NAV,
): NavEntryConfig | undefined {
  for (const section of sections) {
    for (const entry of section.entries) {
      if (entry.href === href) return entry;
      if (isNavGroup(entry)) {
        const child = entry.children.find((c) => c.href === href);
        if (child) return child;
      }
    }
  }
  return undefined;
}

/** Resolves a saved favorite. Only top-level items (plain links and group parents) can be
 *  favorites; a saved child href, or anything unknown, resolves to nothing. */
export function findFavoriteLink(href: string): NavLinkConfig | undefined {
  const childHrefs = new Set(
    SIDEBAR_NAV.flatMap((s) => s.entries).flatMap((e) => (isNavGroup(e) ? e.children.map((c) => c.href) : [])),
  );
  return childHrefs.has(href) ? undefined : findNavLink(href);
}

function patternLength(pattern: string, pathname: string, exact?: boolean): number {
  if (exact) return pathname === pattern ? pattern.length : -1;
  return pathname === pattern || pathname.startsWith(pattern + '/') ? pattern.length : -1;
}

/**
 * The single link that owns `pathname`: the one with the longest matching
 * pattern (its href or any `matches` prefix). Sibling prefixes such as
 * /dashboard/scans and /dashboard/scans/bulk therefore never both light up.
 */
export function getActiveHref(
  pathname: string,
  links: readonly Pick<NavLinkConfig, 'href' | 'exact' | 'matches'>[],
): string | null {
  let best: { href: string; length: number } | null = null;
  for (const link of links) {
    for (const pattern of [link.href, ...(link.matches ?? [])]) {
      const length = patternLength(pattern, pathname, link.exact);
      if (length > (best?.length ?? -1)) best = { href: link.href, length };
    }
  }
  return best?.href ?? null;
}
