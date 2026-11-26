/**
 * Severity utilities — single source of truth.
 * Import from here. Never define SEV_CONFIG / SEVERITY_CONFIG locally.
 *
 * All color values reference CSS tokens from themes.css.
 * Tokens change with dark/light/admin theme; hex literals do not.
 */

export const SEV_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;
export type SevKey = (typeof SEV_ORDER)[number];

export interface SeverityConfig {
    label:  string;
    color:  string;  // text color (CSS var)
    bg:     string;  // badge background
    border: string;  // badge border
    dot:    string;  // colored dot / bullet
}

export const SEVERITY_CONFIG: Record<SevKey, SeverityConfig> = {
    critical: {
        label:  'Critical',
        color:  'var(--sev-critical-text)',
        bg:     'var(--sev-critical-bg)',
        border: 'var(--sev-critical-border)',
        dot:    'var(--sev-critical-dot)',
    },
    high: {
        label:  'High',
        color:  'var(--sev-high-text)',
        bg:     'var(--sev-high-bg)',
        border: 'var(--sev-high-border)',
        dot:    'var(--sev-high-dot)',
    },
    medium: {
        label:  'Medium',
        color:  'var(--sev-medium-text)',
        bg:     'var(--sev-medium-bg)',
        border: 'var(--sev-medium-border)',
        dot:    'var(--sev-medium-dot)',
    },
    low: {
        label:  'Low',
        color:  'var(--sev-low-text)',
        bg:     'var(--sev-low-bg)',
        border: 'var(--sev-low-border)',
        dot:    'var(--sev-low-dot)',
    },
    info: {
        label:  'Info',
        color:  'var(--sev-info-text)',
        bg:     'var(--sev-info-bg)',
        border: 'var(--sev-info-border)',
        dot:    'var(--sev-info-dot)',
    },
};

/** Normalize any severity string (including uppercase from API) to a known key. */
export function normalizeSeverity(value: string | null | undefined): SevKey {
    const lower = (value ?? 'info').toLowerCase() as SevKey;
    return lower in SEVERITY_CONFIG ? lower : 'info';
}

/** Get the full config object for a severity value. Never returns undefined. */
export function getSeverityConfig(severity: string | null | undefined): SeverityConfig {
    return SEVERITY_CONFIG[normalizeSeverity(severity)];
}

/** Get just the display label. */
export function getSeverityLabel(severity: string | null | undefined): string {
    return getSeverityConfig(severity).label;
}

/** Default FIRST.org CVSS 3.1 baseline scores by qualitative severity */
export const DEFAULT_SEVERITY_CVSS: Record<SevKey, number> = {
    critical: 9.0,
    high: 7.5,
    medium: 5.3,
    low: 3.7,
    info: 0.0,
};

/**
 * Returns the finding's CVSS score if present and numeric, or a deterministic FIRST.org baseline
 * score based on its severity level.
 */
export function getEffectiveCvss(
    cvssScore: number | null | undefined,
    severity: string | null | undefined,
): number {
    if (typeof cvssScore === 'number' && !isNaN(cvssScore)) {
        return cvssScore;
    }
    const key = normalizeSeverity(severity);
    return DEFAULT_SEVERITY_CVSS[key];
}

/** Get CVSS-based severity level. Follows FIRST.org CVSS v3.1 rating bands. */
export function cvssToSeverity(score: number): SevKey {
    if (score >= 9) return 'critical';
    if (score >= 7) return 'high';
    if (score >= 4) return 'medium';
    if (score > 0) return 'low';
    return 'info';
}

export function cvssColor(score: number): string {
    return getSeverityConfig(cvssToSeverity(score)).color;
}

export function cvssLabel(score: number): string {
    return getSeverityConfig(cvssToSeverity(score)).label;
}

/** Risk score (0-10) from a findings array. */
export function riskScore(findings: { severity?: string | null }[]): number {
    if (!findings.length) return 0;
    const steps: Record<string, { step: number; cap: number }> = {
        critical: { step: 2.00, cap: 10 },
        high:     { step: 0.80, cap:  8 },
        medium:   { step: 0.20, cap:  4 },
        low:      { step: 0.05, cap:  2 },
        info:     { step: 0,    cap:  0 },
    };
    const buckets: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    for (const f of findings) {
        const key = normalizeSeverity(f.severity);
        buckets[key]++;
    }
    let total = 0;
    for (const [key, count] of Object.entries(buckets)) {
        const cfg = steps[key];
        if (cfg) total += Math.min(count * cfg.step, cfg.cap);
    }
    return Math.round(Math.min(total, 10) * 10) / 10;
}

export function riskLabel(score: number): { label: string; color: string } {
    if (score >= 8) return { label: 'Critical Risk', color: 'var(--sev-critical-text)' };
    if (score >= 6) return { label: 'High Risk',     color: 'var(--sev-high-text)'     };
    if (score >= 4) return { label: 'Moderate Risk', color: 'var(--sev-medium-text)'   };
    if (score >= 2) return { label: 'Low Risk',      color: 'var(--sev-low-text)'      };
    return              { label: 'Minimal Risk',  color: 'var(--status-success)'    };
}

/** Score-to-letter grade using CSS token colors (not hex literals). */
export function scoreToGrade(score: number): { grade: string; color: string } {
    if (score >= 85) return { grade: 'A', color: 'var(--status-success)'  };
    if (score >= 65) return { grade: 'B', color: 'var(--sev-info-text)'   };
    if (score >= 45) return { grade: 'C', color: 'var(--sev-medium-text)' };
    if (score >= 20) return { grade: 'D', color: 'var(--sev-high-text)'   };
    return                 { grade: 'F', color: 'var(--sev-critical-text)'};
}
