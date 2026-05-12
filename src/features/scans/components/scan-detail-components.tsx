'use client';
// src/features/scans/components/ScanProgressBar.tsx

import React from 'react';
import { Clock, AlertCircle, Timer, CheckCircle2, XCircle } from 'lucide-react';
import type { ToolStatus } from '@/features/scans/hooks/use-scan-polling';

interface Props {
    currentStatus:   string;
    currentProgress: number | undefined;
    currentTool:     string | null;
    toolStatuses?:   Record<string, ToolStatus>;
    scanMode?:       string | null;
    currentPhase?:   number | null;
    phases?:         any[] | null;
    tools?:          string[];
    startedAt?:      string | null;
    findingsCount?:  number;
}

export function ScanProgressBar({ currentStatus, currentProgress, currentTool, toolStatuses, scanMode, currentPhase, phases, tools = [], startedAt, findingsCount = 0 }: Props) {
    if (currentStatus !== 'running' && currentStatus !== 'queued') return null;

    const isAdaptive = scanMode === 'adaptive';
    const phase1     = phases?.[0];
    const phase2     = phases?.[1];
    const pct        = currentProgress ?? 0;

    // ── "last updated" counter ─────────────────────────────────────────────
    const [secondsSinceUpdate, setSecondsSinceUpdate] = React.useState(0);
    React.useEffect(() => {
        setSecondsSinceUpdate(0);
        const id = setInterval(() => setSecondsSinceUpdate(s => s + 1), 1000);
        return () => clearInterval(id);
    }, [currentProgress, currentTool]);

    // ── Estimate remaining time ────────────────────────────────────────────
    let estRemainingMin: number | null = null;
    if (startedAt && pct > 2) {
        const elapsedMs  = Date.now() - new Date(startedAt).getTime();
        const totalEstMs = elapsedMs / (pct / 100);
        estRemainingMin  = Math.round((totalEstMs - elapsedMs) / 60000);
    }

    // ── Elapsed "X ago" ────────────────────────────────────────────────────
    let startedAgo = '';
    if (startedAt) {
        const mins = Math.floor((Date.now() - new Date(startedAt).getTime()) / 60000);
        startedAgo = mins < 1 ? 'just now' : `${mins}m ago`;
    }

    // ── Tool pipeline ──────────────────────────────────────────────────────
    // currentTool = the tool currently running; tools before it = completed, after = pending
    const currentToolIdx = currentTool ? tools.indexOf(currentTool) : -1;

    return (
        <div>
            {/* ── Adaptive phase display (unchanged) ── */}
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
                                    {phase1?.status === 'completed' ? `${phase1.findings_count ?? 0} findings` : currentPhase === 1 ? 'Discovery running…' : 'httpx · dns · headers · waf'}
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
                        <div style={{ padding: '8px 12px', borderRadius: 'var(--radius-sm)', marginBottom: 10, backgroundColor: 'var(--accent-primary-muted)', border: '1px solid var(--accent-primary)', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                            <span style={{ color: 'var(--accent-primary)', fontSize: 10, flexShrink: 0 }}>◈</span>
                            <span style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, fontFamily: 'var(--font-sans)' }}>{phase2.ai_reasoning}</span>
                        </div>
                    )}
                </div>
            )}

            {/* ── 1. Progress header row ── */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
                    Scan in progress
                </span>
                {currentProgress !== undefined && (
                    <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)' }}>
                        {pct}%
                    </span>
                )}
            </div>

            {/* ── 2. Progress bar ── */}
            <div style={{ width: '100%', height: 8, borderRadius: 'var(--radius-pill)', overflow: 'hidden', backgroundColor: 'var(--bg-elevated)', marginBottom: 16 }}>
                <div style={{
                    height: '100%',
                    borderRadius: 'var(--radius-pill)',
                    width: `${pct || 5}%`,
                    background: 'linear-gradient(90deg, var(--accent-primary) 0%, var(--accent-secondary) 100%)',
                    transition: 'width 0.8s ease',
                    position: 'relative',
                    overflow: 'hidden',
                }}>
                    {/* Shimmer overlay */}
                    <div style={{
                        position: 'absolute', inset: 0,
                        background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.18) 50%, transparent 100%)',
                        animation: 'spb-shimmer 1.8s ease-in-out infinite',
                    }} />
                </div>
            </div>

            {/* ── 3. Tool pipeline ── */}
            {tools.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                    {tools.map((tool, idx) => {
                        const ts: ToolStatus = toolStatuses?.[tool]
                            ?? (tool === currentTool ? 'running' : (currentToolIdx >= 0 && idx < currentToolIdx ? 'done' : 'pending'));

                        if (ts === 'running') return (
                            <div key={tool} style={{
                                display: 'inline-flex', alignItems: 'center', gap: 6,
                                padding: '4px 10px', borderRadius: 'var(--radius-pill)',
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
                                {tool}
                                <span style={{ width: 10, height: 10, borderRadius: '50%', border: '1.5px solid var(--accent-primary)', borderTopColor: 'transparent', animation: 'spb-spin 0.7s linear infinite', display: 'inline-block', flexShrink: 0 }} />
                            </div>
                        );

                        if (ts === 'done') return (
                            <div key={tool} style={{
                                display: 'inline-flex', alignItems: 'center', gap: 5,
                                padding: '4px 10px', borderRadius: 'var(--radius-pill)',
                                backgroundColor: 'var(--status-success-bg)',
                                border: '1px solid color-mix(in srgb, var(--status-success) 20%, transparent)',
                                fontSize: 11, fontWeight: 500,
                                color: 'var(--status-success)',
                                fontFamily: 'var(--font-sans)',
                            }}>
                                <CheckCircle2 size={12} style={{ flexShrink: 0 }} />
                                {tool}
                            </div>
                        );

                        if (ts === 'failed') return (
                            <div key={tool} style={{
                                display: 'inline-flex', alignItems: 'center', gap: 5,
                                padding: '4px 10px', borderRadius: 'var(--radius-pill)',
                                backgroundColor: 'var(--sev-critical-bg)',
                                border: '1px solid var(--sev-critical-border)',
                                fontSize: 11, fontWeight: 500,
                                color: 'var(--sev-critical-text)',
                                fontFamily: 'var(--font-sans)',
                            }}>
                                <XCircle size={12} style={{ flexShrink: 0 }} />
                                {tool}
                            </div>
                        );

                        return (
                            <div key={tool} style={{
                                display: 'inline-flex', alignItems: 'center', gap: 5,
                                padding: '4px 10px', borderRadius: 'var(--radius-pill)',
                                backgroundColor: 'var(--bg-elevated)',
                                border: '1px solid var(--border-default)',
                                fontSize: 11, fontWeight: 400,
                                color: 'var(--text-muted)',
                                fontFamily: 'var(--font-sans)',
                            }}>
                                <span style={{ width: 7, height: 7, borderRadius: '50%', border: '1.5px solid var(--border-strong)', display: 'inline-block', flexShrink: 0 }} />
                                {tool}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ── 4. Stats row ── */}
            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginBottom: 10 }}>
                {startedAgo && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                        <Clock size={13} style={{ flexShrink: 0 }} />
                        Started {startedAgo}
                    </span>
                )}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: findingsCount > 0 ? 'var(--accent-primary)' : 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                    <AlertCircle size={13} style={{ flexShrink: 0 }} />
                    Findings so far: {findingsCount}
                </span>
                {estRemainingMin !== null && estRemainingMin > 0 && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                        <Timer size={13} style={{ flexShrink: 0 }} />
                        Est. remaining: ~{estRemainingMin}m
                    </span>
                )}
            </div>

            {/* ── 5. Last updated ── */}
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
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

// ── ScanErrorBanners ──────────────────────────────────────────────────────────

interface ErrorBannersProps {
    currentStatus: string;
    scanError:     string | null | undefined;
    toolErrors:    Record<string, string> | null | undefined;
    actionError:   string | null;
    onDismissActionError: () => void;
}

export function ScanErrorBanners({ currentStatus, scanError, toolErrors, actionError, onDismissActionError }: ErrorBannersProps) {
    return (
        <>
            {actionError && (
                <div style={{ padding: '8px 14px', borderRadius: 'var(--radius-sm)', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', color: 'var(--sev-high-text)', marginBottom: 0, fontFamily: 'var(--font-sans)' }}>
                    <span>{actionError}</span>
                    <button onClick={onDismissActionError} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--sev-high-text)', fontSize: 13, marginLeft: 12, fontFamily: 'var(--font-sans)' }}>✕</button>
                </div>
            )}

            {(currentStatus === 'failed' || currentStatus === 'cancelled') && scanError && (
                <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', fontSize: 12, backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)' }}>
                    <p style={{ fontWeight: 700, marginBottom: 4 }}>Scan {currentStatus}</p>
                    <p style={{ color: 'var(--text-secondary)', margin: 0 }}>{scanError}</p>
                </div>
            )}

            {toolErrors && Object.keys(toolErrors).length > 0 && (
                <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', fontSize: 12, backgroundColor: 'var(--sev-medium-bg)', border: '1px solid var(--sev-medium-border)', color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)' }}>
                    <p style={{ fontWeight: 700, marginBottom: 6 }}>Some tools had errors</p>
                    <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                        {Object.entries(toolErrors).map(([tool, err]) => (
                            <li key={tool} style={{ color: 'var(--text-secondary)', marginBottom: 2, fontSize: 12, fontFamily: 'var(--font-sans)' }}>• {tool}: {err}</li>
                        ))}
                    </ul>
                </div>
            )}
        </>
    );
}

