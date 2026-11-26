'use client';
// src/features/scans/components/ScanHeader.tsx
// Page header: domain, plain status meta line (status, profile, duration, checks) and actions.

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, CalendarClock, Check, Clock, MoreHorizontal, RefreshCw, Trash2, Zap } from 'lucide-react';
import { useMagnetic } from '@/hooks/use-magnetic';
import { formatScanDuration, pluralise } from '@/features/scans/lib/scan-metrics';
import { statusLabel } from '@/lib/utils/scan-status';
import { isLiveScanStatus } from '@/features/scans/hooks/use-scan-polling';
import { ScanReportButton } from './ScanReportButton';
import { STATUS_CFG } from './scans-shared';

export const PRESET_LABELS: Record<string, string> = {
    quick: 'Quick Check', recon: 'Recon', vuln: 'Vulnerability Scan', deep: 'Deep Assessment', custom: 'Custom',
};

interface Props {
    scanId:               string;
    target:               string;
    targetId?:            string;
    preset:               string | null;
    tools:                string[];
    currentStatus:        string;
    cancelling:           boolean;
    rescanning?:          boolean;
    rescanError?:         string | null;
    onDismissRescanError?: () => void;
    durationSeconds?:     number | null;
    /** Running clock (m:ss) shown while the scan is live; replaces the final duration. */
    liveElapsed?:         string | null;
    finishedChecks:       number;
    totalChecks:          number;
    onCancelClick:        () => void;
    onForceCancelClick?:  () => void;
    onDeleteClick:        () => void;
    onRescan:             () => void;
}

const SECONDARY_BUTTON =
    'inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-[10px] border-0 bg-[var(--bg-card)] px-3.5 text-[13px] font-semibold text-[var(--text-primary)] no-underline shadow-[inset_0_0_0_1px_var(--border-subtle),var(--shadow-xs)] transition-[transform,box-shadow] duration-[250ms] [transition-timing-function:var(--sr-ease)] hover:-translate-y-px hover:shadow-[inset_0_0_0_1px_var(--border-default),var(--shadow-md)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50';
const DANGER_BUTTON =
    'inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] px-3 text-xs font-bold text-[var(--sev-critical-text)] shadow-2xs transition-all hover:bg-[var(--sev-critical)] hover:text-white disabled:opacity-50';

