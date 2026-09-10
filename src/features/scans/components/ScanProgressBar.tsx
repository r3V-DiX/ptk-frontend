'use client';
// src/features/scans/components/ScanProgressBar.tsx

import React from 'react';
import { Clock, AlertCircle, Timer, CheckCircle2, XCircle, TimerOff, ShieldCheck } from 'lucide-react';
import type { ToolStatus } from '@/features/scans/hooks/use-scan-polling';
import { getToolDisplayName } from '@/lib/config/tools';

interface PhaseInfo {
    status?: string;
    findings_count?: number;
    tools?: string[];
    ai_reasoning?: string;
}

interface Props {
    currentStatus:   string;
    currentProgress: number | undefined;
    currentTool:     string | null;
    toolStatuses?:   Record<string, ToolStatus>;
    scanMode?:       string | null;
    currentPhase?:   number | null;
    phases?:         PhaseInfo[] | null;
    tools?:          string[];
    startedAt?:      string | null;
    findingsCount?:  number;
    durationSeconds?: number | null;
}

export function ScanProgressBar({ currentStatus, currentProgress, currentTool, toolStatuses, scanMode, currentPhase, phases, tools = [], startedAt, findingsCount = 0, durationSeconds }: Props) {
    const [nowMs, setNowMs] = React.useState(0);
    const [secondsSinceUpdate, setSecondsSinceUpdate] = React.useState(0);
    React.useEffect(() => {
        setNowMs(Date.now());
        setSecondsSinceUpdate(0);
        const id = setInterval(() => {
            setNowMs(Date.now());
            setSecondsSinceUpdate(s => s + 1);
        }, 1000);
        return () => clearInterval(id);
    }, [currentProgress, currentTool]);

    // ── Completion Milestone Banner ─────────────────────────────────────────
    if (currentStatus === 'completed') {
        const successfulTools = tools.filter(t => !toolStatuses || toolStatuses[t] === 'done').length;
        const durationFormatted = durationSeconds != null
            ? (Math.floor(durationSeconds / 60) > 0 ? `${Math.floor(durationSeconds / 60)}m ${Math.round(durationSeconds % 60)}s` : `${Math.round(durationSeconds)}s`)
            : (startedAt ? `${Math.max(1, Math.round((Date.now() - new Date(startedAt).getTime()) / 1000))}s` : '—');

        return (
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] flex-wrap">
                <div className="flex items-center gap-2.5">
                    <div className="size-7 rounded-lg bg-[var(--status-success)] text-white flex items-center justify-center shrink-0 shadow-2xs">
                        <CheckCircle2 size={16} strokeWidth={2.5} />
                    </div>
                    <div>
                        <div className="text-xs sm:text-sm font-bold text-[var(--status-success)] flex items-center gap-2">
                            <span>Scan Completed Successfully</span>
                            <span className="text-[11px] font-mono font-bold px-2 py-0.2 rounded-md bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                                {durationFormatted}
                            </span>
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)] font-medium mt-0.5">
                            {successfulTools} of {tools.length} security {tools.length === 1 ? 'module' : 'modules'} finished · {findingsCount} {findingsCount === 1 ? 'finding' : 'findings'} consolidated
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-[var(--status-success)] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--status-success-border)] shadow-2xs">
                        <ShieldCheck size={13} />
                        <span>Analysis Ready</span>
                    </span>
                </div>
            </div>
        );
    }

    if (currentStatus !== 'running' && currentStatus !== 'queued' && currentStatus !== 'initializing' && currentStatus !== 'cancelling') return null;

    const isAdaptive = scanMode === 'adaptive';
    const phase1     = phases?.[0];
    const phase2     = phases?.[1];
    const pct        = currentProgress ?? 0;

    let estRemainingMin: number | null = null;
    if (startedAt && pct > 2 && nowMs > 0) {
        const elapsedMs  = nowMs - new Date(startedAt).getTime();
        const totalEstMs = elapsedMs / (pct / 100);
        estRemainingMin  = Math.round((totalEstMs - elapsedMs) / 60000);
    }

    let startedAgo = '';
    if (startedAt && nowMs > 0) {
        const mins = Math.floor((nowMs - new Date(startedAt).getTime()) / 60000);
        startedAgo = mins < 1 ? 'just now' : `${mins}m ago`;
    }

    const currentToolIdx = currentTool ? tools.indexOf(currentTool) : -1;

    const isAIMerging = currentTool === '__ai_merging__' || currentTool === 'AI Finding Consolidation' || currentTool === 'Consolidating Findings';

    return (
        <div>
            {/* Live AI Analysis & Deduplication Processing Banner */}
            {isAIMerging && (
                <div style={{
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-sm)',
                    marginBottom: 12,
                    backgroundColor: 'rgba(147, 51, 234, 0.08)',
                    border: '1px solid rgba(147, 51, 234, 0.25)',
                    borderLeft: '3px solid #9333ea',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                            width: 26, height: 26, borderRadius: '50%',
                            backgroundColor: 'rgba(147, 51, 234, 0.2)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: '#a855f7', fontSize: 13, fontWeight: 700, flexShrink: 0
                        }}>
                            🤖
                        </div>
                        <div>
                            <div style={{ fontSize: 12, fontWeight: 700, color: '#c084fc', fontFamily: 'var(--font-sans)' }}>
                                AI Finding Analysis & Deduplication
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>
                                Cross-correlating findings, deduplicating vulnerabilities, and generating remediation insights...
                            </div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        <span style={{ fontSize: 11, fontWeight: 600, color: '#c084fc', fontFamily: 'var(--font-sans)' }}>AI Processing</span>
                        <span style={{ width: 10, height: 10, borderRadius: '50%', border: '1.5px solid #c084fc', borderTopColor: 'transparent', animation: 'spb-spin 0.7s linear infinite', display: 'inline-block' }} />
                    </div>
                </div>
            )}

            {isAdaptive && (
                <div style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 10 }}>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div style={{
                                width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: 10, fontWeight: 800,
                                backgroundColor: phase1?.status === 'completed' ? 'var(--accent-primary-muted)' : currentPhase === 1 ? 'var(--sev-medium-bg)' : 'var(--bg-elevated)',
                                border: `1.5px solid ${phase1?.status === 'completed' ? 'var(--accent-primary)' : currentPhase === 1 ? 'var(--sev-medium-border)' : 'var(--border-default)'}`,
                                color: phase1?.status === 'completed' ? 'var(--accent-primary)' : currentPhase === 1 ? 'var(--accent-primary)' : 'var(--text-faint)',
                                fontFamily: 'var(--font-sans)',
                            }}>
                                {phase1?.status === 'completed' ? '✓' : '1'}
                            </div>
                            <div>
                                <div style={{ fontSize: 11, fontWeight: 600, color: phase1?.status === 'completed' ? 'var(--accent-primary)' : currentPhase === 1 ? 'var(--accent-primary)' : 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>Phase 1</div>
                                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                                    {phase1?.status === 'completed' ? `${phase1.findings_count ?? 0} findings` : currentPhase === 1 ? 'Discovery running…' : 'Web Prober · DNS · Headers · WAF'}
                                </div>
                            </div>
                        </div>

                        <div style={{ flex: 1, height: 1, backgroundColor: phase1?.status === 'completed' ? 'var(--accent-primary)' : 'var(--border-default)', margin: '0 12px' }} />

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div style={{
                                width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10,
                                backgroundColor: phase2 ? 'var(--accent-primary-muted)' : 'var(--bg-elevated)',
                                border: `1.5px solid ${phase2 ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                                color: phase2 ? 'var(--accent-primary)' : 'var(--text-faint)',
                                fontFamily: 'var(--font-sans)',
                            }}>◈</div>
                            <div>
                                <div style={{ fontSize: 11, fontWeight: 600, color: phase2 ? 'var(--accent-primary)' : 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>AI</div>
                                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>{phase2 ? 'tools decided' : 'waiting…'}</div>
                            </div>
                        </div>

                        <div style={{ flex: 1, height: 1, backgroundColor: phase2 ? 'var(--accent-primary)' : 'var(--border-default)', margin: '0 12px' }} />

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div style={{
                                width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: 10, fontWeight: 800,
                                backgroundColor: phase2?.status === 'completed' ? 'var(--accent-primary-muted)' : currentPhase === 2 ? 'var(--sev-medium-bg)' : 'var(--bg-elevated)',
                                border: `1.5px solid ${phase2?.status === 'completed' ? 'var(--accent-primary)' : currentPhase === 2 ? 'var(--sev-medium-border)' : 'var(--border-default)'}`,
                                color: phase2?.status === 'completed' ? 'var(--accent-primary)' : currentPhase === 2 ? 'var(--accent-primary)' : 'var(--text-faint)',
                                fontFamily: 'var(--font-sans)',
                            }}>
                                {phase2?.status === 'completed' ? '✓' : '2'}
                            </div>
                            <div>
                                <div style={{ fontSize: 11, fontWeight: 600, color: phase2?.status === 'completed' ? 'var(--accent-primary)' : currentPhase === 2 ? 'var(--accent-primary)' : 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>Phase 2</div>
                                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>{phase2?.tools?.join(' · ') ?? 'AI decides tools'}</div>
                            </div>
                        </div>
                    </div>

                    {phase2?.ai_reasoning && (
                        <div style={{ padding: '8px 12px', borderRadius: 'var(--radius-sm)', marginBottom: 10, backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--accent-border)', borderLeft: '2px solid var(--accent-primary)', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                            <span style={{ color: 'var(--accent-primary)', fontSize: 10, flexShrink: 0 }}>◈</span>
                            <span style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, fontFamily: 'var(--font-sans)' }}>{phase2.ai_reasoning}</span>
                        </div>
                    )}
                </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                    {currentTool && !isAIMerging
                        ? <>Scanning: <strong style={{ color: 'var(--text-primary)' }}>{getToolDisplayName(currentTool)}</strong></>
                        : isAIMerging
                        ? <>Consolidating findings...</>
                        : 'Scan in progress'}
                </span>
                {currentProgress !== undefined && (
                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)' }}>
                        {pct}%
                    </span>
                )}
            </div>

            <div
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Scan progress: ${pct}%`}
                style={{ width: '100%', height: 6, borderRadius: 'var(--radius-pill)', overflow: 'hidden', backgroundColor: 'var(--bg-elevated)', marginBottom: 14 }}>
                <div style={{
                    height: '100%',
                    borderRadius: 'var(--radius-pill)',
                    width: `${pct || 5}%`,
                    background: 'linear-gradient(90deg, var(--accent-primary) 0%, var(--accent-secondary) 100%)',
                    transition: 'width 0.8s ease',
                    position: 'relative',
                    overflow: 'hidden',
                }}>
                    <div style={{
                        position: 'absolute', inset: 0,
                        background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.18) 50%, transparent 100%)',
                        animation: 'spb-shimmer 1.8s ease-in-out infinite',
                    }} />
                </div>
            </div>

            {tools.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 12 }}>
                    {tools.map((tool, idx) => {
                        const displayName = getToolDisplayName(tool);
                        const ts: ToolStatus = toolStatuses?.[tool]
                            ?? (tool === currentTool || displayName === currentTool ? 'running' : (currentToolIdx >= 0 && idx < currentToolIdx ? 'done' : 'pending'));

                        if (ts === 'running') return (
                            <div key={tool} style={{
                                display: 'inline-flex', alignItems: 'center', gap: 6,
                                padding: '3px 9px', borderRadius: 'var(--radius-pill)',
                                backgroundColor: 'var(--accent-subtle)',
                                border: '1px solid var(--accent-border)',
                                fontSize: 11, fontWeight: 600,
                                color: 'var(--accent-primary)',
                                fontFamily: 'var(--font-sans)',
                            }}>
                                <span style={{ position: 'relative', display: 'inline-flex', width: 7, height: 7, flexShrink: 0 }}>
                                    <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', backgroundColor: 'var(--accent-primary)', animation: 'spb-ping 1s ease-out infinite', opacity: 0.5 }} />
                                    <span style={{ position: 'relative', width: 7, height: 7, borderRadius: '50%', backgroundColor: 'var(--accent-primary)', display: 'block' }} />
                                </span>
                                {displayName}
                                <span style={{ width: 10, height: 10, borderRadius: '50%', border: '1.5px solid var(--accent-primary)', borderTopColor: 'transparent', animation: 'spb-spin 0.7s linear infinite', display: 'inline-block', flexShrink: 0 }} />
                            </div>
                        );

                        if (ts === 'done') return (
                            <div key={tool} style={{
                                display: 'inline-flex', alignItems: 'center', gap: 5,
                                padding: '3px 9px', borderRadius: 'var(--radius-pill)',
                                backgroundColor: 'var(--status-success-bg)',
                                border: '1px solid color-mix(in srgb, var(--status-success) 20%, transparent)',
                                fontSize: 11, fontWeight: 500,
                                color: 'var(--status-success)',
                                fontFamily: 'var(--font-sans)',
                            }}>
                                <CheckCircle2 size={12} style={{ flexShrink: 0 }} />
                                {displayName}
                            </div>
                        );

                        if (ts === 'failed') return (
                            <div key={tool} style={{
                                display: 'inline-flex', alignItems: 'center', gap: 5,
                                padding: '3px 9px', borderRadius: 'var(--radius-pill)',
                                backgroundColor: 'var(--sev-critical-bg)',
                                border: '1px solid var(--sev-critical-border)',
                                fontSize: 11, fontWeight: 500,
                                color: 'var(--sev-critical-text)',
                                fontFamily: 'var(--font-sans)',
                            }}>
                                <XCircle size={12} style={{ flexShrink: 0 }} />
                                {displayName}
                            </div>
                        );

                        if (ts === 'timed_out') return (
                            <div key={tool} title="Module timed out — partial results may be available" style={{
                                display: 'inline-flex', alignItems: 'center', gap: 5,
                                padding: '3px 9px', borderRadius: 'var(--radius-pill)',
                                backgroundColor: 'var(--sev-medium-bg)',
                                border: '1px solid var(--sev-medium-border)',
                                fontSize: 11, fontWeight: 500,
                                color: 'var(--sev-medium-text)',
                                fontFamily: 'var(--font-sans)',
                            }}>
                                <TimerOff size={12} style={{ flexShrink: 0 }} />
                                {displayName}
                            </div>
                        );

                        return (
                            <div key={tool} style={{
                                display: 'inline-flex', alignItems: 'center', gap: 5,
                                padding: '3px 9px', borderRadius: 'var(--radius-pill)',
                                backgroundColor: 'var(--bg-elevated)',
                                border: '1px solid var(--border-default)',
                                fontSize: 11, fontWeight: 500,
                                color: 'var(--text-muted)',
                                fontFamily: 'var(--font-sans)',
                            }}>
                                <span style={{ width: 7, height: 7, borderRadius: '50%', border: '1px solid var(--border-default)', display: 'inline-block', flexShrink: 0 }} />
                                {displayName}
                            </div>
                        );
                    })}
                    {isAIMerging && (
                        <div style={{
                            display: 'inline-flex', alignItems: 'center', gap: 6,
                            padding: '3px 9px', borderRadius: 'var(--radius-pill)',
                            backgroundColor: 'rgba(147, 51, 234, 0.15)',
                            border: '1px solid rgba(147, 51, 234, 0.4)',
                            fontSize: 11, fontWeight: 700,
                            color: '#c084fc',
                            fontFamily: 'var(--font-sans)',
                        }}>
                            <span style={{ position: 'relative', display: 'inline-flex', width: 7, height: 7, flexShrink: 0 }}>
                                <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', backgroundColor: '#c084fc', animation: 'spb-ping 1s ease-out infinite', opacity: 0.5 }} />
                                <span style={{ position: 'relative', width: 7, height: 7, borderRadius: '50%', backgroundColor: '#c084fc', display: 'block' }} />
                            </span>
                            AI Deduplication
                            <span style={{ width: 10, height: 10, borderRadius: '50%', border: '1.5px solid #c084fc', borderTopColor: 'transparent', animation: 'spb-spin 0.7s linear infinite', display: 'inline-block', flexShrink: 0 }} />
                        </div>
                    )}
                </div>
            )}

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 8 }}>
                {startedAgo && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                        <Clock size={12} style={{ flexShrink: 0 }} />
                        Started {startedAgo}
                    </span>
                )}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                    <AlertCircle size={12} style={{ flexShrink: 0 }} />
                    <span style={{ color: 'var(--text-muted)' }}>Findings: </span><span style={{ color: findingsCount > 0 ? 'var(--accent-primary)' : 'var(--text-muted)', fontWeight: findingsCount > 0 ? 700 : 400, fontFamily: 'var(--font-mono)' }}>{findingsCount}</span>
                </span>
                {estRemainingMin !== null && estRemainingMin > 0 && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                        <Timer size={12} style={{ flexShrink: 0 }} />
                        Est. remaining: ~{estRemainingMin}m
                    </span>
                )}
            </div>

            <div style={{ fontSize: 10, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>
                Last updated {secondsSinceUpdate === 0 ? 'just now' : `${secondsSinceUpdate}s ago`}
            </div>

            <style>{`
                @keyframes spb-shimmer {
                    0%   { transform: translateX(-100%); }
                    100% { transform: translateX(200%); }
                }
                @keyframes spb-ping {
                    0%   { transform: scale(1);   opacity: 0.5; }
                    100% { transform: scale(2.2); opacity: 0; }
                }
                @keyframes spb-spin {
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
}
