'use client';
// src/features/scans/components/live/ScanLiveFeed.tsx
// Live findings: severity counters plus compact rows that slot in by severity as checks report.
// Findings come from the real findings endpoint; nothing is simulated.

import { useMemo } from 'react';
import { Radar } from 'lucide-react';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import type { Finding } from '@/features/findings/services/findings.service';
import { SEV_ORDER } from '@/lib/utils/severity';
import { SEVERITY_COLOR, countBySeverity, findingSeverity, pluralise } from '@/features/scans/lib/scan-metrics';
import { useFlipList } from '@/features/scans/hooks/use-flip-list';
import { useNewFindingIds } from '@/features/scans/hooks/use-new-finding-ids';
import { cssVars } from '../scan-report-style';
import type { LiveMode } from '@/features/scans/lib/scan-live';
import ScanLiveFeedRow from './ScanLiveFeedRow';

/** The feed shows the most severe findings; the full list opens with the results. */
const MAX_ROWS = 12;

const COUNTER_LABEL: Record<(typeof SEV_ORDER)[number], string> = {
    critical: 'Critical',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    info: 'Notices',
};

interface Props {
    findings: readonly Finding[];
    /** First findings fetch has finished. */
    findingsLoaded: boolean;
    findingsError: string;
    mode: LiveMode;
    leaving: boolean;
    onRetry: () => void;
    onSelectFinding: (finding: Finding) => void;
}

const PILL: Record<LiveMode, { label: string; className: string }> = {
    idle: { label: 'Waiting', className: 'bg-[var(--bg-elevated)] text-[var(--text-muted)]' },
    running: { label: 'Streaming', className: 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)]' },
    done: { label: 'All checks finished', className: 'bg-[color-mix(in_srgb,var(--status-success)_11%,var(--bg-card))] text-[var(--status-success)]' },
    failed: { label: 'Stopped', className: 'bg-[var(--bg-elevated)] text-[var(--text-muted)]' },
    stopped: { label: 'Cancelled', className: 'bg-[var(--bg-elevated)] text-[var(--text-muted)]' },
};

function emptyMessage(mode: LiveMode): string {
    if (mode === 'done') return 'No findings. Every check came back clear.';
    if (mode === 'failed' || mode === 'stopped') return 'No findings were recorded before the scan stopped.';
    return 'Waiting for the first finding…';
}

function SkeletonRows() {
    return (
        <div className="grid gap-2.5" aria-hidden>
            {[1, 0.6, 0.3].map(opacity => (
                <div
                    key={opacity}
                    style={{ opacity }}
                    className="sr-skeleton-row grid grid-cols-[auto_1fr] items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-[18px] py-3.5"
                >
                    <i className="size-[38px] rounded-[11px]" />
                    <div className="grid gap-2">
                        <i className="h-[11px] w-1/2 rounded-[9px]" />
                        <i className="h-[9px] w-4/5 rounded-[9px]" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export default function ScanLiveFeed({ findings, findingsLoaded, findingsError, mode, leaving, onRetry, onSelectFinding }: Props) {
    const counts = useMemo(() => countBySeverity(findings), [findings]);
    const sorted = useMemo(() => {
        const rank = (finding: Finding) => SEV_ORDER.indexOf(findingSeverity(finding));
        // Array.sort is stable: findings of one severity keep their arrival order.
        return [...findings].sort((a, b) => rank(a) - rank(b));
    }, [findings]);
    const visible = sorted.slice(0, MAX_ROWS);
    const fresh = useNewFindingIds(findings, findingsLoaded);
    const freshSeverities = useMemo(
        () => new Set(findings.filter(finding => fresh.has(finding.id)).map(findingSeverity)),
        [findings, fresh],
    );
    const listRef = useFlipList<HTMLUListElement>(visible.map(finding => finding.id).join('|'));
    const pill = PILL[mode];

    return (
        <section aria-labelledby="scan-live-findings-title" className={leaving ? 'sr-live-leave' : undefined}>
            <div className="mb-3 flex flex-wrap items-end gap-3">
                <div>
                    <h2 id="scan-live-findings-title" className="m-0 text-xl font-bold tracking-tight text-[var(--text-primary)]">Live findings</h2>
                    <p className="m-0 mt-0.5 text-[13px] text-[var(--text-muted)]">
                        {mode === 'running' || mode === 'idle'
                            ? 'New findings appear here the moment each check finishes.'
                            : 'Everything this scan found.'}
                    </p>
                </div>
                <span className={`ml-auto inline-flex items-center gap-1.5 self-center rounded-full px-2.5 py-1 text-xs font-semibold ${pill.className}`}>
                    <i className={`size-1.5 rounded-full bg-current ${mode === 'running' ? 'sr-pulse-dot' : ''}`} />
                    {pill.label}
                </span>
            </div>

            <div className="mb-3.5 flex flex-wrap gap-2" role="group" aria-label="Findings by severity">
                {SEV_ORDER.map(key => (
                    <span
                        key={`${key}:${counts[key]}`}
                        style={cssVars({ '--sr-c': SEVERITY_COLOR[key] })}
                        className={`${freshSeverities.has(key) ? 'sr-sev-hit ' : ''}relative inline-flex h-[34px] items-center gap-2 rounded-[10px] bg-[var(--bg-card)] pl-2.5 pr-3 text-[13px] shadow-[inset_0_0_0_1px_var(--border-subtle),var(--shadow-xs)] ${counts[key] === 0 ? 'text-[var(--text-faint)]' : 'text-[var(--text-muted)]'}`}
                    >
                        <i className="size-2 rounded-[3px] bg-[var(--sr-c)]" />
                        {COUNTER_LABEL[key]}
                        <b className={`min-w-[1ch] text-right font-mono font-bold tabular-nums ${counts[key] === 0 ? 'text-[var(--text-faint)]' : 'text-[var(--text-primary)]'}`}>
                            {counts[key]}
                        </b>
                    </span>
                ))}
            </div>
            <p className="sr-only" role="status" aria-live="polite">{pluralise(findings.length, 'finding')} so far</p>

            {findingsError && findings.length === 0 ? (
                <ErrorRetryBanner error={findingsError} title="Findings unavailable" compact showRequestId={false} onRetry={onRetry} />
            ) : findings.length === 0 ? (
                <div className="grid gap-3">
                    {(mode === 'running' || mode === 'idle' || !findingsLoaded) && <SkeletonRows />}
                    <p className="m-0 flex items-center gap-2.5 py-1 text-[13px] text-[var(--text-muted)]">
                        {mode === 'running' && <Radar size={18} className="animate-spin text-[var(--accent-primary)] [animation-duration:3s]" aria-hidden />}
                        {findingsLoaded ? emptyMessage(mode) : 'Loading findings…'}
                    </p>
                </div>
            ) : (
                <>
                    <ul ref={listRef} className="relative m-0 grid list-none gap-2.5 p-0">
                        {visible.map((finding, position) => (
                            <ScanLiveFeedRow
                                key={finding.id}
                                finding={finding}
                                position={position}
                                isNew={fresh.has(finding.id)}
                                onSelect={onSelectFinding}
                            />
                        ))}
                    </ul>
                    {sorted.length > MAX_ROWS && (
                        <p className="m-0 mt-3 text-center text-[12.5px] text-[var(--text-muted)]">
                            Showing the {MAX_ROWS} most severe of {sorted.length}. The full list opens with your results.
                        </p>
                    )}
                </>
            )}
        </section>
    );
}
