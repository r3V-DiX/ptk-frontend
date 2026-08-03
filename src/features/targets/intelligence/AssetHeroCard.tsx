'use client';
// AssetHeroCard.tsx — Phase 1+2: Asset Overview Header + Risk Metric Cards
// Premium analyst-style profile card: identity, health, exposure, and fast-metrics row.
// Reuses ScoreArc, TagPill, TypeBadge, StatusBadge.

import React from 'react';
import { Globe, Wifi, Layers, ShieldAlert, ShieldCheck, ShieldOff, Activity } from 'lucide-react';
import TagPill   from '@/components/ui/TagPill';
import ScoreArc  from '@/components/ui/ScoreArc';
import TypeBadge from '@/components/targets/TypeBadge';
import { timeAgo } from '@/lib/utils/time';
import type { AssetIntelligenceProfile } from './types';

// ── Design tokens ─────────────────────────────────────────────────────────────

const SEV_HEX: Record<string, string> = {
    critical: '#DC2626', high: '#EA580C', medium: '#F59E0B', low: '#3B82F6', info: '#6B7280',
};

function scoreToGrade(score: number): { grade: string; color: string; bg: string } {
    if (score >= 85) return { grade: 'A', color: '#22C55E', bg: 'rgba(34,197,94,0.10)' };
    if (score >= 65) return { grade: 'B', color: '#3B82F6', bg: 'rgba(59,130,246,0.10)' };
    if (score >= 45) return { grade: 'C', color: '#F59E0B', bg: 'rgba(245,158,11,0.10)' };
    if (score >= 20) return { grade: 'D', color: '#EA580C', bg: 'rgba(234,88,12,0.10)' };
    return { grade: 'F', color: '#DC2626', bg: 'rgba(220,38,38,0.10)' };
}

function scoreLabel(score: number): string {
    if (score >= 85) return 'Secure';
    if (score >= 65) return 'Moderate Risk';
    if (score >= 45) return 'High Risk';
    if (score >= 20) return 'Critical Risk';
    return 'Severe';
}

// ── Loading skeleton ───────────────────────────────────────────────────────────

export function AssetHeroCardSkeleton() {
    return (
        <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                    <div className="ptk-skeleton" style={{ width: 64, height: 64, borderRadius: 'var(--radius-sm)', flexShrink: 0 }} />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div className="ptk-skeleton" style={{ height: 20, width: '60%', borderRadius: 4 }} />
                        <div className="ptk-skeleton" style={{ height: 14, width: '40%', borderRadius: 4 }} />
                        <div className="ptk-skeleton" style={{ height: 12, width: '30%', borderRadius: 4 }} />
                    </div>
                </div>
            </div>
            <div style={{ borderTop: '1px solid var(--border-subtle)', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)' }}>
                {[0,1,2,3].map(i => (
                    <div key={i} style={{ padding: '14px 20px', borderRight: i < 3 ? '1px solid var(--border-subtle)' : 'none' }}>
                        <div className="ptk-skeleton" style={{ height: 10, width: '50%', borderRadius: 3, marginBottom: 6 }} />
                        <div className="ptk-skeleton" style={{ height: 24, width: '40%', borderRadius: 3 }} />
                    </div>
                ))}
            </div>
        </div>
    );
}

// ── Health status badge ───────────────────────────────────────────────────────

function HealthBadge({ score, isActive }: { score: number | null; isActive: boolean }) {
    if (!isActive) return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 'var(--radius-pill)', fontSize: 10, fontWeight: 600, backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>
            <ShieldOff size={9} /> Inactive
        </span>
    );
    if (score === null) return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 'var(--radius-pill)', fontSize: 10, fontWeight: 600, backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>
            <ShieldOff size={9} /> Unassessed
        </span>
    );
    if (score >= 65) return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 'var(--radius-pill)', fontSize: 10, fontWeight: 600, backgroundColor: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.25)', color: '#22C55E' }}>
            <ShieldCheck size={9} /> Healthy
        </span>
    );
    if (score >= 40) return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 'var(--radius-pill)', fontSize: 10, fontWeight: 600, backgroundColor: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', color: '#F59E0B' }}>
            <ShieldAlert size={9} /> At Risk
        </span>
    );
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 'var(--radius-pill)', fontSize: 10, fontWeight: 600, backgroundColor: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.25)', color: '#DC2626' }}>
            <ShieldAlert size={9} /> Critical
        </span>
    );
}