// ── ScanMetaGrid ──────────────────────────────────────────────────────────────

import { formatDate } from '@/features/findings/services/findings.service';

function formatDuration(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.round(seconds % 60);
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

interface MetaGridProps {
    tools:            string[];
    startedAt:        string;
    durationSeconds:  number | undefined;
    findingsCount:    number;
    findingsLoading:  boolean;
}

export function ScanMetaGrid({ tools, startedAt, durationSeconds, findingsCount, findingsLoading }: MetaGridProps) {
    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 20, paddingTop: 20, borderTop: '1px solid var(--border-subtle)' }}>
            <div>
                <p style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', marginBottom: 6, fontFamily: 'var(--font-sans)' }}>Tools</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {tools.length > 0 ? tools.map(t => (
                        <span key={t} style={{ padding: '3px 8px', borderRadius: 'var(--radius-sm)', fontSize: 11, backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{t}</span>
                    )) : <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>—</span>}
                </div>
            </div>
            <div>
                <p style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', marginBottom: 6, fontFamily: 'var(--font-sans)' }}>Started</p>
                <p style={{ fontSize: 13, color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-sans)' }}>{formatDate(startedAt, true)}</p>
            </div>
            <div>
                <p style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', marginBottom: 6, fontFamily: 'var(--font-sans)' }}>Duration</p>
                <p style={{ fontSize: 13, color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-sans)' }}>
                    {durationSeconds ? formatDuration(durationSeconds) : '—'}
                </p>
            </div>
            <div>
                <p style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', marginBottom: 6, fontFamily: 'var(--font-sans)' }}>Findings</p>
                <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-sans)' }}>
                    {findingsLoading ? '...' : findingsCount}
                </p>
            </div>
        </div>
    );
}

