'use client';
// src/features/scans/components/ScanRowParts.tsx
// Shared presentational atoms for ScanRow — split out to keep ScanRow under 350 lines.

import React from 'react';
import { mono } from './scans-shared';

export const SEV_CONFIG = [
    {
        key: 'critical',
        label: 'Critical',
        short: 'Crit',
        riskLabel: 'Critical Risk',
        dot: 'var(--sev-critical-dot)',
        text: 'var(--sev-critical-text)',
        bg: 'var(--sev-critical-bg)',
        border: 'var(--sev-critical-border)',
    },
    {
        key: 'high',
        label: 'High',
        short: 'High',
        riskLabel: 'High Risk',
        dot: 'var(--sev-high-dot)',
        text: 'var(--sev-high-text)',
        bg: 'var(--sev-high-bg)',
        border: 'var(--sev-high-border)',
    },
    {
        key: 'medium',
        label: 'Medium',
        short: 'Med',
        riskLabel: 'Medium Risk',
        dot: 'var(--sev-medium-dot)',
        text: 'var(--sev-medium-text)',
        bg: 'var(--sev-medium-bg)',
        border: 'var(--sev-medium-border)',
    },
    {
        key: 'low',
        label: 'Low',
        short: 'Low',
        riskLabel: 'Low Risk',
        dot: 'var(--sev-low-dot)',
        text: 'var(--sev-low-text)',
        bg: 'var(--sev-low-bg)',
        border: 'var(--sev-low-border)',
    },
    {
        key: 'info',
        label: 'Info',
        short: 'Info',
        riskLabel: 'Informational',
        dot: 'var(--sev-info-dot)',
        text: 'var(--sev-info-text)',
        bg: 'var(--sev-info-bg)',
        border: 'var(--sev-info-border)',
    },
] as const;

export const SEV_DOTS = SEV_CONFIG.map(s => ({ key: s.key, dot: s.dot, text: s.text })) as readonly {
    key: string;
    dot: string;
    text: string;
}[];

import { getToolDisplayName } from '@/lib/config/tools';
import { ShieldCheck, AlertTriangle, Loader2 } from 'lucide-react';

export function ToolPill({ name }: { name: string }) {
    const displayName = getToolDisplayName(name);
    return (
        <span style={{
            padding: '3px 8px', fontSize: 11, fontWeight: 600,
            color: 'var(--text-secondary)',
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-sm)',
            whiteSpace: 'nowrap',
        }}>
            {displayName}
        </span>
    );
}

export interface FindingPreviewItem {
    title:    string;
    severity: string;
}

export interface FindingsPillsProps {
    count: number;
    bySev?: Record<string, number> | null;
    status?: string;
    isBulk?: boolean;
    totalTargets?: number;
    completedTargets?: number;
    findingsPreview?: FindingPreviewItem[] | null;
    aiInsights?: unknown;
    compact?: boolean;
}

function extractAiDetails(aiInsights: unknown): { topFindingTitle?: string; aiSummary?: string } {
    if (!aiInsights || typeof aiInsights !== 'object') return {};
    const ai = aiInsights as Record<string, unknown>;
    const aiSummary = typeof ai.summary === 'string' && ai.summary.trim() ? ai.summary.trim() : undefined;
    let topFindingTitle: string | undefined;

    if (Array.isArray(ai.critical_findings) && ai.critical_findings.length > 0) {
        const first = ai.critical_findings[0];
        if (first && typeof first === 'object' && 'title' in first && typeof first.title === 'string') {
            topFindingTitle = first.title;
        }
    } else if (Array.isArray(ai.high_findings) && ai.high_findings.length > 0) {
        const first = ai.high_findings[0];
        if (first && typeof first === 'object' && 'title' in first && typeof first.title === 'string') {
            topFindingTitle = first.title;
        }
    }

    return { topFindingTitle, aiSummary };
}

