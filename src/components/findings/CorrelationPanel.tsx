'use client';
// src/components/findings/CorrelationPanel.tsx

import { useState, useEffect, useCallback } from 'react';
import { findingsAPI, type CorrelationResponse, type SystemicIssue } from '@/features/findings/services/findings.service';
import { logger } from '@/lib/utils/logger';

const SEV_STYLE: Record<string, { color: string; bg: string; border: string }> = {
    critical: { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)',  border: 'var(--sev-critical-border)' },
    high:     { color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',      border: 'var(--sev-high-border)'     },
    medium:   { color: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',    border: 'var(--sev-medium-border)'   },
    low:      { color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',       border: 'var(--sev-low-border)'      },
    info:     { color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',      border: 'var(--sev-info-border)'     },
};

function SevBadge({ severity }: { severity: string }) {
    const s = SEV_STYLE[severity.toLowerCase()] ?? SEV_STYLE.info;
    return (
        <span style={{
            fontSize: 9, fontWeight: 700, padding: '2px 7px',
            borderRadius: 4, textTransform: 'uppercase', letterSpacing: '0.06em',
            color: s.color, backgroundColor: s.bg, border: `1px solid ${s.border}`,
            flexShrink: 0, fontFamily: 'var(--font-sans)',
        }}>
            {severity}
        </span>
    );
}

function IssueRow({ issue, index }: { issue: SystemicIssue; index: number }) {
    const [open, setOpen] = useState(index === 0);
    return (
        <div style={{
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-sm)',
            overflow: 'hidden',
            backgroundColor: 'var(--bg-card)',
        }}>
            <button
                onClick={() => setOpen(p => !p)}
                style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                    padding: '10px 14px', background: 'none', border: 'none', cursor: 'pointer',
                    textAlign: 'left',
                }}
            >
                <SevBadge severity={issue.severity} />
                <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
                    {issue.title}
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0, fontFamily: 'var(--font-sans)' }}>
                    {issue.affected_count} target{issue.affected_count !== 1 ? 's' : ''}
                </span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 4 }}>{open ? '▲' : '▼'}</span>
            </button>

            {open && (
                <div style={{ padding: '0 14px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3, fontFamily: 'var(--font-sans)' }}>Impact</div>
                        <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5, fontFamily: 'var(--font-sans)' }}>{issue.impact}</p>
                    </div>
                    <div style={{ backgroundColor: 'var(--accent-primary-muted)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', padding: '8px 12px' }}>
                        <div style={{ fontSize: 10, color: 'var(--accent-primary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3, fontFamily: 'var(--font-sans)' }}>Org-wide fix</div>
                        <p style={{ fontSize: 12, color: 'var(--text-primary)', margin: 0, lineHeight: 1.5, fontFamily: 'var(--font-sans)' }}>{issue.fix}</p>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function CorrelationPanel() {
    const [data,       setData]       = useState<CorrelationResponse | null>(null);
    const [loading,    setLoading]    = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [collapsed,  setCollapsed]  = useState(false);

    const load = useCallback(async (force = false) => {
        if (force) setRefreshing(true); else setLoading(true);
        try {
            const res = await findingsAPI.getCorrelation(force);
            setData(res);
        } catch (err) {
            // Silently degrade UI since correlation is non-critical, but log structured diagnostic
            logger.warn('[CorrelationPanel] Non-critical correlation fetch failed', { err });
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    if (loading) return (
        <div style={{
            backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)', padding: '14px 20px',
            display: 'flex', alignItems: 'center', gap: 8,
        }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', border: '1.5px solid var(--accent-primary)', borderTopColor: 'transparent', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>Analysing patterns across targets…</span>
        </div>
    );

    if (!data?.available) return null;

    const issues = data.systemic_issues ?? [];

    return (
        <div style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
        }}>
            {/* Header */}
            <div style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '12px 20px', borderBottom: collapsed ? 'none' : '1px solid var(--border-default)',
                backgroundColor: 'var(--bg-elevated)',
            }}>
                <span style={{ fontSize: 14 }}>◈</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
                            Cross-Target Analysis
                        </span>
                        {data.cached && (
                            <span style={{ fontSize: 9, color: 'var(--text-muted)', padding: '1px 6px', border: '1px solid var(--border-default)', borderRadius: 4, fontFamily: 'var(--font-sans)' }}>
                                cached
                            </span>
                        )}
                        <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                            {data.pattern_count} pattern{data.pattern_count !== 1 ? 's' : ''} · {data.target_count} target{data.target_count !== 1 ? 's' : ''}
                        </span>
                    </div>
                    {!collapsed && data.headline && (
                        <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '2px 0 0', fontFamily: 'var(--font-sans)', lineHeight: 1.4 }}>
                            {data.headline}
                        </p>
                    )}
                </div>
                <button
                    onClick={() => load(true)}
                    disabled={refreshing}
                    title="Refresh analysis"
                    style={{
                        padding: '4px 10px', fontSize: 11, borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--border-default)', backgroundColor: 'transparent',
                        color: 'var(--text-muted)', cursor: refreshing ? 'not-allowed' : 'pointer',
                        fontFamily: 'var(--font-sans)', opacity: refreshing ? 0.5 : 1,
                    }}
                >
                    {refreshing ? '…' : '↺ Refresh'}
                </button>
                <button
                    onClick={() => setCollapsed(p => !p)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 12, padding: '2px 4px' }}
                >
                    {collapsed ? '▼' : '▲'}
                </button>
            </div>

            {!collapsed && (
                <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {/* Priority fix banner */}
                    {data.priority_fix && (
                        <div style={{
                            backgroundColor: 'var(--sev-critical-bg)', border: '1px solid var(--sev-critical-border)',
                            borderRadius: 'var(--radius-sm)', padding: '8px 14px',
                            display: 'flex', alignItems: 'flex-start', gap: 8,
                        }}>
                            <span style={{ fontSize: 13, flexShrink: 0 }}>⚡</span>
                            <div>
                                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--sev-critical-text)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2, fontFamily: 'var(--font-sans)' }}>Priority action</div>
                                <p style={{ fontSize: 12, color: 'var(--text-primary)', margin: 0, lineHeight: 1.5, fontFamily: 'var(--font-sans)' }}>{data.priority_fix}</p>
                            </div>
                        </div>
                    )}

                    {/* Systemic issues list */}
                    {issues.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-sans)' }}>
                                Systemic issues
                            </div>
                            {issues.map((issue, i) => <IssueRow key={issue.title} issue={issue} index={i} />)}
                        </div>
                    )}

                    {/* Root cause + positive note */}
                    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                        {data.root_cause && (
                            <div style={{ flex: 1, minWidth: 200 }}>
                                <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4, fontFamily: 'var(--font-sans)' }}>Root cause</div>
                                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5, fontFamily: 'var(--font-sans)' }}>{data.root_cause}</p>
                            </div>
                        )}
                        {data.positive_note && (
                            <div style={{ flex: 1, minWidth: 200, backgroundColor: 'var(--status-success-bg)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 'var(--radius-sm)', padding: '8px 12px' }}>
                                <div style={{ fontSize: 10, color: 'var(--status-success)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4, fontFamily: 'var(--font-sans)' }}>What&apos;s working</div>
                                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5, fontFamily: 'var(--font-sans)' }}>{data.positive_note}</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
