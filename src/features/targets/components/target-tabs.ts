// src/features/targets/components/target-tabs.ts
// Pure tab-key logic for the Target Details page (no React / no path aliases,
// so it can be unit-tested directly with `node --test`).
//
// Tab and sub-view state live in the URL (?tab=…&view=…). Existing keys are
// never renamed, only relabelled ("scans" is shown as "Scans"). Keys that no
// longer exist stay valid as navigation targets and are redirected:
//   risk, ai-summary → Intelligence (scroll-to sections)
//   timeline         → Scans
//   credentials      → Access
//   verification     → Access   (also accepts "ownership")

/** Tabs that are rendered in the tab bar. */
export type VisibleTab =
    | 'overview'
    | 'subdomains'
    | 'scans'
    | 'ai-pentest'
    | 'findings'
    | 'surface'
    | 'intelligence'
    | 'access'
    | 'reports';

/** Keys of tabs that no longer exist. Still accepted as navigation targets
 *  (deep links such as `?tab=risk`, links from Overview cards) and redirected. */
export type LegacyTab = 'risk' | 'timeline' | 'ai-summary' | 'credentials' | 'verification' | 'ownership';

export type Tab = VisibleTab | LegacyTab;

/** Sections inside the Intelligence tab that a legacy key can scroll to. */
export type IntelligenceSection = 'risk' | 'ai-summary';

export type ScansView = 'scans' | 'schedules';
export type AccessView = 'auth-roles';
export type TabView = ScansView | AccessView;

/** Allowed `view` values per tab; the first entry is the default. */
export const TAB_VIEWS: Partial<Record<VisibleTab, readonly TabView[]>> = {
    scans:  ['scans', 'schedules'],
};

export interface ResolvedTab {
    tab: VisibleTab;
    view: TabView | null;
    section: IntelligenceSection | null;
}

const STANDALONE_TABS: readonly VisibleTab[] = [
    'overview', 'scans', 'ai-pentest', 'findings', 'surface', 'intelligence', 'access', 'reports',
];

const GROUP_TABS: readonly VisibleTab[] = [
    'overview', 'subdomains', 'scans', 'findings', 'surface', 'intelligence',
];

/** Ordered tab keys shown for a target. */
export function getTabKeys(isGroup: boolean): readonly VisibleTab[] {
    return isGroup ? GROUP_TABS : STANDALONE_TABS;
}

interface LegacyTarget {
    tab: VisibleTab;
    view?: TabView;
    section?: IntelligenceSection;
}

const LEGACY_TABS: Record<LegacyTab, LegacyTarget> = {
    'risk':         { tab: 'intelligence', section: 'risk' },
    'ai-summary':   { tab: 'intelligence', section: 'ai-summary' },
    'timeline':     { tab: 'scans' },
    'credentials':  { tab: 'access' },
    'verification': { tab: 'access' },
    'ownership':    { tab: 'access' },
};

function isLegacyTab(key: string): key is LegacyTab {
    return Object.prototype.hasOwnProperty.call(LEGACY_TABS, key);
}

/**
 * Map any requested tab key (URL param, in-page link, legacy key) and view to a
 * tab that exists for this target type. Unknown or unavailable tab keys fall
 * back to Overview; an unknown view falls back to the tab's default view.
 */
export function resolveTab(
    raw: string | null | undefined,
    isGroup: boolean,
    rawView?: string | null,
): ResolvedTab {
    const legacy = raw && isLegacyTab(raw) ? LEGACY_TABS[raw] : null;
    const key = legacy?.tab ?? raw ?? 'overview';

    const allowed = getTabKeys(isGroup) as readonly string[];
    if (!allowed.includes(key)) return { tab: 'overview', view: null, section: null };

    const tab = key as VisibleTab;
    const views = TAB_VIEWS[tab] ?? null;
    const normalizedRawView = rawView === 'credentials' ? 'auth-roles' : rawView;
    const requested = views?.find(v => v === normalizedRawView) ?? legacy?.view;
    const view = views ? (requested ?? views[0]) : null;

    return { tab, view, section: legacy?.section ?? null };
}
