import type { ApiTarget } from '@/app/dashboard/targets/shared';

/** A target counts as scored when the list payload carries a score. */
export const hasScore = (t: ApiTarget): boolean => t.stats?.score != null;

/** Never scanned: no scan timestamp and no score in the list payload. */
export const isNeverScanned = (t: ApiTarget): boolean => !t.last_scanned_at && !hasScore(t);

export const openHighCritical = (t: ApiTarget): number =>
    (t.stats?.open_by_severity?.critical ?? 0) + (t.stats?.open_by_severity?.high ?? 0);

/** Score below this is Grade C or worse (same cut-off the overview used before). */
export const AT_RISK_BELOW = 65;

export const isAtRisk = (t: ApiTarget): boolean => hasScore(t) && (t.stats?.score ?? 0) < AT_RISK_BELOW;
export const isHealthy = (t: ApiTarget): boolean => hasScore(t) && (t.stats?.score ?? 0) >= AT_RISK_BELOW;

export interface PortfolioStats {
    total: number;
    atRisk: number;
    healthy: number;
    unscanned: number;
    critHigh: number;
    critHighTargets: number;
    scannedCount: number;
    avgScore: number | null;
}

/** Same sources and formulas the stats strip used: group rows excluded, score-based. */
export function getPortfolioStats(targets: ApiTarget[]): PortfolioStats {
    const real = targets.filter(t => !t.is_group);
    const scanned = real.filter(hasScore);
    return {
        total: real.length,
        atRisk: real.filter(isAtRisk).length,
        healthy: real.filter(isHealthy).length,
        unscanned: real.length - scanned.length,
        critHigh: real.reduce((sum, t) => sum + openHighCritical(t), 0),
        critHighTargets: real.filter(t => openHighCritical(t) > 0).length,
        scannedCount: scanned.length,
        avgScore: scanned.length > 0
            ? Math.round(scanned.reduce((sum, t) => sum + (t.stats?.score ?? 0), 0) / scanned.length)
            : null,
    };
}

export type SeverityKey = 'critical' | 'high' | 'medium' | 'low' | 'info';

export const SEVERITY_META: { key: SeverityKey; label: string; color: string }[] = [
    { key: 'critical', label: 'Critical', color: 'var(--sev-critical)' },
    { key: 'high', label: 'High', color: 'var(--sev-high)' },
    { key: 'medium', label: 'Medium', color: 'var(--sev-medium)' },
    { key: 'low', label: 'Low', color: 'var(--sev-low)' },
    { key: 'info', label: 'Info', color: 'var(--text-muted)' },
];

/** Open findings summed per severity across real targets (group rows excluded). */
export function getSeverityTotals(targets: ApiTarget[]): Record<SeverityKey, number> {
    const totals: Record<SeverityKey, number> = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    for (const t of targets) {
        if (t.is_group) continue;
        for (const { key } of SEVERITY_META) totals[key] += t.stats?.open_by_severity?.[key] ?? 0;
    }
    return totals;
}

/** Targets with the most open high and critical findings, most first. */
export function getFixFirst(targets: ApiTarget[], limit = 3): ApiTarget[] {
    return targets
        .filter(t => !t.is_group && openHighCritical(t) > 0)
        .sort((a, b) => openHighCritical(b) - openHighCritical(a))
        .slice(0, limit);
}

export type NextStepKind = 'scan' | 'findings';

export interface NextStep {
    kind: NextStepKind;
    label: string;
    href: string;
}

/**
 * Display-only hint derived from fields already on the list payload.
 * Ownership is not part of that payload, so no "Verify ownership" step exists.
 */
export function getNextStep(t: ApiTarget): NextStep | null {
    if (t.is_group) return null;
    if (isNeverScanned(t)) {
        return {
            kind: 'scan',
            label: 'Run first scan',
            href: `/dashboard/scans/new?target=${encodeURIComponent(t.host)}&preset=quick`,
        };
    }
    const n = openHighCritical(t);
    if (n > 0) {
        return {
            kind: 'findings',
            label: `Fix ${n} high & critical`,
            href: `/dashboard/targets/${encodeURIComponent(t.id)}?tab=findings`,
        };
    }
    return null;
}

export const RISK_FILTER_LABELS: Record<string, string> = {
    atrisk: 'At risk (C–F)',
    healthy: 'Healthy (A–B)',
    unscanned: 'Not scanned',
    critical: 'Critical (Grade F)',
    high: 'High risk (Grade D)',
    medium: 'Medium risk (Grade C)',
    low: 'Low risk (Grade B)',
    clean: 'Clean (Grade A)',
};
