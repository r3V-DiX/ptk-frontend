'use client';
// src/features/scans/components/ScanFindingCard.tsx
// One finding: severity tile, title, deadline, area and status, plus expandable technical details.
// Clicking the card opens the existing finding details modal.

import { useId, useState, useSyncExternalStore } from 'react';
import {
    ArrowDown,
    ChevronDown,
    ChevronRight,
    CircleAlert,
    Clock,
    Info,
    TriangleAlert,
    type LucideIcon,
} from 'lucide-react';
import type { Finding } from '@/features/findings/services/findings.service';
import { useReveal } from '@/hooks/use-reveal';
import { getToolDisplayName } from '@/lib/config/tools';
import type { SevKey } from '@/lib/utils/severity';
import {
    PRIORITY_CONFIG,
    SEVERITY_COLOR,
    findingArea,
    findingSeverity,
    priorityOf,
} from '@/features/scans/lib/scan-metrics';
import { hasSeenDetails, markDetailsSeen, subscribeSeenDetails } from '@/features/scans/lib/seen-details';
import ScanFindingDetails from './ScanFindingDetails';
import { cssVars } from './scan-report-style';

interface Props {
    finding: Finding;
    /** Position inside its group; drives the reveal stagger. */
    index: number;
    onSelectFinding: (finding: Finding) => void;
    /** Bulk Scan: label the severity-based deadline as a guideline and show only recorded technical details. */
    strict?: boolean;
}

export const SEVERITY_ICON: Record<SevKey, LucideIcon> = {
    critical: TriangleAlert,
    high: TriangleAlert,
    medium: CircleAlert,
    low: ArrowDown,
    info: Info,
};

export const SEVERITY_LABEL: Record<SevKey, string> = {
    critical: 'Critical',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    info: 'Notice',
};

type StatusTone = 'open' | 'fixed' | 'notice';

function statusOf(finding: Finding, severity: SevKey): { label: string; tone: StatusTone } {
    const status = (finding.status || 'open').toLowerCase();
    if (status === 'fixed') return { label: 'Fixed', tone: 'fixed' };
    if (status === 'open') return severity === 'info' ? { label: 'Notice', tone: 'notice' } : { label: 'Open', tone: 'open' };
    const readable = status.replace(/_/g, ' ');
    return { label: readable.charAt(0).toUpperCase() + readable.slice(1), tone: 'notice' };
}

const STATUS_CLASS: Record<StatusTone, string> = {
    open: 'bg-[color-mix(in_srgb,var(--warn)_11%,var(--bg-card))] text-[var(--warn)]',
    fixed: 'bg-[color-mix(in_srgb,var(--status-success)_11%,var(--bg-card))] text-[var(--status-success)]',
    notice: 'bg-[var(--bg-elevated)] text-[var(--text-muted)]',
};

