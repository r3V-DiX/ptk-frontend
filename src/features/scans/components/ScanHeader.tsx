'use client';
// src/features/scans/components/ScanHeader.tsx

import React from 'react';
import { Trash2, RefreshCw, FileText, AlertTriangle, CalendarClock } from 'lucide-react';
import ScanStatusBadge from '@/components/scans/ScanStatusBadge';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Link from 'next/link';
import { ScanReportButton } from './ScanReportButton';

const PRESET_ICONS: Record<string, string> = {
    quick: '⚡', recon: '🔍', vuln: '⚑', deep: '◎', custom: '⚙',
};
const PRESET_LABELS: Record<string, string> = {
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
    hasReport?:           boolean;
    durationSeconds?:     number | null;
    onCancelClick:        () => void;
    onForceCancelClick?:  () => void;
    onDeleteClick:        () => void;
    onRescan:             () => void;
}

export default function ScanHeader({
    scanId, target, targetId, preset, tools, currentStatus,
    cancelling, rescanning, rescanError, onDismissRescanError, hasReport, durationSeconds, onCancelClick, onForceCancelClick, onDeleteClick, onRescan,
}: Props) {
    const [actionError, setActionError] = React.useState<string | null>(null);

    const isCompleted         = currentStatus === 'completed';
    const isCancelledOrFailed = currentStatus === 'cancelled' || currentStatus === 'failed' || currentStatus === 'timeout';

    return (
        <div className="flex flex-col gap-3">
            {/* Title row */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-wrap">
                    {targetId ? (
                        <Link
                            href={`/dashboard/targets/${targetId}`}
                            className="text-xl sm:text-2xl font-black font-mono text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors no-underline inline-flex items-center gap-1.5"
                        >
                            <span>{target}</span>
                            <span className="text-xs opacity-50">↗</span>
                        </Link>
                    ) : (
                        <h1 className="text-xl sm:text-2xl font-black font-mono text-[var(--text-primary)] m-0">
                            {target}
                        </h1>
                    )}

                    <div className="flex items-center gap-2 flex-wrap">
                        {preset && preset !== 'custom' && (
                            <span className="px-2.5 py-1 rounded-full bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-xs font-bold text-[var(--accent-primary-text)] inline-flex items-center gap-1.5 shadow-2xs">
                                <span>{PRESET_ICONS[preset] ?? '⚡'}</span>
                                <span>{PRESET_LABELS[preset] ?? preset}</span>
                            </span>
                        )}
                        <ScanStatusBadge status={currentStatus} />
                        {durationSeconds != null && durationSeconds > 0 && isCompleted && (
                            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] shadow-2xs">
                                {Math.floor(durationSeconds / 60) > 0
                                    ? `${Math.floor(durationSeconds / 60)}m ${Math.round(durationSeconds % 60)}s`
                                    : `${Math.round(durationSeconds)}s`}
                            </span>
                        )}
                    </div>
                </div>

                {/* Action buttons */}
                <div className="scan-header-actions flex items-center gap-2 flex-wrap self-start md:self-auto">
                    {currentStatus === 'cancelling' && onForceCancelClick && (
                        <button
                            type="button"
                            onClick={onForceCancelClick}
                            disabled={cancelling}
                            className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-bold rounded-xl border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical)] hover:text-white transition-all cursor-pointer shadow-2xs disabled:opacity-50"
                            title="Force stop stuck scan"
                        >
                            {cancelling ? 'Stopping...' : '⚡ Force Stop'}
                        </button>
                    )}

                    {(currentStatus === 'running' || currentStatus === 'queued' || currentStatus === 'initializing') && (
                        <button
                            type="button"
                            onClick={onCancelClick}
                            disabled={cancelling}
                            className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-bold rounded-xl border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical)] hover:text-white transition-all cursor-pointer shadow-2xs disabled:opacity-50"
                        >
                            {cancelling ? 'Cancelling...' : '✕ Cancel Scan'}
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={onDeleteClick}
                        disabled={currentStatus === 'running' || currentStatus === 'queued' || currentStatus === 'initializing'}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--sev-critical-bg)] hover:border-[var(--sev-critical-border)] text-[var(--text-secondary)] hover:text-[var(--sev-critical-text)] transition-all cursor-pointer shadow-2xs disabled:opacity-40"
                    >
                        <Trash2 size={13} />
                        <span>Delete</span>
                    </button>

                    {/* Schedule Recurring Scan quick link */}
                    {isCompleted && target && (
                        <Link
                            href={`/dashboard/scheduled-scans/new?target=${encodeURIComponent(target)}&tools=${encodeURIComponent(tools.join(','))}`}
                            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all no-underline shadow-2xs"
                            title="Schedule automated recurring scans for this target"
                        >
                            <CalendarClock size={13} />
                            <span className="hidden sm:inline">Schedule</span>
                        </Link>
                    )}

                    {(isCompleted || isCancelledOrFailed) && target && (
                        <button
                            type="button"
                            onClick={onRescan}
                            disabled={rescanning}
                            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-all cursor-pointer shadow-2xs disabled:opacity-50"
                            title={preset && preset !== 'custom' ? `Scan again with ${PRESET_LABELS[preset] ?? preset}` : 'Re-scan with same tools'}
                        >
                            {rescanning ? (
                                <>
                                    <span className="w-3 h-3 rounded-full border-2 border-current border-t-transparent animate-spin inline-block" />
                                    <span>Rescanning...</span>
                                </>
                            ) : (
                                <>
                                    <RefreshCw size={13} />
                                    <span>{preset && preset !== 'custom' ? 'Scan Again' : 'Re-scan'}</span>
                                </>
                            )}
                        </button>
                    )}

                    {isCompleted && (
                        <ScanReportButton scanId={scanId} compact />
                    )}

                    {isCompleted && hasReport && (
                        <Link
                            href={`/dashboard/reports/${scanId}`}
                            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary)] hover:text-white transition-all no-underline shadow-2xs"
                        >
                            <FileText size={13} />
                            <span>View Report</span>
                        </Link>
                    )}
                </div>
            </div>

            {/* Rescan Quota / Error Banner */}
            {rescanError && (
                <div className="p-3 sm:p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-center justify-between gap-4 shrink-0 shadow-xs">
                    <div className="flex items-center gap-3">
                        <div className="size-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
                            <AlertTriangle size={16} strokeWidth={2.2} />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-amber-400 m-0">
                                {rescanError.toLowerCase().includes('limit') || rescanError.toLowerCase().includes('quota')
                                    ? 'Daily Scan Limit Reached'
                                    : 'Rescan Notice'}
                            </p>
                            <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5">
                                {rescanError}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        {(rescanError.toLowerCase().includes('limit') || rescanError.toLowerCase().includes('quota') || rescanError.toLowerCase().includes('upgrade')) && (
                            <Link
                                href="/dashboard/billing"
                                className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-bold transition-all no-underline border border-amber-500/30 shadow-2xs"
                            >
                                Upgrade Plan
                            </Link>
                        )}
                        {onDismissRescanError && (
                            <button
                                type="button"
                                onClick={onDismissRescanError}
                                className="text-xs font-bold text-amber-400 hover:text-amber-300 bg-transparent border-none cursor-pointer p-1"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Error banner */}
            {actionError && (
                <div className="p-3 rounded-xl text-xs font-semibold flex items-center justify-between bg-[var(--sev-high-bg)] border border-[var(--sev-high-border)] text-[var(--sev-high-text)]">
                    <span>{actionError}</span>
                    <button
                        type="button"
                        onClick={() => setActionError(null)}
                        className="text-xs font-bold text-[var(--sev-high-text)] bg-transparent border-none cursor-pointer"
                    >
                        ✕
                    </button>
                </div>
            )}
        </div>
    );
}