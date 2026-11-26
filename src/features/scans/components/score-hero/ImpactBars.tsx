'use client';
// src/features/scans/components/score-hero/ImpactBars.tsx
// One bar per severity that costs score points. Each row is a button that applies the existing
// severity filter. With nothing to fix it shows a calm "All checks passed" state instead.

import { Check } from 'lucide-react';
import { SEVERITY_CONFIG, type SevKey } from '@/lib/utils/severity';
import {
    SEVERITY_COLOR,
    pluralise,
    type SeverityCounts,
} from '@/features/scans/lib/scan-metrics';
import { cssVars } from '../scan-report-style';

const BAR_SEVERITIES = ['critical', 'high', 'medium', 'low'] as const;

interface Props {
    counts: SeverityCounts;
    /** Points each severity takes off the score. */
    lost: SeverityCounts;
    severityFilter: string;
    onFilterSeverity: (severity: SevKey) => void;
}

export default function ImpactBars({ counts, lost, severityFilter, onFilterSeverity }: Props) {
    const rows = BAR_SEVERITIES.filter(key => counts[key] > 0);

    if (rows.length === 0) {
        return (
            <div className="mt-3 flex items-center gap-2.5 text-sm font-semibold text-[var(--status-success)]">
                <Check size={18} strokeWidth={2.4} aria-hidden />
                All checks passed
            </div>
        );
    }

    const maxLost = Math.max(...rows.map(key => lost[key]));
    const totalLost = rows.reduce((sum, key) => sum + lost[key], 0);

    return (
        <div className="mt-3 max-w-[36rem]">
            <div className="sh-rows grid gap-[3px]">
                {rows.map((key, index) => {
                    const label = SEVERITY_CONFIG[key].label;
                    return (
                        <button
                            key={key}
                            type="button"
                            onClick={() => onFilterSeverity(key)}
                            aria-pressed={severityFilter === key}
                            aria-label={`Show ${pluralise(counts[key], `${label.toLowerCase()} issue`)}, ${lost[key]} points lost`}
                            style={cssVars({ '--k': index, '--c': SEVERITY_COLOR[key] })}
                            className="sh-row -mx-2.5 grid cursor-pointer grid-cols-[6.5rem_minmax(0,1fr)_3.5rem] items-center gap-3 rounded-[10px] px-2.5 py-1 text-left aria-pressed:bg-[var(--bg-elevated)] max-[420px]:grid-cols-[5.75rem_minmax(0,1fr)_3.25rem] max-[420px]:gap-2.5"
                        >
                            <span className="flex items-center gap-2 whitespace-nowrap text-[13px] font-medium text-[var(--text-primary)]">
                                <i className="sh-dot size-[9px] shrink-0 rounded-[3px]" style={{ backgroundColor: 'var(--c)' }} aria-hidden />
                                <span><b className="font-bold tabular-nums">{counts[key]}</b> {label}</span>
                            </span>
                            <span className="h-[9px] overflow-hidden rounded-md bg-[color-mix(in_srgb,var(--text-primary)_7%,transparent)]" aria-hidden>
                                <span
                                    className="sh-bar block h-full rounded-md"
                                    style={{
                                        width: `${Math.max(8, (lost[key] / maxLost) * 100)}%`,
                                        background: 'linear-gradient(90deg, color-mix(in srgb, var(--c) 70%, white), var(--c))',
                                    }}
                                />
                            </span>
                            <b className="text-right font-mono text-[12.5px] font-medium text-[var(--text-muted)] tabular-nums">
                                −{lost[key]}
                            </b>
                        </button>
                    );
                })}
            </div>
            <div className="mt-1.5 flex items-center justify-between border-t border-dashed border-[var(--border-default)] pt-2.5 text-[12.5px] text-[var(--text-muted)]">
                <span>Points lost</span>
                <b className="font-mono text-[13px] font-semibold text-[var(--text-primary)] tabular-nums">−{totalLost}</b>
            </div>
        </div>
    );
}