export default function ScanHeader({
    scanId, target, targetId, preset, tools, currentStatus,
    cancelling, rescanning, rescanError, onDismissRescanError, durationSeconds, liveElapsed,
    finishedChecks, totalChecks, onCancelClick, onForceCancelClick, onDeleteClick, onRescan,
}: Props) {
    const [moreOpen, setMoreOpen] = useState(false);
    const moreRef = useRef<HTMLDivElement>(null);
    const magnetic = useMagnetic<HTMLButtonElement>();

    const isCompleted = currentStatus === 'completed';
    const isCancelledOrFailed = currentStatus === 'cancelled' || currentStatus === 'failed' || currentStatus === 'timeout';
    const canRescan = (isCompleted || isCancelledOrFailed) && Boolean(target);
    const statusColor = (STATUS_CFG[currentStatus] ?? STATUS_CFG.queued).color;
    const isLive = isLiveScanStatus(currentStatus);
    const duration = liveElapsed ?? formatScanDuration(durationSeconds);
    const rescanLabel = preset && preset !== 'custom' ? 'Scan again' : 'Re-scan';

    useEffect(() => {
        if (!moreOpen) return;
        const onPointerDown = (event: MouseEvent) => {
            if (moreRef.current && !moreRef.current.contains(event.target as Node)) setMoreOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setMoreOpen(false);
        };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [moreOpen]);

    const rescanText = rescanError?.toLowerCase() ?? '';
    const isQuotaError = rescanText.includes('limit') || rescanText.includes('quota');

    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-0 flex-[1_1_18rem]">
                    <h1 className="m-0 flex flex-wrap items-center gap-2.5 text-[22px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                        {targetId ? (
                            <Link
                                href={`/dashboard/targets/${targetId}`}
                                className="inline-flex min-w-0 items-center gap-1.5 [overflow-wrap:anywhere] text-inherit no-underline transition-colors hover:text-[var(--accent-primary-text)]"
                            >
                                {target}
                                <span className="text-xs opacity-50" aria-hidden>↗</span>
                            </Link>
                        ) : (
                            <span className="[overflow-wrap:anywhere]">{target}</span>
                        )}
                    </h1>
                    <div className="mt-1 flex flex-wrap gap-x-3.5 gap-y-1 text-[12.5px] text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: statusColor }}>
                            {isCompleted ? (
                                <Check size={13} strokeWidth={2.4} />
                            ) : (
                                <i className={`size-1.5 rounded-full bg-current ${isLive && currentStatus !== 'queued' ? 'sr-pulse-dot' : ''}`} />
                            )}
                            <span>{statusLabel(currentStatus)}</span>
                        </span>
                        {preset && (
                            <span className="inline-flex items-center gap-1.5">
                                <Zap size={13} />
                                {PRESET_LABELS[preset] ?? preset}
                            </span>
                        )}
                        {duration && (
                            <span className="inline-flex items-center gap-1.5">
                                <Clock size={13} />
                                {duration}
                            </span>
                        )}
                        {tools.length > 0 && (
                            <span className="inline-flex items-center gap-1.5">
                                <Check size={13} />
                                {finishedChecks} of {pluralise(totalChecks, 'check')} finished
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {currentStatus === 'cancelling' && onForceCancelClick && (
                        <button type="button" onClick={onForceCancelClick} disabled={cancelling} className={DANGER_BUTTON} title="Force stop stuck scan">
                            {cancelling ? 'Stopping...' : '⚡ Force Stop'}
                        </button>
                    )}
                    {(currentStatus === 'running' || currentStatus === 'queued' || currentStatus === 'initializing') && (
                        <button type="button" onClick={onCancelClick} disabled={cancelling} className={DANGER_BUTTON}>
                            {cancelling ? 'Cancelling...' : '✕ Cancel Scan'}
                        </button>
                    )}

                    <Link href="/dashboard/scans" className={SECONDARY_BUTTON}>
                        <ArrowLeft size={16} />
                        <span className="max-sm:hidden">Back to scans</span>
                        <span className="sr-only sm:hidden">Back to scans</span>
                    </Link>

                    {isCompleted && <ScanReportButton scanId={scanId} compact />}

                    {canRescan && (
                        <button
                            ref={magnetic}
                            type="button"
                            onClick={onRescan}
                            disabled={rescanning}
                            title={preset && preset !== 'custom' ? `Scan again with ${PRESET_LABELS[preset] ?? preset}` : 'Re-scan with same tools'}
                            className="sr-shine hidden h-9 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[var(--accent-primary)] px-3.5 text-[13px] font-semibold text-white shadow-[0_6px_16px_-8px_var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:inline-flex"
                        >
                            {rescanning ? (
                                <>
                                    <span className="inline-block size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                    Rescanning...
                                </>
                            ) : (
                                <>
                                    <RefreshCw size={15} />
                                    {rescanLabel}
                                </>
                            )}
                        </button>
                    )}

                    <div ref={moreRef} className="relative inline-flex">
                        <button
                            type="button"
                            onClick={() => setMoreOpen(value => !value)}
                            aria-expanded={moreOpen}
                            aria-haspopup="menu"
                            aria-label="More actions"
                            className={`${SECONDARY_BUTTON} !w-9 !px-0`}
                        >
                            <MoreHorizontal size={16} />
                        </button>

                        {moreOpen && (
                            <div role="menu" className="absolute right-0 top-full z-50 mt-1.5 flex min-w-[210px] flex-col gap-0.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-100">
                                {canRescan && (
                                    <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => { setMoreOpen(false); onRescan(); }}
                                        disabled={rescanning}
                                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-50 sm:hidden"
                                    >
                                        <RefreshCw size={13} className={rescanning ? 'animate-spin' : ''} />
                                        {rescanLabel}
                                    </button>
                                )}
                                {isCompleted && target && (
                                    <Link
                                        href={`/dashboard/scheduled-scans/new?target=${encodeURIComponent(target)}&tools=${encodeURIComponent(tools.join(','))}`}
                                        role="menuitem"
                                        onClick={() => setMoreOpen(false)}
                                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--text-primary)] no-underline transition-colors hover:bg-[var(--bg-elevated)]"
                                    >
                                        <CalendarClock size={13} className="text-[var(--text-muted)]" />
                                        Schedule Recurring Scan
                                    </Link>
                                )}
                                {(isCompleted || isCancelledOrFailed) && <div className="my-0.5 h-px bg-[var(--border-subtle)]" role="separator" />}
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => { setMoreOpen(false); onDeleteClick(); }}
                                    disabled={currentStatus === 'running' || currentStatus === 'queued' || currentStatus === 'initializing'}
                                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-red-600 transition-colors hover:bg-red-500/10 disabled:opacity-40 dark:text-red-400"
                                >
                                    <Trash2 size={13} />
                                    Delete Scan
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {rescanError && (
                <div role="alert" className="flex items-center justify-between gap-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 shadow-xs sm:p-4">
                    <div className="flex items-center gap-3">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/20 text-amber-400">
                            <AlertTriangle size={16} strokeWidth={2.2} />
                        </div>
                        <div>
                            <p className="m-0 text-xs font-bold text-amber-400">{isQuotaError ? 'Daily Scan Limit Reached' : 'Rescan Notice'}</p>
                            <p className="m-0 mt-0.5 text-xs text-[var(--text-muted)]">{rescanError}</p>
                        </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        {(isQuotaError || rescanText.includes('upgrade')) && (
                            <Link
                                href="/dashboard/billing"
                                className="rounded-lg border border-amber-500/30 bg-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-300 no-underline shadow-2xs transition-all hover:bg-amber-500/30"
                            >
                                Upgrade Plan
                            </Link>
                        )}
                        {onDismissRescanError && (
                            <button
                                type="button"
                                onClick={onDismissRescanError}
                                aria-label="Dismiss"
                                className="cursor-pointer border-none bg-transparent p-1 text-xs font-bold text-amber-400 hover:text-amber-300"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
