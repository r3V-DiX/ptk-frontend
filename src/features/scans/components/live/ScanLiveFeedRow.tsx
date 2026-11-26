'use client';
// src/features/scans/components/live/ScanLiveFeedRow.tsx
// Compact finding row for the live feed. Opens the existing finding details modal.

import { ChevronRight } from 'lucide-react';
import type { Finding } from '@/features/findings/services/findings.service';
import { getToolDisplayName } from '@/lib/config/tools';
import { SEVERITY_COLOR, findingSeverity } from '@/features/scans/lib/scan-metrics';
import { getFindingSummary } from '@/features/scans/lib/scan-findings-utils';
import { cssVars } from '../scan-report-style';
import { SEVERITY_ICON, SEVERITY_LABEL } from '../ScanFindingCard';

/** Rows past this position appear without the entrance animation, so a burst never stalls the frame. */
const MAX_ANIMATED_ROW = 8;

interface Props {
    finding: Finding;
    position: number;
    isNew: boolean;
    onSelect: (finding: Finding) => void;
}

export default function ScanLiveFeedRow({ finding, position, isNew, onSelect }: Props) {
    const severity = findingSeverity(finding);
    const Icon = SEVERITY_ICON[severity];
    const summary = getFindingSummary(finding);
    const source = finding.tool ? getToolDisplayName(finding.tool) : null;

    return (
        <li
            data-flip-id={finding.id}
            data-new={isNew}
            style={cssVars({ '--sr-c': SEVERITY_COLOR[severity], '--i': Math.min(position, MAX_ANIMATED_ROW) })}
            className={`relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs transition-[border-color,box-shadow] duration-300 hover:border-[color-mix(in_srgb,var(--sr-c)_35%,var(--border-subtle))] hover:shadow-md ${position < MAX_ANIMATED_ROW ? 'sr-feed-row' : ''}`}
        >
            <button
                type="button"
                onClick={() => onSelect(finding)}
                className="grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3.5 px-4 py-3.5 text-left sm:px-[18px]"
            >
                <span className="grid size-[38px] place-items-center rounded-[11px] bg-[color-mix(in_srgb,var(--sr-c)_11%,var(--bg-card))] text-[var(--sr-c)]">
                    <Icon size={19} aria-hidden />
                </span>
                <span className="min-w-0">
                    <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--sr-c)]">
                        {SEVERITY_LABEL[severity]}
                        {isNew && (
                            <span className="rounded-full bg-[var(--accent-primary)] px-1.5 py-px text-[10px] tracking-[0.06em] text-white">NEW</span>
                        )}
                    </span>
                    <span className="mt-px block break-words text-[14.5px] font-semibold leading-snug text-[var(--text-primary)]">{finding.title}</span>
                    {summary && <span className="mt-0.5 line-clamp-1 text-[13px] text-[var(--text-muted)]">{summary}</span>}
                </span>
                <span className="flex items-center gap-2">
                    {source && (
                        <span className="hidden max-w-[14rem] truncate rounded-lg bg-[var(--bg-elevated)] px-2.5 py-0.5 text-xs text-[var(--text-muted)] shadow-[inset_0_0_0_1px_var(--border-subtle)] md:block">
                            {source}
                        </span>
                    )}
                    <ChevronRight size={14} className="text-[var(--text-faint)]" aria-hidden />
                </span>
            </button>
        </li>
    );
}
