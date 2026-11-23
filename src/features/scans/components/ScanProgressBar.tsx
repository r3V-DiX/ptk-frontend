'use client';
// src/features/scans/components/ScanProgressBar.tsx

import React from 'react';
import { Clock, AlertCircle, Timer, CheckCircle2, XCircle, TimerOff, ShieldCheck, Loader2 } from 'lucide-react';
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

    // Live scan progress states (running, queued, initializing, cancelling, merging)
    if (currentStatus !== 'running' && currentStatus !== 'queued' && currentStatus !== 'initializing' && currentStatus !== 'cancelling' && currentStatus !== 'merging') return null;

    const isRunning  = currentStatus === 'running' || currentStatus === 'initializing' || currentStatus === 'merging';
    const isQueued   = currentStatus === 'queued';
    const isCancelling = currentStatus === 'cancelling';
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

    const isAIMerging = currentStatus === 'merging' || currentTool === '__ai_merging__' || currentTool === 'AI Finding Consolidation' || currentTool === 'Consolidating Findings';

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
                        <Loader2 size={12} className="animate-spin text-[#c084fc]" />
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

            {/* Running Status, Current Step, and Real Progress Percentage */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 9 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    {isRunning && !isAIMerging && (
                        <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            padding: '2px 8px', borderRadius: 'var(--radius-pill)',
                            backgroundColor: 'var(--status-success-bg, rgba(34, 197, 94, 0.12))',
                            border: '1px solid var(--success-border, rgba(34, 197, 94, 0.3))',
                            color: 'var(--status-success, #22c55e)',
                            fontSize: 11, fontWeight: 700, letterSpacing: '0.04em',
                            textTransform: 'uppercase', flexShrink: 0,
                        }}>
                            <span style={{ position: 'relative', display: 'inline-flex', width: 6, height: 6, flexShrink: 0 }}>
                                <span style={{
                                    position: 'absolute', inset: 0, borderRadius: '50%',
                                    backgroundColor: 'var(--status-success, #22c55e)',
                                    animation: 'spb-ping 1.4s ease-out infinite', opacity: 0.6,
                                }} />
                                <span style={{
                                    position: 'relative', width: 6, height: 6, borderRadius: '50%',
                                    backgroundColor: 'var(--status-success, #22c55e)', display: 'block',
                                }} />
                            </span>
                            Running
                        </span>
                    )}
                    {isAIMerging && (
                        <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            padding: '2px 8px', borderRadius: 'var(--radius-pill)',
                            backgroundColor: 'rgba(147, 51, 234, 0.12)',
                            border: '1px solid rgba(147, 51, 234, 0.3)',
                            color: '#c084fc',
                            fontSize: 11, fontWeight: 700, letterSpacing: '0.04em',
                            textTransform: 'uppercase', flexShrink: 0,
                        }}>
                            <span style={{ position: 'relative', display: 'inline-flex', width: 6, height: 6, flexShrink: 0 }}>
                                <span style={{
                                    position: 'absolute', inset: 0, borderRadius: '50%',
                                    backgroundColor: '#a855f7',
                                    animation: 'spb-ping 1.4s ease-out infinite', opacity: 0.6,
                                }} />
                                <span style={{
                                    position: 'relative', width: 6, height: 6, borderRadius: '50%',
                                    backgroundColor: '#a855f7', display: 'block',
                                }} />
                            </span>
                            Consolidating
                        </span>
                    )}
                    {isQueued && (
                        <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            padding: '2px 8px', borderRadius: 'var(--radius-pill)',
                            backgroundColor: 'var(--bg-elevated)',
                            border: '1px solid var(--border-default)',
                            color: 'var(--text-muted)',
                            fontSize: 11, fontWeight: 700, letterSpacing: '0.04em',
                            textTransform: 'uppercase', flexShrink: 0,
                        }}>
                            Queued
                        </span>
                    )}
                    {isCancelling && (
                        <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            padding: '2px 8px', borderRadius: 'var(--radius-pill)',
                            backgroundColor: 'var(--status-error-bg)',
                            border: '1px solid var(--danger-border)',
                            color: 'var(--status-error)',
                            fontSize: 11, fontWeight: 700, letterSpacing: '0.04em',
                            textTransform: 'uppercase', flexShrink: 0,
                        }}>
                            Stopping...
                        </span>
                    )}

                    {/* Current scanning step / message */}
                    <span style={{
                        fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)',
                        fontFamily: 'var(--font-sans)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                        {currentTool && !isAIMerging
                            ? <>Scanning: <strong style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{getToolDisplayName(currentTool)}</strong></>
                            : isAIMerging
                            ? <>Consolidating findings & deduplicating vulnerabilities...</>
                            : isQueued
                            ? <>Awaiting available scan worker slot...</>
                            : <>Scan actively running...</>}
                    </span>
                </div>

                {/* Real progress percentage */}
                {currentProgress !== undefined && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        <span style={{
                            fontSize: 14, fontWeight: 800, color: 'var(--accent-primary)',
                            fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                            letterSpacing: '-0.02em',
                        }}>
                            {pct}%
                        </span>
                    </div>
                )}
            </div>

            {/* Active Real Progress Bar */}
            <div
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Scan progress: ${pct}%`}
                style={{
                    width: '100%',
                    height: 8,
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    boxShadow: 'inset 0 1px 2px rgba(0, 0, 0, 0.25)',
                    position: 'relative',
                    overflow: 'hidden',
                    marginBottom: 14,
                }}
            >
                {/* Ambient radar sweep across the entire track while scanning */}
                {isRunning && (
                    <div
                        style={{
                            position: 'absolute',
                            inset: 0,
                            background: 'linear-gradient(90deg, transparent 0%, rgba(99, 102, 241, 0.25) 50%, transparent 100%)',
                            animation: 'spb-radar-sweep 2.2s ease-in-out infinite',
                            pointerEvents: 'none',
                        }}
                    />
                )}

                {/* Progress Fill tracking actual pct */}
                <div
                    style={{
                        height: '100%',
                        borderRadius: 'var(--radius-pill)',
                        width: `${Math.max(pct, isRunning ? 3 : 0)}%`,
                        background: 'linear-gradient(90deg, var(--accent-primary, #6366f1) 0%, #4f46e5 50%, #818cf8 100%)',
                        boxShadow: isRunning ? '0 0 12px rgba(99, 102, 241, 0.55)' : 'none',
                        transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
                        position: 'relative',
                        overflow: 'hidden',
                    }}
                >
                    {/* Active live barber-pole moving stream (high contrast striped energy pattern) */}
                    {isRunning && (
                        <div
                            style={{
                                position: 'absolute',
                                inset: 0,
                                backgroundImage: 'repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.3) 0, rgba(255, 255, 255, 0.3) 10px, transparent 10px, transparent 20px)',
                                backgroundSize: '28px 28px',
                                animation: 'spb-stream 0.75s linear infinite',
                                pointerEvents: 'none',
                            }}
                        />
                    )}

                    {/* High-visibility continuously traveling laser shimmer sweep */}
                    {isRunning && (
                        <div
                            style={{
                                position: 'absolute',
                                top: 0,
                                bottom: 0,
                                width: '50%',
                                background: 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.6) 50%, transparent 100%)',
                                animation: 'spb-shimmer 1.4s ease-in-out infinite',
                                pointerEvents: 'none',
                            }}
                        />
                    )}

                    {/* Active scanner head / leading edge glow beacon */}
                    {isRunning && pct < 100 && (
                        <div
                            style={{
                                position: 'absolute',
                                right: 0,
                                top: 0,
                                bottom: 0,
                                width: 6,
                                backgroundColor: '#ffffff',
                                borderRadius: 'var(--radius-pill)',
                                boxShadow: '0 0 10px 3px #818cf8, 0 0 18px 5px rgba(99, 102, 241, 0.85), 0 0 3px #ffffff',
                                animation: 'spb-head-pulse 0.9s ease-in-out infinite alternate',
                                pointerEvents: 'none',
                            }}
                        />
                    )}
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
                                <Loader2 size={11} className="animate-spin text-[var(--accent-primary)] shrink-0" />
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
                            <Loader2 size={11} className="animate-spin text-[#c084fc] shrink-0" />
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
                @keyframes spb-stream {
                    0%   { background-position: 0 0; }
                    100% { background-position: 28px 0; }
                }
                @keyframes spb-shimmer {
                    0%   { transform: translateX(-150%); }
                    100% { transform: translateX(250%); }
                }
                @keyframes spb-radar-sweep {
                    0%   { transform: translateX(-100%); }
                    100% { transform: translateX(300%); }
                }
                @keyframes spb-head-pulse {
                    0%   { opacity: 0.6; transform: scaleY(0.8); }
                    100% { opacity: 1; transform: scaleY(1.2); }
                }
                @keyframes spb-ping {
                    0%   { transform: scale(1);   opacity: 0.7; }
                    100% { transform: scale(2.4); opacity: 0; }
                }
                @keyframes spb-spin {
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
}
