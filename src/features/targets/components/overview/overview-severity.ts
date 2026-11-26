// src/features/targets/components/overview/overview-severity.ts
// Severity display data for the Overview, built on the shared SEVERITY_CONFIG.

import { SEVERITY_CONFIG } from '@/lib/utils/severity';
import { SEVERITY_KEYS, type SeverityKey } from './overview-helpers';

const SHORT: Record<SeverityKey, string> = { critical: 'CRIT', high: 'HIGH', medium: 'MED', low: 'LOW', info: 'INFO' };

export interface SeverityMeta {
    key: SeverityKey;
    label: string;
    short: string;
    /** Text colour on the tinted background. */
    text: string;
    bg: string;
    /** Solid colour for slices, dots and bars. */
    dot: string;
}

/** Display data for a severity string, or `null` when it is not one of the five known severities. */
export function severityMeta(value: string | null | undefined): SeverityMeta | null {
    const key = (value ?? '').toLowerCase() as SeverityKey;
    if (!SEVERITY_KEYS.includes(key)) return null;
    const c = SEVERITY_CONFIG[key];
    return { key, label: c.label, short: SHORT[key], text: c.color, bg: c.bg, dot: c.dot };
}
