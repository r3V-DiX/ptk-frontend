// src/components/findings/findings-shared.ts
// Re-exports from canonical utilities — kept for backwards compatibility.
// In new code, import directly from @/lib/utils/severity.

export {
    SEV_ORDER,
    SEVERITY_CONFIG,
    SEVERITY_CONFIG as SEV_CFG,
    normalizeSeverity,
    getSeverityConfig,
    getSeverityLabel,
    cvssColor,
    cvssLabel,
    riskScore,
    riskLabel,
    DEFAULT_SEVERITY_CVSS,
    getEffectiveCvss,
} from '@/lib/utils/severity';

export type { SevKey, SeverityConfig } from '@/lib/utils/severity';

import { SEVERITY_CONFIG, normalizeSeverity } from '@/lib/utils/severity';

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
        label:  'Accepted Risk',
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

export function sevCfg(severity: string | null | undefined) {
    return SEVERITY_CONFIG[normalizeSeverity(severity)];
}

export function statusCfg(status: string | null | undefined) {
    return STATUS_CFG[(status ?? 'open') as StatusKey] ?? STATUS_CFG.open;
}
