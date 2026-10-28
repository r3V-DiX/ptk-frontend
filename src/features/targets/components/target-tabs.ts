// src/features/targets/components/target-tabs.ts
// Pure tab-key logic for the Target Details page (no React / no path aliases,
// so it can be unit-tested directly with `node --test`).
//
// Tab consolidation (10 → 7 for standalone targets):
//   risk, ai-summary → folded into Intelligence (as scroll-to sections)
//   timeline         → folded into Scans ("Scans & Timeline")

/** Tabs that are rendered in the tab bar. */
export type VisibleTab =
    | 'overview'
    | 'subdomains'
    | 'findings'
    | 'scans'
    | 'surface'
    | 'credentials'
    | 'intelligence'
    | 'verification';

/** Keys of tabs that no longer exist. Still accepted as navigation targets
 *  (deep links `?tab=risk`, links from Overview cards) and redirected. */
export type LegacyTab = 'risk' | 'timeline' | 'ai-summary';

export type Tab = VisibleTab | LegacyTab;

/** Sections inside the Intelligence tab that a legacy key can scroll to. */
export type IntelligenceSection = 'risk' | 'ai-summary';

export interface ResolvedTab {
    tab: VisibleTab;
    section: IntelligenceSection | null;
}

const STANDALONE_TABS: readonly VisibleTab[] = [
    'overview', 'findings', 'surface', 'scans', 'intelligence', 'credentials', 'verification',
];

const GROUP_TABS: readonly VisibleTab[] = [
    'overview', 'subdomains', 'findings', 'surface', 'scans', 'intelligence',
];

/** Ordered tab keys shown for a target. */
export function getTabKeys(isGroup: boolean): readonly VisibleTab[] {
    return isGroup ? GROUP_TABS : STANDALONE_TABS;
}

/**
 * Map any requested tab key (URL param, in-page link, legacy key) to a tab that
 * exists for this target type. Unknown or unavailable keys fall back to Overview.
 */
export function resolveTab(raw: string | null | undefined, isGroup: boolean): ResolvedTab {
    let section: IntelligenceSection | null = null;
    let key = raw ?? 'overview';

    if (key === 'risk')            { key = 'intelligence'; section = 'risk'; }
    else if (key === 'ai-summary') { key = 'intelligence'; section = 'ai-summary'; }
    else if (key === 'timeline')   { key = 'scans'; }

    const allowed = getTabKeys(isGroup) as readonly string[];
    if (!allowed.includes(key)) return { tab: 'overview', section: null };
    return { tab: key as VisibleTab, section };
}
