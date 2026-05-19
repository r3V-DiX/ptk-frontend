'use client';

import { useEffect, useState } from 'react';
import type { ComplianceSummary } from '@/lib/types/index';
import { getComplianceSummary } from '../services/scans.service';

const FW_ORDER: (keyof Pick<ComplianceSummary, 'pci' | 'iso' | 'soc2'>)[] = ['pci', 'iso', 'soc2'];

const BULLET_ICONS = ['⚠️', '🔧', '📋'];

interface Props {
    scanId: string;
}

export function ScanComplianceCard({ scanId }: Props) {
    const [data,    setData]    = useState<ComplianceSummary | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getComplianceSummary(scanId)
            .then(setData)
            .catch(() => setData(null))
            .finally(() => setLoading(false));
    }, [scanId]);

    if (loading) return (
        <div style={{ padding: '20px 24px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
            Checking compliance…
        </div>
    );

    if (!data) return null;

    const hasViolations = FW_ORDER.some(fw => data[fw].unique_findings > 0);
    if (!hasViolations) return null;

    const affected  = data.total_affected_findings;
    const total     = data.total_findings;
    const pct       = Math.round((affected / total) * 100);
    const insight   = data.ai_insight;
    const bullets   = insight?.bullets ?? [];
    const fixFirst  = insight?.fix_first ?? '';

    return (
        <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden', fontFamily: 'var(--font-sans)' }}>

            {/* ── Header ── */}
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>
                        🛡️
                    </div>
                    <div>
                        <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Compliance Risk Summary</p>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0' }}>PCI-DSS · ISO 27001 · SOC 2</p>
                    </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                    <p style={{ fontSize: 22, fontWeight: 800, color: pct >= 50 ? 'var(--sev-high-text)' : 'var(--accent-primary)', margin: 0, lineHeight: 1 }}>{pct}%</p>
                    <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '3px 0 0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>of findings at risk</p>
                </div>
            </div>

            {/* ── AI Insight bullets ── */}
            {bullets.length === 3 && (
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                    <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 12px' }}>
                        ✦ What this means for your business
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {bullets.map((b, i) => (
                            <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                                <span style={{ fontSize: 14, lineHeight: 1, marginTop: 1, flexShrink: 0 }}>{BULLET_ICONS[i]}</span>
                                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.65 }}>{b}</p>
                            </div>
                        ))}
                    </div>

                    {/* Fix first callout */}
                    {fixFirst && (
                        <div style={{ marginTop: 14, padding: '10px 14px', borderRadius: 8, backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', display: 'flex', gap: 10, alignItems: 'center' }}>
                            <span style={{ fontSize: 14, flexShrink: 0 }}>🎯</span>
                            <div>
                                <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--sev-high-text)', margin: '0 0 2px', opacity: 0.7 }}>Fix First</p>
                                <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--sev-high-text)', margin: 0 }}>{fixFirst}</p>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ── Framework columns ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
                {FW_ORDER.map((fw, i) => {
                    const f = data[fw];
                    if (f.unique_findings === 0) return null;
                    const isLast = i === FW_ORDER.length - 1;
                    return (
                        <div
                            key={fw}
                            style={{
                                padding:     '16px 20px',
                                borderTop:   '1px solid var(--border-subtle)',
                                borderRight: !isLast ? '1px solid var(--border-subtle)' : 'none',
                            }}
                        >
                            {/* Framework header */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                                    <span style={{
                                        padding:         '2px 7px',
                                        borderRadius:    4,
                                        fontSize:        10,
                                        fontWeight:      800,
                                        letterSpacing:   '0.04em',
                                        color:           f.color,
                                        backgroundColor: `${f.color}15`,
                                        border:          `1px solid ${f.color}35`,
                                    }}>
                                        {f.short}
                                    </span>
                                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{f.name}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
                                    <span style={{ fontSize: 18, fontWeight: 800, color: f.color, lineHeight: 1 }}>{f.unique_findings}</span>
                                    <span style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>issues</span>
                                </div>
                            </div>

                            {/* Requirements bar chart */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                {(() => {
                                    const maxCount = Math.max(...f.requirements.map(r => r.finding_count), 1);
                                    return f.requirements.map((r) => {
                                        const barPct = Math.round((r.finding_count / maxCount) * 100);
                                        return (
                                            <div key={r.req}>
                                                {/* Label row */}
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                                                    <span style={{
                                                        flexShrink:      0,
                                                        fontSize:        9,
                                                        fontWeight:      800,
                                                        letterSpacing:   '0.03em',
                                                        color:           f.color,
                                                        backgroundColor: `${f.color}15`,
                                                        border:          `1px solid ${f.color}35`,
                                                        borderRadius:    3,
                                                        padding:         '1px 5px',
                                                        whiteSpace:      'nowrap',
                                                    }}>
                                                        {r.req}
                                                    </span>
                                                    <span style={{
                                                        fontSize:   11,
                                                        color:      'var(--text-secondary)',
                                                        flex:       1,
                                                        overflow:   'hidden',
                                                        textOverflow: 'ellipsis',
                                                        whiteSpace: 'nowrap',
                                                    }} title={r.title}>
                                                        {r.title}
                                                    </span>
                                                    <span style={{ fontSize: 11, fontWeight: 700, color: f.color, flexShrink: 0 }}>
                                                        {r.finding_count}
                                                    </span>
                                                </div>
                                                {/* Bar track */}
                                                <div style={{ height: 6, borderRadius: 3, backgroundColor: `${f.color}18`, overflow: 'hidden' }}>
                                                    <div style={{
                                                        height:          '100%',
                                                        width:           `${barPct}%`,
                                                        backgroundColor: f.color,
                                                        opacity:         0.75,
                                                        borderRadius:    3,
                                                        transition:      'width 0.4s ease',
                                                    }} />
                                                </div>
                                            </div>
                                        );
                                    });
                                })()}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* ── Footer ── */}
            <div style={{ padding: '10px 20px', borderTop: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                    Compliance gaps are derived from scan findings mapped to industry standards. Fixing high-severity issues first reduces risk across all frameworks simultaneously.
                </p>
            </div>
        </div>
    );
}