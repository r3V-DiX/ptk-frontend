'use client';
// src/features/scans/components/ScanHeader.tsx

import React, { useState, useEffect, useRef } from 'react';
import { Trash2, RefreshCw, AlertTriangle, CalendarClock, MoreHorizontal } from 'lucide-react';
import ScanStatusBadge from '@/components/scans/ScanStatusBadge';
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
    cancelling, rescanning, rescanError, onDismissRescanError, onCancelClick, onForceCancelClick, onDeleteClick, onRescan,
}: Props) {
    const [actionError, setActionError] = useState<string | null>(null);
    const [moreOpen, setMoreOpen]       = useState(false);
    const moreRef                       = useRef<HTMLDivElement>(null);

    const isCompleted         = currentStatus === 'completed';
    const isCancelledOrFailed = currentStatus === 'cancelled' || currentStatus === 'failed' || currentStatus === 'timeout';

    // Click outside handler for the "⋯" dropdown menu
    useEffect(() => {
        if (!moreOpen) return;
        const handleClickOutside = (e: MouseEvent) => {
            if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
                setMoreOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [moreOpen]);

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
                        {/* Requirement 9: Duplicate duration chip removed. Bottom meta row in ScanRiskOverviewCard remains unchanged. */}
                    </div>
                </div>

                {/* Action buttons (Requirement 5, 6, 11) */}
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

                    {/* Scan Again: visible on sm+ screens, collapses into "⋯" on small screens */}
                    {(isCompleted || isCancelledOrFailed) && target && (
                        <button
                            type="button"
                            onClick={onRescan}
                            disabled={rescanning}
                            className="hidden sm:inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-all cursor-pointer shadow-2xs disabled:opacity-50"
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

                    {/* Merged Download Report Button (retains dropdown arrow and handlers) */}
                    {isCompleted && (
                        <ScanReportButton scanId={scanId} compact />
                    )}

                    {/* "⋯" Dropdown Menu for Delete and Schedule (plus mobile Scan Again) */}
                    <div ref={moreRef} className="relative inline-flex">
                        <button
                            type="button"
                            onClick={() => setMoreOpen((v) => !v)}
                            aria-expanded={moreOpen}
                            aria-label="More actions"
                            className="inline-flex items-center justify-center size-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                        >
                            <MoreHorizontal size={15} />
                        </button>

                        {moreOpen && (
                            <div className="absolute right-0 top-full mt-1.5 z-50 min-w-[210px] rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xl p-1.5 flex flex-col gap-0.5 animate-in fade-in zoom-in-95 duration-100">
                                {/* Collapsed Scan Again on small screens */}
                                {(isCompleted || isCancelledOrFailed) && target && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMoreOpen(false);
                                            onRescan();
                                        }}
                                        disabled={rescanning}
                                        className="sm:hidden flex items-center gap-2.5 w-full px-3 py-2 text-xs font-semibold rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors text-left cursor-pointer disabled:opacity-50"
                                    >
                                        <RefreshCw size={13} className={rescanning ? 'animate-spin' : ''} />
                                        <span>{preset && preset !== 'custom' ? 'Scan Again' : 'Re-scan'}</span>
                                    </button>
                                )}

                                {/* Schedule recurring scan */}
                                {isCompleted && target && (
                                    <Link
                                        href={`/dashboard/scheduled-scans/new?target=${encodeURIComponent(target)}&tools=${encodeURIComponent(tools.join(','))}`}
                                        onClick={() => setMoreOpen(false)}
                                        className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-semibold rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors text-left no-underline cursor-pointer"
                                    >
                                        <CalendarClock size={13} className="text-[var(--text-muted)]" />
                                        <span>Schedule Recurring Scan</span>
                                    </Link>
                                )}

                                {/* Divider */}
                                {(isCompleted || isCancelledOrFailed) && (
                                    <div className="h-px bg-[var(--border-subtle)] my-0.5" />
                                )}

                                {/* Delete in RED — triggers existing confirmation flow */}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMoreOpen(false);
                                        onDeleteClick();
                                    }}
                                    disabled={currentStatus === 'running' || currentStatus === 'queued' || currentStatus === 'initializing'}
                                    className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-semibold rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors text-left cursor-pointer disabled:opacity-40"
                                >
                                    <Trash2 size={13} />
                                    <span>Delete Scan</span>
                                </button>
                            </div>
                        )}
                    </div>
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