// ── ScanSeverityChips ─────────────────────────────────────────────────────────

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;
const SEVERITY_CFG: Record<string, { color: string; bg: string }> = {
    critical: { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)'     },
    high:     { color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)'         },
    medium:   { color: 'var(--accent-primary)',   bg: 'var(--sev-medium-bg)'       },
    low:      { color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)'          },
    info:     { color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)'         },
};

interface SeverityChipsProps {
    severityCounts: Record<string, number>;
    severityFilter: string;
    onFilter:       (sev: string) => void;
}

export function ScanSeverityChips({ severityCounts, severityFilter, onFilter }: SeverityChipsProps) {
    if (Object.values(severityCounts).every(v => v === 0)) return null;
    return (
        <div className="sev-chips-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
            {SEVERITY_ORDER.map(sev => {
                const count  = severityCounts[sev] ?? 0;
                const cfg    = SEVERITY_CFG[sev];
                const active = severityFilter === sev;
                return (
                    <button key={sev} onClick={() => onFilter(active ? 'all' : sev)}
                        style={{ padding: '14px 8px', textAlign: 'center', borderRadius: 'var(--radius-md)', cursor: 'pointer', transition: 'all 0.15s', backgroundColor: active ? cfg.bg : 'var(--bg-card)', border: `1px solid ${active ? cfg.color : 'var(--border-default)'}`, outline: 'none', fontFamily: 'var(--font-sans)' }}
                        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.borderColor = cfg.color)}
                        onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; }}>
                        <p style={{ fontSize: 24, fontWeight: 700, color: cfg.color, margin: 0, fontFamily: 'var(--font-sans)' }}>{count}</p>
                        <p style={{ fontSize: 10, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', margin: '4px 0 0', fontFamily: 'var(--font-sans)' }}>{sev}</p>
                    </button>
                );
            })}
        </div>
    );
}

// ── ScanFindingsTable ─────────────────────────────────────────────────────────

import { Sparkles } from 'lucide-react';
import FindingSeverityBadge from '@/components/findings/FindingSeverityBadge';
import FindingStatusBadge   from '@/components/findings/FindingStatusBadge';
import { extractCVE, type Finding } from '@/features/findings/services/findings.service';

function hasAIRemediation(f: Finding): boolean {
    const raw = f.ai_remediation as Record<string, unknown> | null;
    return !!(raw && typeof raw.text === 'string' && !raw.__error__);
}

interface FindingsTableProps {
    findings:        Finding[];
    filteredFindings: Finding[];
    findingsLoading: boolean;
    severityFilter:  string;
    currentStatus:   string;
    onClearFilter:   () => void;
    onRefresh:       () => void;
    onSelectFinding: (f: Finding) => void;
}

