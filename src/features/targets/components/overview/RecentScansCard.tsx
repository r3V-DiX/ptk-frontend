'use client';
// src/features/targets/components/overview/RecentScansCard.tsx
// Recent scans: the latest five. The tools line cross-fades to the severity mini bar on hover or focus.

import Link from 'next/link';
import { Clock } from 'lucide-react';
import { safeText } from '@/features/targets/intelligence/safe-text';
import { StatusBadge } from '@/components/ui/status/StatusBadge';
import { EmptyNote, ErrorNote, OverviewCard, PillButton, SkeletonRows } from './OverviewCard';
import {
    SEVERITY_KEYS, clampPct, formatDateTime, formatDuration, safeCount, severityTotal, type CssVars, type ScanRun,
} from './overview-helpers';
import { severityMeta } from './overview-severity';

interface RecentScansCardProps {
    /** Newest first. */
    runs: ScanRun[];
    loading: boolean;
    error: boolean;
    onRetry?: () => void;
    onViewAll?: () => void;
    index: number;
}

function toolsLine(tools: string[]): string {
    if (tools.length === 0) return '';
    const first = safeText(tools[0], 40);
    return tools.length > 1 ? `${first} +${tools.length - 1} more` : first;
}

export function RecentScansCard({ runs, loading, error, onRetry, onViewAll, index }: RecentScansCardProps) {
    const latest = runs.slice(0, 5);
    return (
        <OverviewCard
            icon={<Clock size={17} />}
            title="Recent scans"
            subtitle="Latest five"
            right={onViewAll && runs.length > 0 ? <PillButton onClick={onViewAll}>View all {runs.length}</PillButton> : undefined}
            index={index}
            accent
        >
            {loading ? (
                <SkeletonRows rows={4} height={52} />
            ) : error ? (
                <ErrorNote text="Failed to load scans." onRetry={onRetry} />
            ) : latest.length === 0 ? (
                <EmptyNote text="No scans recorded for this target yet." />
            ) : (
                <div className="ovw-list">
                    {latest.map((run, i) => {
                        const style: CssVars = { '--i': i };
                        const total = run.severity ? severityTotal(run.severity) : 0;
                        const tools = toolsLine(run.tools);
                        const first = `${tools}${tools && run.at ? ' · ' : ''}${formatDateTime(run.at)}`;
                        const done = run.status === 'completed';
                        return (
                            <Link
                                key={run.id}
                                href={`/dashboard/scans/${encodeURIComponent(run.id)}`}
                                style={style}
                                className="ovw-row ovw-rv grid-cols-[112px_minmax(0,1fr)_auto]"
                            >
                                <span className="justify-self-start"><StatusBadge status={run.status} /></span>
                                <span className="min-w-0 pr-2.5">
                                    <b className="block truncate text-[14px] font-semibold text-[var(--text-primary)]">
                                        Scan {run.label}{run.durationSeconds !== null && ` · ${formatDuration(run.durationSeconds)}`}
                                    </b>
                                    <span className="ovw-swapline text-[12px] text-[var(--text-muted)]">
                                        <span className="ovw-a" title={run.tools.map(t => safeText(t, 40)).join(', ')}><span className="truncate">{first}</span></span>
                                        <span className="ovw-b">
                                            {run.severity && total > 0 ? (
                                                <>
                                                    <span className="flex h-1.5 w-[84px] shrink-0 gap-0.5 overflow-hidden rounded-full bg-[var(--border-default)]" aria-hidden="true">
                                                        {SEVERITY_KEYS.filter(k => safeCount(run.severity?.[k]) > 0).map(k => (
                                                            <i key={k} className="block h-full" style={{ width: `${clampPct((safeCount(run.severity?.[k]) / total) * 100)}%`, backgroundColor: severityMeta(k)?.dot }} />
                                                        ))}
                                                    </span>
                                                    <span className="truncate">
                                                        {SEVERITY_KEYS.filter(k => safeCount(run.severity?.[k]) > 0).map(k => `${severityMeta(k)?.label[0]} ${safeCount(run.severity?.[k])}`).join(' · ')}
                                                    </span>
                                                </>
                                            ) : (
                                                <span className="truncate">{done ? (run.findings === 0 ? 'No findings' : 'No breakdown available') : 'No results'}</span>
                                            )}
                                        </span>
                                    </span>
                                </span>
                                <span className="min-w-[62px] text-right font-mono text-[13px] font-semibold text-[var(--text-primary)]">
                                    {done ? <>{run.findings} <small className="font-sans font-medium text-[var(--text-muted)]">found</small></> : '–'}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            )}
        </OverviewCard>
    );
}