// ── Internet exposure badge ───────────────────────────────────────────────────

function ExposureBadge({ internet_exposed, has_web }: { internet_exposed: boolean; has_web: boolean }) {
    if (internet_exposed || has_web) return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 'var(--radius-pill)', fontSize: 10, fontWeight: 600, backgroundColor: 'rgba(234,88,12,0.08)', border: '1px solid rgba(234,88,12,0.25)', color: '#EA580C' }}>
            <Globe size={9} /> Internet-Exposed
        </span>
    );
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 'var(--radius-pill)', fontSize: 10, fontWeight: 600, backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>
            <Globe size={9} /> Internal
        </span>
    );
}

// ── Metric card ───────────────────────────────────────────────────────────────

function MetricBox({
    label, value, sub, color = 'var(--text-primary)', icon, last = false,
}: {
    label: string; value: string | number; sub?: string;
    color?: string; icon?: React.ReactNode; last?: boolean;
}) {
    return (
        <div style={{ padding: '14px 18px', borderRight: last ? 'none' : '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                {icon && <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>{icon}</span>}
                <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>{label}</span>
            </div>
            <span style={{ fontSize: 20, fontWeight: 800, color, lineHeight: 1.1, fontFamily: 'var(--font-mono)' }}>{value}</span>
            {sub && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{sub}</span>}
        </div>
    );
}

// ── Severity pill strip ───────────────────────────────────────────────────────

function SevStrip({ openBySev }: { openBySev: Record<string, number> }) {
    const order = ['critical', 'high', 'medium', 'low'] as const;
    const anyOpen = order.some(s => (openBySev[s] ?? 0) > 0);
    if (!anyOpen) return null;
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
            {order.map(sev => {
                const count = openBySev[sev] ?? 0;
                if (!count) return null;
                const color = SEV_HEX[sev];
                return (
                    <span key={sev} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, padding: '2px 7px', borderRadius: 'var(--radius-sm)', fontSize: 10, fontWeight: 700, backgroundColor: `${color}12`, border: `1px solid ${color}40`, color }}>
                        {count} {sev}
                    </span>
                );
            })}
        </div>
    );
}

// ── Main export ───────────────────────────────────────────────────────────────

interface Props {
    intel: AssetIntelligenceProfile;
}

