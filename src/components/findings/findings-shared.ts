// src/components/findings/findings-shared.ts
// Single source of truth for severity/status display config and CVSS helpers.

export const SEV_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;
export type SevKey = (typeof SEV_ORDER)[number];

export const SEV_CFG: Record<SevKey, {
    color:  string;
    bg:     string;
    border: string;
    dot:    string;
    label:  string;
}> = {
    critical: {
        color:  'var(--sev-critical-text)',
        bg:     'var(--sev-critical-bg)',
        border: 'var(--sev-critical-border)',
        dot:    'var(--sev-critical-dot)',
        label:  'Critical',
    },
    high: {
        color:  'var(--sev-high-text)',
        bg:     'var(--sev-high-bg)',
        border: 'var(--sev-high-border)',
        dot:    'var(--sev-high-dot)',
        label:  'High',
    },
    medium: {
        color:  'var(--sev-medium-text)',
        bg:     'var(--sev-medium-bg)',
        border: 'var(--sev-medium-border)',
        dot:    'var(--sev-medium-dot)',
        label:  'Medium',
    },
    low: {
        color:  'var(--sev-low-text)',
        bg:     'var(--sev-low-bg)',
        border: 'var(--sev-low-border)',
        dot:    'var(--sev-low-dot)',
        label:  'Low',
    },
    info: {
        color:  'var(--sev-info-text)',
        bg:     'var(--sev-info-bg)',
        border: 'var(--sev-info-border)',
        dot:    'var(--sev-info-dot)',
        label:  'Info',
    },
};

export type StatusKey = 'open' | 'fixed' | 'accepted_risk' | 'false_positive';

export const STATUS_CFG: Record<StatusKey, {
    label:  string;
    color:  string;
    bg:     string;
    border: string;
}> = {
    open: {
        label:  'Open',
        color:  'var(--text-secondary)',
        bg:     'var(--bg-elevated)',
        border: 'var(--border-default)',
    },
    fixed: {
        label:  'Fixed',
        color:  'var(--status-success)',
        bg:     'var(--status-success-bg)',
        border: 'var(--success-border)',
    },
    accepted_risk: {
        label:  'Accepted',
        color:  'var(--sev-low-text)',
        bg:     'var(--sev-low-bg)',
        border: 'var(--sev-low-border)',
    },
    false_positive: {
        label:  'False Positive',
        color:  'var(--text-muted)',
        bg:     'var(--bg-elevated)',
        border: 'var(--border-default)',
    },
};

export function cvssColor(score: number): string {
    if (score >= 9) return 'var(--sev-critical-text)';
    if (score >= 7) return 'var(--sev-high-text)';
    if (score >= 4) return 'var(--sev-medium-text)';
    return 'var(--sev-low-text)';
}

export function cvssLabel(score: number): string {
    if (score >= 9) return 'Critical';
    if (score >= 7) return 'High';
    if (score >= 4) return 'Medium';
    return 'Low';
}

export function sevCfg(severity: string | null | undefined) {
    const key = (severity ?? 'info').toLowerCase() as SevKey;
    return SEV_CFG[key] ?? SEV_CFG.info;
}

export function statusCfg(status: string | null | undefined) {
    return STATUS_CFG[(status ?? 'open') as StatusKey] ?? STATUS_CFG.open;
}

/** Compute a 0-10 risk score from a set of findings.
 *  critical +2.0 (cap 10) · high +0.8 (cap 8) · medium +0.2 (cap 4) · low +0.05 (cap 2)
 */
export function riskScore(findings: { severity?: string | null }[]): number {
    if (!findings.length) return 0;
    const contributions: Record<string, { step: number; cap: number }> = {
        critical: { step: 2.00, cap: 10 },
        high:     { step: 0.80, cap:  8 },
        medium:   { step: 0.20, cap:  4 },
        low:      { step: 0.05, cap:  2 },
        info:     { step: 0,    cap:  0 },
    };
    // Accumulate per-severity, respecting individual caps
    const buckets: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    for (const f of findings) {
        const key = (f.severity ?? 'info').toLowerCase();
        if (key in buckets) buckets[key]++;
    }
    let total = 0;
    for (const [key, count] of Object.entries(buckets)) {
        const cfg = contributions[key];
        if (!cfg) continue;
        total += Math.min(count * cfg.step, cfg.cap);
    }
    return Math.round(Math.min(total, 10) * 10) / 10;
}

/** Label for a 0-10 risk score. */
export function riskLabel(score: number): { label: string; color: string } {
    if (score >= 8) return { label: 'Critical Risk', color: 'var(--sev-critical-text)' };
    if (score >= 6) return { label: 'High Risk',     color: 'var(--sev-high-text)'     };
    if (score >= 4) return { label: 'Moderate Risk', color: 'var(--sev-medium-text)'   };
    if (score >= 2) return { label: 'Low Risk',      color: 'var(--sev-low-text)'      };
    return              { label: 'Minimal Risk',  color: 'var(--status-success)'    };
}