// Renders meaningful scan findings information:
// - Compact preview of actual finding title/name with its severity
// - Clean / 0 issues detected state with clear confirmation
// - Highest severity risk level & badge fallback
// - Human-readable breakdown of categories
// - Proportional severity distribution mini-bar
// - Scan state awareness (running, failed, queued, cancelled)
export function FindingsPills({
    count,
    bySev,
    status = '',
    isBulk = false,
    totalTargets,
    completedTargets,
    findingsPreview,
    aiInsights,
    compact = false,
}: FindingsPillsProps) {
    const normStatus = (status || '').toLowerCase();
    const isActive = normStatus === 'running' || normStatus === 'initializing' || normStatus === 'cancelling';
    const isQueued = normStatus === 'queued';
    const isFailed = normStatus === 'failed' || normStatus === 'timeout';
    const isCancelled = normStatus === 'cancelled';

    // ── 1. ACTIVE / QUEUED SCANS WITH NO FINDINGS YET ────────────────────────
    if (count === 0 && (isActive || isQueued)) {
        if (isQueued) {
            if (compact) {
                return (
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>
                        Queued
                    </span>
                );
            }
            return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                    <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                        padding: '2px 7px', borderRadius: 'var(--radius-xs)',
                        fontSize: 11, fontWeight: 600,
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid var(--border-default)',
                        color: 'var(--text-muted)',
                        width: 'fit-content',
                    }}>
                        Queued
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Awaiting analysis
                    </span>
                </div>
            );
        }

        if (compact) {
            return (
                <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    padding: '2px 6px', borderRadius: 'var(--radius-xs)',
                    fontSize: 11, fontWeight: 600,
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-default)',
                    color: 'var(--accent-primary)',
                }}>
                    <Loader2 size={11} className="animate-spin" />
                    Scanning
                </span>
            );
        }

        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                    padding: '2px 7px', borderRadius: 'var(--radius-xs)',
                    fontSize: 11, fontWeight: 600,
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-default)',
                    color: 'var(--accent-primary)',
                    width: 'fit-content',
                }}>
                    <Loader2 size={11} className="animate-spin" />
                    Scanning...
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    Audit in progress
                </span>
            </div>
        );
    }

    // ── 2. FAILED OR CANCELLED WITH NO FINDINGS ──────────────────────────────
    if (count === 0 && isFailed) {
        if (compact) {
            return (
                <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    padding: '2px 6px', borderRadius: 'var(--radius-xs)',
                    fontSize: 11, fontWeight: 600,
                    backgroundColor: 'var(--status-error-bg)',
                    border: '1px solid var(--danger-border)',
                    color: 'var(--status-error)',
                }}>
                    <AlertTriangle size={11} />
                    Failed
                </span>
            );
        }
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                    padding: '2px 7px', borderRadius: 'var(--radius-xs)',
                    fontSize: 11, fontWeight: 600,
                    backgroundColor: 'var(--status-error-bg)',
                    border: '1px solid var(--danger-border)',
                    color: 'var(--status-error)',
                    width: 'fit-content',
                }}>
                    <AlertTriangle size={11} />
                    Scan Failed
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    No findings generated
                </span>
            </div>
        );
    }

    if (count === 0 && isCancelled) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
                    Cancelled
                </span>
                {!compact && (
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Execution aborted
                    </span>
                )}
            </div>
        );
    }

    // ── 3. CLEAN SCAN (0 FINDINGS FOUND) ────────────────────────────────────
    if (count === 0) {
        if (compact) {
            return (
                <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    padding: '2px 6px', borderRadius: 'var(--radius-xs)',
                    fontSize: 11, fontWeight: 600,
                    backgroundColor: 'var(--status-success-bg)',
                    border: '1px solid var(--success-border)',
                    color: 'var(--status-success)',
                }}>
                    <ShieldCheck size={11} strokeWidth={2.2} />
                    Clean (0)
                </span>
            );
        }

        const subtext = isBulk
            ? (totalTargets ? `Clean across ${totalTargets} targets` : 'Clean across all targets')
            : 'No vulnerabilities detected';

        return (
            <div
                style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}
                title={subtext}
            >
                <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                    padding: '2px 7px', borderRadius: 'var(--radius-xs)',
                    fontSize: 11, fontWeight: 600,
                    backgroundColor: 'var(--status-success-bg)',
                    border: '1px solid var(--success-border)',
                    color: 'var(--status-success)',
                    width: 'fit-content',
                }}>
                    <ShieldCheck size={12} strokeWidth={2.2} />
                    Clean · 0 Issues
                </span>
                <span style={{
                    fontSize: 11, color: 'var(--text-muted)',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                    {subtext}
                </span>
            </div>
        );
    }

    // ── 4. FINDINGS DETECTED (> 0) ──────────────────────────────────────────
    const nonZero = bySev
        ? SEV_CONFIG.filter(s => (bySev[s.key] ?? 0) > 0)
        : [];
    const highest = nonZero[0] ?? null;
    const { topFindingTitle, aiSummary } = extractAiDetails(aiInsights);

    const topFinding = findingsPreview && findingsPreview.length > 0 ? findingsPreview[0] : null;
    const topSevKey = (topFinding?.severity || '').toLowerCase();
    const topSevConfig = SEV_CONFIG.find(s => s.key === topSevKey) ?? highest ?? SEV_CONFIG[1];

    // Build human-friendly breakdown string: "1 High · 2 Med · 1 Info"
    const breakdownText = nonZero.length > 0
        ? nonZero.map(s => `${bySev![s.key]} ${s.short}`).join(' · ')
        : (isBulk
            ? `${count} findings across ${completedTargets ?? totalTargets ?? 'all'} targets`
            : `${count} total finding${count > 1 ? 's' : ''}`);

    // Tooltip detail on hover
    const tooltipParts: string[] = [
        `${count} finding${count > 1 ? 's' : ''} detected:`,
    ];
    if (findingsPreview && findingsPreview.length > 0) {
        findingsPreview.forEach(f => {
            const sevTag = (f.severity || '').toUpperCase();
            tooltipParts.push(`• [${sevTag}] ${f.title}`);
        });
        if (count > findingsPreview.length) {
            tooltipParts.push(`... and ${count - findingsPreview.length} more`);
        }
    } else {
        nonZero.forEach(s => {
            tooltipParts.push(`• ${bySev![s.key]} ${s.label}`);
        });
    }
    if (topFindingTitle && !findingsPreview?.some(f => f.title === topFindingTitle)) {
        tooltipParts.push(`\nTop Finding: ${topFindingTitle}`);
    }
    if (aiSummary) {
        tooltipParts.push(`\nSummary: ${aiSummary}`);
    }
    const tooltipTitle = tooltipParts.join('\n');

    // Primary badge label
    const riskLabel = highest
        ? highest.riskLabel
        : `${count} Finding${count > 1 ? 's' : ''}`;

    const badgeDot = highest ? highest.dot : 'var(--sev-high-dot)';
    const badgeText = highest ? highest.text : 'var(--sev-high-text)';
    const badgeBg = highest ? highest.bg : 'var(--sev-high-bg)';
    const badgeBorder = highest ? highest.border : 'var(--sev-high-border)';

    // Mobile / compact representation
    if (compact) {
        if (topFinding) {
            return (
                <span
                    title={tooltipTitle}
                    style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                        padding: '2px 6px', borderRadius: 'var(--radius-xs)',
                        fontSize: 11, fontWeight: 600,
                        backgroundColor: topSevConfig.bg,
                        border: `1px solid ${topSevConfig.border}`,
                        color: 'var(--text-primary)',
                        maxWidth: '100%',
                        whiteSpace: 'nowrap',
                    }}
                >
                    <span style={{
                        fontSize: 9, fontWeight: 700, textTransform: 'uppercase',
                        color: topSevConfig.text, flexShrink: 0,
                    }}>
                        [{topSevConfig.short}]
                    </span>
                    <span style={{
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        maxWidth: 160, color: 'var(--text-primary)',
                    }}>
                        {topFinding.title}
                    </span>
                    {count > 1 && (
                        <span style={{ opacity: 0.8, fontSize: 10, ...mono, color: 'var(--text-muted)', flexShrink: 0 }}>
                            +{count - 1}
                        </span>
                    )}
                </span>
            );
        }

        return (
            <span
                title={tooltipTitle}
                style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    padding: '2px 6px', borderRadius: 'var(--radius-xs)',
                    fontSize: 11, fontWeight: 600,
                    backgroundColor: badgeBg,
                    border: `1px solid ${badgeBorder}`,
                    color: badgeText,
                    whiteSpace: 'nowrap',
                }}
            >
                <span style={{
                    width: 5, height: 5, borderRadius: '50%',
                    backgroundColor: badgeDot, flexShrink: 0,
                }} />
                <span>{highest ? highest.short : 'Findings'}</span>
                <span style={{ opacity: 0.85, ...mono, fontSize: 10 }}>({count})</span>
            </span>
        );
    }

    // Desktop presentation: Compact Preview of Finding Title with Severity
    if (topFinding) {
        return (
            <div
                title={tooltipTitle}
                style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}
            >
                {/* Compact preview: Severity tag + Finding title */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    <span style={{
                        display: 'inline-flex', alignItems: 'center',
                        padding: '1px 5px', borderRadius: 'var(--radius-xs)',
                        fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
                        backgroundColor: topSevConfig.bg,
                        border: `1px solid ${topSevConfig.border}`,
                        color: topSevConfig.text,
                        flexShrink: 0,
                        letterSpacing: '0.02em',
                    }}>
                        {topSevConfig.short}
                    </span>
                    <span style={{
                        fontSize: 12, fontWeight: 600, color: 'var(--text-primary)',
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        minWidth: 0, flex: 1,
                    }}>
                        {topFinding.title}
                    </span>
                    {isActive && (
                        <span style={{ fontSize: 10, color: 'var(--accent-primary)', fontWeight: 600, flexShrink: 0 }}>
                            Live
                        </span>
                    )}
                </div>

                {/* Subtext: +X more & breakdown */}
                <div style={{
                    display: 'flex', alignItems: 'center', gap: 5,
                    fontSize: 11, color: 'var(--text-muted)', fontWeight: 500,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                    {count > 1 ? (
                        <>
                            <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                                +{count - 1} more
                            </span>
                            <span style={{ color: 'var(--border-strong)' }}>·</span>
                            <span style={{ ...mono }}>{breakdownText}</span>
                        </>
                    ) : (
                        <span>1 finding detected</span>
                    )}
                </div>
            </div>
        );
    }

    // Desktop fallback presentation when no finding titles (e.g. bulk scans):
    return (
        <div
            title={tooltipTitle}
            style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}
        >
            {/* Primary takeaway badge */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                    padding: '2px 7px', borderRadius: 'var(--radius-xs)',
                    fontSize: 11, fontWeight: 700,
                    backgroundColor: badgeBg,
                    border: `1px solid ${badgeBorder}`,
                    color: badgeText,
                    width: 'fit-content',
                    whiteSpace: 'nowrap',
                }}>
                    <span style={{
                        width: 6, height: 6, borderRadius: '50%',
                        backgroundColor: badgeDot, flexShrink: 0,
                    }} />
                    <span>{riskLabel}</span>
                    <span style={{ opacity: 0.85, ...mono, fontSize: 10, fontWeight: 600 }}>
                        ({count})
                    </span>
                </span>
                {isActive && (
                    <span style={{ fontSize: 10, color: 'var(--accent-primary)', fontWeight: 600 }}>
                        Live
                    </span>
                )}
            </div>

            {/* Proportional severity distribution mini-bar (if breakdown exists) */}
            {nonZero.length > 0 && (
                <div style={{
                    display: 'flex', height: 3, width: '100%', maxWidth: 150,
                    borderRadius: 2, overflow: 'hidden', gap: 1, backgroundColor: 'var(--bg-elevated)',
                }}>
                    {nonZero.map(s => (
                        <div
                            key={s.key}
                            style={{
                                flex: bySev![s.key] ?? 0,
                                backgroundColor: s.dot,
                                minWidth: 3,
                            }}
                        />
                    ))}
                </div>
            )}

            {/* Plain English breakdown text */}
            <div style={{
                fontSize: 11, color: 'var(--text-muted)', fontWeight: 500,
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                maxWidth: '100%', ...mono,
            }}>
                {breakdownText}
            </div>
        </div>
    );
}
