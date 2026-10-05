'use client';
// src/features/scans/components/ScanDetailTabs.tsx

import React from 'react';
import { ShieldAlert, Sparkles, Flame, ShieldCheck, Activity } from 'lucide-react';

export type ScanWorkspaceTab = 'findings' | 'exploits' | 'insights' | 'compliance' | 'ops';

interface Props {
    activeTab: ScanWorkspaceTab;
    onTabChange: (tab: ScanWorkspaceTab) => void;
    findingsCount: number;
    isCompleted: boolean;
    hasAiInsights: boolean;
    toolsCount: number;
    currentStatus: string;
}

export default function ScanDetailTabs({
    activeTab,
    onTabChange,
    findingsCount,
    isCompleted,
    hasAiInsights,
    toolsCount,
    currentStatus,
}: Props) {
    return (
        <div className="w-full p-1.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-wrap items-stretch gap-1.5">
            {/* Tab 1: Findings & Vulns */}
            <button
                type="button"
                onClick={() => onTabChange('findings')}
                className={`flex-1 min-w-[140px] sm:min-w-[160px] flex items-center justify-center gap-2 px-3 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer select-none ${
                    activeTab === 'findings'
                        ? 'bg-[var(--accent-primary)] text-white shadow-sm shadow-[var(--accent-primary)]/25'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
            >
                <ShieldAlert size={15} className="shrink-0" />
                <span className="truncate">Findings &amp; Issues</span>
                <span
                    className={`px-1.5 sm:px-2 py-0.5 rounded-full text-xs font-mono font-bold shrink-0 transition-all ${
                        activeTab === 'findings'
                            ? 'bg-white/20 text-white'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                    }`}
                >
                    {findingsCount}
                </span>
            </button>

            {/* Tab 2: AI Security Briefing */}
            {isCompleted && (
                <button
                    type="button"
                    onClick={() => onTabChange('insights')}
                    className={`flex-1 min-w-[140px] sm:min-w-[160px] flex items-center justify-center gap-2 px-3 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer select-none ${
                        activeTab === 'insights'
                            ? 'bg-[var(--accent-primary)] text-white shadow-sm shadow-[var(--accent-primary)]/25'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                >
                    <Sparkles size={15} className="shrink-0" />
                    <span className="truncate">AI Summary</span>
                    {hasAiInsights ? (
                        <span className="size-2 rounded-full bg-amber-300 animate-pulse shrink-0" />
                    ) : (
                        <span
                            className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 transition-all ${
                                activeTab === 'insights'
                                    ? 'bg-white/20 text-white'
                                    : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                            }`}
                        >
                            AI
                        </span>
                    )}
                </button>
            )}

            {/* Tab 3: Exploit Intelligence */}
            {(isCompleted || findingsCount > 0) && (
                <button
                    type="button"
                    onClick={() => onTabChange('exploits')}
                    className={`flex-1 min-w-[140px] sm:min-w-[160px] flex items-center justify-center gap-2 px-3 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer select-none ${
                        activeTab === 'exploits'
                            ? 'bg-[var(--accent-primary)] text-white shadow-sm shadow-[var(--accent-primary)]/25'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                >
                    <Flame size={15} className={`shrink-0 ${activeTab === 'exploits' ? 'text-amber-200' : 'text-amber-400'}`} />
                    <span className="truncate">Exploit Threats</span>
                    <span
                        className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 transition-all ${
                            activeTab === 'exploits'
                                ? 'bg-white/20 text-white'
                                : findingsCount === 0
                                ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}
                    >
                        {findingsCount === 0 ? 'Verified' : 'Intel'}
                    </span>
                </button>
            )}

            {/* Tab 4: Compliance & Frameworks */}
            {isCompleted && findingsCount > 0 && (
                <button
                    type="button"
                    onClick={() => onTabChange('compliance')}
                    className={`flex-1 min-w-[140px] sm:min-w-[160px] flex items-center justify-center gap-2 px-3 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer select-none ${
                        activeTab === 'compliance'
                            ? 'bg-[var(--accent-primary)] text-white shadow-sm shadow-[var(--accent-primary)]/25'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                >
                    <ShieldCheck size={15} className="shrink-0" />
                    <span className="truncate">Compliance</span>
                    <span
                        className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-mono font-bold shrink-0 transition-all ${
                            activeTab === 'compliance'
                                ? 'bg-white/20 text-white'
                                : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        }`}
                    >
                        4 Matrix
                    </span>
                </button>
            )}

            {/* Tab 5: Technical Logs & Engines */}
            <button
                type="button"
                onClick={() => onTabChange('ops')}
                className={`flex-1 min-w-[140px] sm:min-w-[160px] flex items-center justify-center gap-2 px-3 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer select-none ${
                    activeTab === 'ops'
                        ? 'bg-[var(--accent-primary)] text-white shadow-sm shadow-[var(--accent-primary)]/25'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
            >
                <Activity
                    size={15}
                    className={`shrink-0 ${currentStatus === 'running' ? 'text-amber-300 animate-spin' : ''}`}
                />
                <span className="truncate">Technical Logs</span>
                {currentStatus === 'running' ? (
                    <span className="px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-400 text-slate-950 font-mono shadow-2xs animate-pulse shrink-0">
                        Live
                    </span>
                ) : (
                    <span
                        className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 transition-all ${
                            activeTab === 'ops'
                                ? 'bg-white/20 text-white'
                                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                        }`}
                    >
                        {toolsCount}
                    </span>
                )}
            </button>
        </div>
    );
}