export function ScanFindingsTable({
    findings, filteredFindings, findingsLoading,
    severityFilter, currentStatus,
    onClearFilter, onRefresh, onSelectFinding,
}: FindingsTableProps) {
    return (
        <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px', borderBottom: '1px solid var(--border-default)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
                        Findings
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                        {!findingsLoading && `(${filteredFindings.length}${severityFilter !== 'all' ? ` ${severityFilter}` : ''})`}
                    </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {severityFilter !== 'all' && (
                        <button onClick={onClearFilter} style={{ fontSize: 12, color: 'var(--sev-high-text)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>✕ Clear filter</button>
                    )}
                    <button onClick={onRefresh}
                        style={{ fontSize: 12, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
                        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-primary)')}
                        onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}>
                        ↻ Refresh
                    </button>
                </div>
            </div>

            {findingsLoading ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 0', gap: 8, color: 'var(--text-muted)' }}>
                    <div style={{ width: 16, height: 16, borderRadius: '50%', border: '1.5px solid var(--accent-primary)', borderTopColor: 'transparent', animation: 'spin 0.7s linear infinite' }} />
                    <span style={{ fontSize: 12, fontFamily: 'var(--font-sans)' }}>Loading findings...</span>
                </div>
            ) : filteredFindings.length === 0 ? (
                <div style={{ padding: '48px 20px', textAlign: 'center' }}>
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                        {currentStatus === 'completed'
                            ? (severityFilter !== 'all' ? `No ${severityFilter} findings` : 'No findings for this scan')
                            : 'Findings will appear when scan completes'}
                    </p>
                </div>
            ) : (
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                                {[
                                    { label: 'Severity',     cls: ''                },
                                    { label: 'Title',        cls: ''                },
                                    { label: 'Description',  cls: 'fcol-desc'       },
                                    { label: 'Tool',         cls: 'fcol-tool'       },
                                    { label: 'CVE',          cls: 'fcol-cve'        },
                                    { label: 'Status',       cls: 'fcol-status'     },
                                    { label: '',             cls: ''                },
                                ].map((h, i) => (
                                    <th key={i} className={h.cls} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', whiteSpace: 'nowrap', fontFamily: 'var(--font-sans)' }}>{h.label}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filteredFindings.map((finding, idx) => {
                                const cve = extractCVE(finding.evidence);
                                return (
                                    <tr key={finding.id}
                                        style={{ borderBottom: idx < filteredFindings.length - 1 ? '1px solid var(--border-subtle)' : 'none', cursor: 'pointer', transition: 'background 0.1s' }}
                                        onClick={() => onSelectFinding(finding)}
                                        onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                                        onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                                        <td style={{ padding: '10px 16px' }}><FindingSeverityBadge severity={finding.severity} size="sm" /></td>
                                        <td style={{ padding: '10px 16px', fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', maxWidth: 200, fontFamily: 'var(--font-sans)' }}>
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                                {finding.title}
                                                {hasAIRemediation(finding) && (
                                                    <span title="AI remediation available" style={{ display: 'inline-flex', alignItems: 'center', gap: 3, padding: '1px 6px', fontSize: 9, fontWeight: 600, color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', borderRadius: 'var(--radius-sm)', flexShrink: 0 }}>
                                                        <Sparkles size={9} />AI
                                                    </span>
                                                )}
                                            </span>
                                        </td>
                                        <td className="fcol-desc" style={{ padding: '10px 16px', fontSize: 12, color: 'var(--text-muted)', maxWidth: 260, fontFamily: 'var(--font-sans)' }}>
                                        {finding.description
                                            ? <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{finding.description}</span>
                                            : <span style={{ color: 'var(--text-faint)' }}>—</span>}
                                    </td>
                                    <td className="fcol-tool" style={{ padding: '10px 16px', fontSize: 12, color: 'var(--text-secondary)', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)' }}>{finding.tool}</td>
                                    <td className="fcol-cve" style={{ padding: '10px 16px', whiteSpace: 'nowrap' }}>
                                        {cve
                                            ? <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 'var(--radius-sm)', color: 'var(--sev-info-text)', backgroundColor: 'var(--sev-info-bg)', border: '1px solid var(--sev-info-border)', fontFamily: 'var(--font-mono)' }}>{cve}</span>
                                            : <span style={{ color: 'var(--text-faint)' }}>—</span>}
                                    </td>
                                        <td className="fcol-status" style={{ padding: '10px 16px' }}><FindingStatusBadge status={finding.status} size="sm" /></td>
                                        <td style={{ padding: '10px 16px', textAlign: 'right' }}>
                                            <button onClick={e => { e.stopPropagation(); onSelectFinding(finding); }}
                                                style={{ fontSize: 12, color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer', opacity: 0, transition: 'opacity 0.1s', fontFamily: 'var(--font-sans)' }}
                                                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
                                                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '0')}>
                                                Details →
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}