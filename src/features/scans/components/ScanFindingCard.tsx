'use client';
// src/features/scans/components/ScanFindingCard.tsx
// One finding: severity tile, title, source tool, deadline, area, risk score, times seen and status,
// plus expandable technical details.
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
import { cvssToSeverity, getSeverityConfig, type SevKey } from '@/lib/utils/severity';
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

function getActionableSuggestion(finding: Finding, fallback: string): string {
    const rawRem =
        (finding.meta_info as Record<string, unknown> | undefined)?.ai_remediation_hint ??
        finding.ai_remediation?.steps?.[0] ??
        finding.ai_remediation?.text ??
        (finding as { remediation?: string }).remediation;
    if (typeof rawRem === 'string' && rawRem.trim()) {
        const firstLine = rawRem.trim().split(/[\n.]/)[0].trim();
        if (firstLine.length > 8) {
            const clipped = firstLine.length > 72 ? `${firstLine.slice(0, 69).trimEnd()}…` : firstLine;
            return clipped.charAt(0).toLowerCase() + clipped.slice(1);
        }
    }
    const t = (finding.title || '').toLowerCase();
    if (/\b22\/tcp\b|\bssh\b/.test(t)) return 'restrict to office/VPN IP via firewall';
    if (/\b3389\/tcp\b|\brdp\b/.test(t)) return 'place behind VPN & disable public RDP';
    if (/\b(3306|5432|1433|6379|27017)\/tcp\b/.test(t)) return 'block public access & bind to private network';
    if (/open port\b/.test(t)) return 'restrict port access behind firewall';
    if (/header.*missing|missing.*header/.test(t)) return 'configure header at web server or CDN';
    if (/dmarc|spf|dkim/.test(t)) return 'update DNS TXT record for email auth';
    return fallback.charAt(0).toLowerCase() + fallback.slice(1);
}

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

/** Real CVSS only. Findings the scanner did not score show "Not scored", never an estimate. */
function readScore(finding: Finding): number | null {
    const raw = finding.cvss_score;
    return typeof raw === 'number' && Number.isFinite(raw) ? Math.min(10, Math.max(0, raw)) : null;
}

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
    const score = readScore(finding);
    const rating = score === null ? null : score === 0 ? 'None' : getSeverityConfig(cvssToSeverity(score)).label;
    const occurrences = Math.max(1, finding.occurrence_count || 1);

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
                className="sr-main grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto_auto] items-start gap-3.5 px-5 pb-2 pt-4 text-left group-data-[density=compact]/list:items-center group-data-[density=compact]/list:py-3 max-sm:grid-cols-[auto_minmax(0,1fr)] max-sm:gap-3"
            >
                <span
                    className="sr-tile grid size-10 place-items-center rounded-[11px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] group-data-[density=compact]/list:size-8"
                    style={{ color }}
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
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-[var(--text-muted)]">
                        <span>
                            Found by <span className="font-medium text-[var(--text-secondary)]">{getToolDisplayName(finding.tool)}</span>
                        </span>
                        <i aria-hidden className="size-[3px] rounded-full bg-[var(--border-strong)]" />
                        <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color }}>
                            <Clock size={13} />
                            {strict && priority.deadline.startsWith('Fix') ? (
                                <span title="Standard guideline for this severity, not a deadline recorded by the scan">
                                    Suggested: {getActionableSuggestion(finding, priority.deadline)}
                                </span>
                            ) : (
                                priority.deadline
                            )}
                        </span>
                        <i aria-hidden className="size-[3px] rounded-full bg-[var(--border-strong)]" />
                        <span className="min-w-0 truncate">{findingArea(finding)}</span>
                    </span>
                </span>
                <span className="flex items-start self-center max-sm:col-span-full max-sm:pl-[54px] group-data-[density=compact]/list:hidden">
                    <span className="grid w-[116px] gap-0.5 max-sm:w-auto max-sm:pr-8">
                        <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--text-faint)]">CVSS</span>
                        <span className="text-[13.5px] font-semibold tabular-nums text-[var(--text-primary)]">
                            {score === null ? (
                                <span className="font-medium text-[var(--text-muted)]">Not scored</span>
                            ) : (
                                <>
                                    {score.toFixed(1)} <span className="font-medium text-[var(--text-muted)]">{rating}</span>
                                </>
                            )}
                        </span>
                    </span>
                    <span className="grid w-[96px] gap-0.5 max-sm:w-auto" title="How many times this issue has been seen across scans of the same target">
                        <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--text-faint)]">Seen</span>
                        <span className="text-[13.5px] font-semibold tabular-nums text-[var(--text-primary)]">
                            {occurrences} <span className="font-medium text-[var(--text-muted)]">{occurrences === 1 ? 'time' : 'times'}</span>
                        </span>
                    </span>
                </span>
                <span className="inline-flex items-center gap-1.5 self-center whitespace-nowrap text-[12.5px] font-semibold text-[var(--accent-primary-text)] max-sm:col-span-full max-sm:self-start max-sm:pl-[54px]">
                    <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-[position:0_100%] bg-no-repeat pb-px transition-[background-size] duration-300 [transition-timing-function:var(--sr-ease)] group-hover/card:bg-[length:100%_1px] group-focus-within/card:bg-[length:100%_1px]">
                        Full details
                    </span>
                    <ChevronRight
                        size={14}
                        className="transition-transform duration-300 [transition-timing-function:var(--sr-ease)] group-hover/card:translate-x-[3px] group-focus-within/card:translate-x-[3px]"
                    />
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
            </div>

            <div id={detailsId} className="sr-collapse sr-comfy" data-open={open} inert={!open}>
                <div>
                    <div className="sr-collapse-in px-5 pb-4">{opens > 0 && <ScanFindingDetails finding={finding} strict={strict} />}</div>
                </div>
            </div>
        </article>
    );
}
