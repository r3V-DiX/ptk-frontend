'use client';
// src/features/targets/components/asm/AsmOverviewBanner.tsx

import React from 'react';
import type { AsmSummary } from '@/features/targets/services/targets.service';
import { timeAgo } from '@/lib/utils/time';
import { Layers, Play, RefreshCw, Info } from 'lucide-react';

export interface AsmOverviewBannerProps {
    summary: AsmSummary | null;
    fallbackTotal: number;
    isRefreshing: boolean;
    onRunDiscovery: () => Promise<void>;
    isGroup?: boolean;
}

export function AsmOverviewBanner({
    summary,
    fallbackTotal,
    isRefreshing,
    onRunDiscovery,
    isGroup = false,
}: AsmOverviewBannerProps) {
    const totalAssets = summary?.total_assets ?? fallbackTotal;
    const stagedCount = summary?.staged_for_review ?? 0;
    const cloudCount = summary?.cloud_buckets ?? 0;
    const takeoverCount = summary?.takeover_risks ?? 0;

    return (
        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden p-5 max-sm:p-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-3.5 border-b border-[var(--border-subtle)]">
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5">
                        <span
                            aria-hidden="true"
                            className="grid size-[30px] shrink-0 place-items-center rounded-[9px] bg-[var(--accent-subtle)] text-[var(--accent-primary)]"
                        >
                            <Layers size={16} />
                        </span>
                        <h2 className="m-0 text-[12.5px] font-bold uppercase tracking-[0.09em] text-[var(--accent-primary)]">
                            Continuous Attack Surface Management
                        </h2>
                    </div>
                    <p className="m-0 mt-1 pl-10 text-[13px] text-[var(--text-muted)] max-sm:pl-0">
                        Outside-in discovery mapping subdomains, exposed cloud storage buckets, and dangling DNS takeover risks.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0 max-lg:pl-10 max-sm:pl-0">
                    {isGroup ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-muted)]">
                            <Info size={13} />
                            <span>Managed per root domain target</span>
                        </span>
                    ) : (
                        <>
                            {summary?.is_verified === false && (
                                <span
                                    title="Automatic 24-hour background sweeps are paused until domain ownership is verified. On-demand sweeps remain fully available."
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--sev-low-bg)] border border-[var(--sev-low-border)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--sev-low-text)] cursor-help whitespace-nowrap">
                                    <Info size={13} className="shrink-0" />
                                    <span className="hidden sm:inline">24h auto-sweep paused (unverified)</span>
                                    <span className="sm:hidden">Unverified</span>
                                </span>
                            )}
                            {summary?.asm_last_run_at && (
                                <span className="font-sans text-xs text-[var(--text-muted)] hidden md:inline whitespace-nowrap tabular-nums">
                                    Last sweep: {timeAgo(summary.asm_last_run_at)}
                                </span>
                            )}
                            <button
                                type="button"
                                onClick={onRunDiscovery}
                                disabled={isRefreshing}
                                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-inverse)] shadow-xs transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap">
                                {isRefreshing ? (
                                    <>
                                        <RefreshCw size={13} className="animate-spin" />
                                        <span>Scanning Surface…</span>
                                    </>
                                ) : (
                                    <>
                                        <Play size={13} />
                                        <span>Run ASM Sweep</span>
                                    </>
                                )}
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* ASM Metrics Cards Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 pt-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
                    <span className="text-[10.5px] font-bold text-[var(--text-muted)] uppercase tracking-[0.08em] block mb-1">
                        Discovered Assets
                    </span>
                    <div className="flex items-baseline gap-2">
                        <span className="text-xl font-bold font-mono tabular-nums leading-none text-[var(--text-primary)]">
                            {totalAssets}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">total mapped</span>
                    </div>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
                    <span className="text-[10.5px] font-bold text-[var(--text-muted)] uppercase tracking-[0.08em] block mb-1">
                        Staged for Review
                    </span>
                    <div className="flex items-baseline gap-2">
                        <span className="text-xl font-bold font-mono tabular-nums leading-none text-[var(--accent-primary)]">
                            {stagedCount}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">inbox</span>
                    </div>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
                    <span className="text-[10.5px] font-bold text-[var(--text-muted)] uppercase tracking-[0.08em] block mb-1">
                        Cloud Buckets
                    </span>
                    <div className="flex items-baseline gap-2">
                        <span className="text-xl font-bold font-mono tabular-nums leading-none text-[var(--text-primary)]">
                            {cloudCount}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">storage exposures</span>
                    </div>
                </div>

                <div className={`rounded-xl border px-3.5 py-2.5 ${
                    takeoverCount > 0
                        ? 'border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                }`}>
                    <span className={`text-[11px] font-bold uppercase tracking-[0.08em] block mb-1.5 ${
                        takeoverCount > 0
                            ? 'text-[var(--sev-critical-text)]'
                            : 'text-[var(--text-muted)]'
                    }`}>
                        Takeover Risks
                    </span>
                    <div className="flex items-baseline gap-2">
                        <span className={`text-2xl font-bold font-mono tabular-nums leading-none ${
                            takeoverCount > 0
                                ? 'text-[var(--sev-critical-text)]'
                                : 'text-[var(--text-primary)]'
                        }`}>
                            {takeoverCount}
                        </span>
                        <span className="text-[12.5px] text-[var(--text-muted)]">dangling CNAMEs</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
