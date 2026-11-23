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
        <div className="w-full rounded-[22px] bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden p-6 max-sm:p-4" style={{ background: 'var(--bg-elevated)' }}>
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
                <div>
                    <div className="flex items-center gap-2.5">
                        <span className="grid size-7 place-items-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
                            <Layers size={16} />
                        </span>
                        <h2 className="m-0 text-base font-bold text-[var(--text-primary)]">
                            Continuous Attack Surface Management
                        </h2>
                    </div>
                    <p className="m-0 mt-1 text-xs text-[var(--text-muted)]">
                        Outside-in discovery mapping subdomains, exposed cloud storage buckets, and dangling DNS takeover risks.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    {isGroup ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-muted)]">
                            <Info size={13} />
                            <span>Managed per root domain target</span>
                        </span>
                    ) : (
                        <>
                            {summary?.is_verified === false && (
                                <span
                                    title="Automatic 24-hour background sweeps are paused until domain ownership is verified. On-demand sweeps remain fully available."
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--sev-low-bg)] border border-[var(--sev-low-border)] px-2.5 py-1 text-[11px] text-[var(--sev-low-text)] cursor-help">
                                    <Info size={12} />
                                    <span className="hidden sm:inline">24h auto-sweep paused (unverified)</span>
                                    <span className="sm:hidden">Unverified</span>
                                </span>
                            )}
                            {summary?.asm_last_run_at && (
                                <span className="text-xs text-[var(--text-muted)] hidden md:inline">
                                    Last sweep: {timeAgo(summary.asm_last_run_at)}
                                </span>
                            )}
                            <button
                                type="button"
                                onClick={onRunDiscovery}
                                disabled={isRefreshing}
                                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer">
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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 pt-5">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5">
                    <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider block mb-1">
                        Discovered Assets
                    </span>
                    <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold font-mono text-[var(--text-primary)]">
                            {totalAssets}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">total mapped</span>
                    </div>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5">
                    <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider block mb-1">
                        Staged for Review
                    </span>
                    <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold font-mono text-[var(--accent-primary)]">
                            {stagedCount}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">inbox</span>
                    </div>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5">
                    <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider block mb-1">
                        Cloud Buckets
                    </span>
                    <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold font-mono text-[var(--text-primary)]">
                            {cloudCount}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">storage exposures</span>
                    </div>
                </div>

                <div className={`rounded-xl border p-3.5 ${
                    takeoverCount > 0
                        ? 'border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-card)]'
                }`}>
                    <span className={`text-[11px] font-semibold uppercase tracking-wider block mb-1 ${
                        takeoverCount > 0
                            ? 'text-[var(--sev-critical-text)]'
                            : 'text-[var(--text-muted)]'
                    }`}>
                        Takeover Risks
                    </span>
                    <div className="flex items-baseline gap-2">
                        <span className={`text-2xl font-bold font-mono ${
                            takeoverCount > 0
                                ? 'text-[var(--sev-critical-text)]'
                                : 'text-[var(--text-primary)]'
                        }`}>
                            {takeoverCount}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">dangling CNAMEs</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