export function AssetHeroCard({ intel }: Props) {
    const { target, risk, intelligence, total_scans } = intel;
    const score = risk.current_score !== null ? Math.round(risk.current_score) : null;
    const { grade, color: gradeColor, bg: gradeBg } = score !== null
        ? scoreToGrade(score)
        : { grade: '—', color: 'var(--text-muted)', bg: 'var(--bg-elevated)' };

    const highRiskPortCount = intelligence.high_risk_ports.length;
    const techCount         = intelligence.tech_stack.length;
    const subdomainCount    = intelligence.subdomains.length;

    return (
        <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>

            {/* ── Identity strip ── */}
            <div style={{ padding: '18px 20px', display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>

                {/* Grade badge + score arc */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    <div style={{ width: 64, height: 64, borderRadius: 'var(--radius-sm)', backgroundColor: gradeBg, border: `2px solid ${gradeColor}50`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                        <ScoreArc score={score ?? 0} radius={28} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                        <span style={{ fontSize: 18, fontWeight: 800, color: gradeColor, lineHeight: 1 }}>{grade}</span>
                        <span style={{ fontSize: 9, color: gradeColor, opacity: 0.8 }}>{score !== null ? `${score}/100` : '—'}</span>
                        <span style={{ fontSize: 9, color: 'var(--text-muted)', textAlign: 'center', marginTop: 2 }}>{score !== null ? scoreLabel(score) : 'Not assessed'}</span>
                    </div>
                </div>

                {/* Main identity info */}
                <div style={{ flex: 1, minWidth: 200, display: 'flex', flexDirection: 'column', gap: 7 }}>

                    {/* Host + type */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>
                        {target.is_group && <span style={{ fontSize: 11, color: 'var(--accent-primary)', flexShrink: 0 }}>⊕</span>}
                        <h2 style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-mono)', letterSpacing: '-0.02em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {target.host}
                        </h2>
                        {target.type && <TypeBadge type={target.type} size="sm" />}
                        {target.is_group && (
                            <span style={{ fontSize: 9, fontWeight: 600, padding: '2px 6px', borderRadius: 'var(--radius-sm)', color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)', border: '1px solid var(--accent-primary)', flexShrink: 0 }}>
                                GROUP
                            </span>
                        )}
                    </div>

                    {/* Display name */}
                    {target.name && (
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>{target.name}</p>
                    )}

                    {/* Status badges row */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <HealthBadge score={score} isActive={target.is_active} />
                        <ExposureBadge internet_exposed={intelligence.internet_exposed} has_web={intelligence.has_web} />
                        {highRiskPortCount > 0 && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 'var(--radius-pill)', fontSize: 10, fontWeight: 600, backgroundColor: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.25)', color: '#DC2626' }}>
                                <Wifi size={9} /> {highRiskPortCount} High-Risk Port{highRiskPortCount !== 1 ? 's' : ''}
                            </span>
                        )}
                    </div>

                    {/* Open findings by severity */}
                    <SevStrip openBySev={risk.open_by_severity} />

                    {/* Tags */}
                    {target.tags.length > 0 && (
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {target.tags.map(t => <TagPill key={t} tag={t} />)}
                        </div>
                    )}

                    {/* Notes */}
                    {target.notes && (
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, fontStyle: 'italic', lineHeight: 1.5, maxWidth: 480 }}>{target.notes}</p>
                    )}
                </div>

                {/* Timestamps column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0, alignSelf: 'flex-start', textAlign: 'right', minWidth: 130 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>Last Scan</span>
                        <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>
                            {target.last_scanned_at ? timeAgo(target.last_scanned_at) : 'Never'}
                        </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>Added</span>
                        <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>
                            {target.created_at ? timeAgo(target.created_at) : '—'}
                        </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>Total Scans</span>
                        <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{total_scans}</span>
                    </div>
                </div>
            </div>

            {/* ── Metric cards row ── */}
            <div style={{ borderTop: '1px solid var(--border-subtle)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))' }}>
                <MetricBox
                    label="Open Findings"
                    value={risk.open_findings}
                    sub={`${risk.total_findings} total`}
                    color={risk.open_findings > 0 ? 'var(--sev-high-text)' : 'var(--status-success)'}
                    icon={<ShieldAlert size={10} />}
                />
                <MetricBox
                    label="Open Ports"
                    value={intelligence.open_ports.length}
                    sub={highRiskPortCount > 0 ? `${highRiskPortCount} high-risk` : 'no high-risk'}
                    color={highRiskPortCount > 0 ? 'var(--sev-high-text)' : 'var(--text-primary)'}
                    icon={<Wifi size={10} />}
                />
                <MetricBox
                    label="Technologies"
                    value={techCount}
                    sub="detected"
                    icon={<Layers size={10} />}
                />
                <MetricBox
                    label="Subdomains"
                    value={subdomainCount}
                    sub="discovered"
                    icon={<Globe size={10} />}
                />
                <MetricBox
                    label="Fix Rate"
                    value={risk.total_findings > 0 ? `${Math.round((risk.fixed_findings / risk.total_findings) * 100)}%` : '—'}
                    sub={`${risk.fixed_findings} fixed`}
                    color={risk.total_findings > 0 && (risk.fixed_findings / risk.total_findings) >= 0.5 ? 'var(--status-success)' : 'var(--sev-medium-text)'}
                    icon={<Activity size={10} />}
                    last
                />
            </div>
        </div>
    );
}