export default function ScanFindingCard({ finding, index, onSelectFinding, strict = false }: Props) {
    const [open, setOpen] = useState(false);
    const [opens, setOpens] = useState(0);
    const reveal = useReveal<HTMLElement>();
    const detailsId = useId();
    // The server snapshot says "seen" so the dot is never drawn before the browser's own record is read.
    const seen = useSyncExternalStore(subscribeSeenDetails, () => hasSeenDetails(finding.id), () => true);
    const unseen = !seen && opens === 0;

    const severity = findingSeverity(finding);
    const color = SEVERITY_COLOR[severity];
    const Icon = SEVERITY_ICON[severity];
    const priority = PRIORITY_CONFIG[priorityOf(severity)];
    const status = statusOf(finding, severity);

    const toggleDetails = () => {
        if (!open) {
            markDetailsSeen(finding.id);
            setOpens(count => count + 1);
        }
        setOpen(value => !value);
    };

    return (
        <article
            ref={reveal}
            style={cssVars({ '--sr-c': color, '--i': Math.min(index, 8) })}
            className="sr-card sr-reveal group/card relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs hover:border-[color-mix(in_srgb,var(--sr-c)_32%,var(--border-subtle))] hover:shadow-md"
        >
            <button
                type="button"
                onClick={() => onSelectFinding(finding)}
                className="sr-main grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3.5 px-5 pb-2 pt-4 text-left group-data-[density=compact]/list:items-center group-data-[density=compact]/list:py-3 max-sm:grid-cols-[auto_minmax(0,1fr)] max-sm:gap-3"
            >
                <span
                    className="sr-tile grid size-10 place-items-center rounded-[11px] group-data-[density=compact]/list:size-8"
                    style={{ color, backgroundColor: `color-mix(in srgb, ${color} 11%, var(--bg-card))` }}
                >
                    <Icon size={20} />
                </span>
                <span className="min-w-0">
                    <span className="mb-px inline-block text-[11px] font-bold uppercase tracking-[0.06em] group-data-[density=compact]/list:mr-2" style={{ color }}>
                        {SEVERITY_LABEL[severity]}
                    </span>
                    <span className="block text-[15px] font-semibold leading-snug tracking-[-0.005em] break-words text-[var(--text-primary)] transition-colors group-hover/card:text-[var(--accent-primary-text)] group-data-[density=compact]/list:inline">
                        {finding.title}
                    </span>
                    <span className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px] text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color }}>
                            <Clock size={13} />
                            {strict && priority.deadline.startsWith('Fix') ? (
                                <span title="Standard guideline for this severity, not a deadline recorded by the scan">
                                    Suggested: {priority.deadline.charAt(0).toLowerCase() + priority.deadline.slice(1)}
                                </span>
                            ) : (
                                priority.deadline
                            )}
                        </span>
                        <i aria-hidden className="size-[3px] rounded-full bg-[var(--border-strong)] max-sm:hidden" />
                        <span className="min-w-0 truncate">{findingArea(finding)}</span>
                    </span>
                </span>
                <span className="flex flex-col items-end gap-2 max-sm:col-span-full max-sm:flex-row max-sm:items-center max-sm:justify-between">
                    <span className={`inline-flex h-[25px] items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold ${STATUS_CLASS[status.tone]}`}>
                        <i className="size-1.5 rounded-full bg-current" />
                        {status.label}
                    </span>
                    <span className="inline-flex -translate-x-1.5 items-center gap-1 text-[12.5px] font-semibold text-[var(--accent-primary-text)] opacity-0 transition-[opacity,transform] duration-300 [transition-timing-function:var(--sr-ease)] group-hover/card:translate-x-0 group-hover/card:opacity-100 group-focus-within/card:translate-x-0 group-focus-within/card:opacity-100 max-sm:hidden">
                        Full details
                        <ChevronRight size={14} />
                    </span>
                </span>
            </button>

            <div className="sr-comfy mx-5 mt-1 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] py-2.5 sm:ml-[76px]">
                <button
                    type="button"
                    onClick={toggleDetails}
                    aria-expanded={open}
                    aria-controls={detailsId}
                    className="group/tog inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold text-[var(--text-secondary)] transition-all duration-200 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] max-sm:-ml-3"
                >
                    <ChevronDown
                        size={14}
                        aria-hidden
                        className={`transition-transform duration-[400ms] [transition-timing-function:var(--sr-ease)] ${open ? 'rotate-180' : unseen ? 'sr-nudge' : ''}`}
                    />
                    Technical details
                    {unseen && <i aria-hidden className="sr-blink size-1.5 rounded-full bg-[var(--accent-primary)]" />}
                </button>
                <small className="ml-auto min-w-0 truncate text-xs text-[var(--text-faint)] max-sm:ml-1">
                    Found by <span className="font-medium text-[var(--text-muted)]">{getToolDisplayName(finding.tool)}</span>
                </small>
            </div>

            <div id={detailsId} className="sr-collapse sr-comfy" data-open={open} inert={!open}>
                <div>
                    <div className="sr-collapse-in px-5 pb-4">{opens > 0 && <ScanFindingDetails finding={finding} cycle={opens} strict={strict} />}</div>
                </div>
            </div>
        </article>
    );
}
