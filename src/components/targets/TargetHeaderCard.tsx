'use client';

import type { CSSProperties } from 'react';
import Link from 'next/link';
import { Plus, UploadSimple as Upload, Play } from '@phosphor-icons/react';
import { Crosshair } from 'lucide-react';

const kbdClass =
    'hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md text-[10.5px] font-mono font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)] shadow-2xs';
const secondaryBtn =
    'group inline-flex items-center justify-center gap-2 h-9.5 px-3.5 sm:px-4 text-[13px] font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] hover:border-[var(--accent-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] shadow-2xs transition-all duration-150 cursor-pointer no-underline whitespace-nowrap active:scale-[0.98]';

export default function TargetHeaderCard({
    onOpenAdd,
    onOpenBulk,
    selectedCount,
    onScanSelected,
    totalCount,
}: {
    onOpenAdd: () => void;
    onOpenBulk: () => void;
    selectedCount: number;
    onScanSelected: () => void;
    /** Number of targets to show in the badge; omit while loading. */
    totalCount?: number;
}) {
    const buttons = (
            <div className="flex items-center gap-2 flex-wrap">
                <button type="button" onClick={onOpenBulk} title="Bulk CSV / Hostnames Import (B)" className={secondaryBtn}>
                    <Upload size={16} className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors shrink-0" />
                    <span>Bulk Import</span>
                    <kbd className={kbdClass}>B</kbd>
                </button>
                {selectedCount > 0 ? (
                    <button type="button" onClick={onScanSelected} className={secondaryBtn}>
                        <Play size={13} weight="fill" className="ptk-icon-nudge text-[var(--accent-primary)] shrink-0" />
                        <span>Scan {selectedCount} selected</span>
                    </button>
                ) : (
                    <Link prefetch={false} href="/dashboard/scans/new" className={secondaryBtn}>
                        <Play size={13} weight="fill" className="ptk-icon-nudge text-[var(--accent-primary)] shrink-0" />
                        <span>Run Scan</span>
                    </Link>
                )}
                <button
                    type="button"
                    onClick={onOpenAdd}
                    title="Add Single Target Asset (N)"
                    className="group ptk-press inline-flex items-center justify-center gap-2 h-9.5 px-4 text-[13px] font-semibold rounded-xl border border-[var(--accent-primary)] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] shadow-xs hover:shadow-[0_10px_24px_-8px_color-mix(in_srgb,var(--accent-primary)_70%,transparent)] transition-all duration-150 cursor-pointer whitespace-nowrap active:scale-[0.98]"
                >
                    <Plus size={15} weight="bold" className="ptk-icon-turn shrink-0" />
                    <span>Add Target</span>
                    <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md text-[10.5px] font-mono font-semibold bg-white/20 border border-white/20 text-[var(--text-inverse)]">N</kbd>
                </button>
            </div>
    );

    return (
        <header
            className="ptk-rise relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 py-3 sm:px-5 sm:py-3.5 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl shadow-2xs"
            style={{ '--ptk-delay': '0ms' } as CSSProperties}
        >
            <div className="flex items-center gap-3.5 min-w-0">
                <div
                    className="size-9 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] grid place-items-center shrink-0 shadow-2xs"
                    aria-hidden="true"
                >
                    <Crosshair size={18} strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                    <h1 className="text-sm sm:text-base font-bold tracking-tight text-[var(--text-primary)] m-0 mb-0.5 flex items-center gap-2.5 flex-wrap">
                        <span>Targets</span>
                        {totalCount !== undefined && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-mono text-[11px] font-bold shadow-xs whitespace-nowrap">
                                <i className="size-1.5 rounded-full bg-white animate-pulse shrink-0" />
                                <span>{totalCount}</span>{' '}
                                <span>{totalCount === 1 ? 'Target' : 'Targets'}</span>
                            </span>
                        )}
                    </h1>
                    <p className="text-[11.5px] text-[var(--text-muted)] m-0">
                        Domains, hosts, and IPs you monitor. Add, import, and scan them from one place.
                    </p>
                </div>
            </div>
            <div className="shrink-0 self-end sm:self-auto">{buttons}</div>
        </header>
    );
}
