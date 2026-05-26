'use client';
// src/components/findings/FindingsAttackHeader.tsx
// Attack surface header: risk score, insight sentence, Export + Filters toggle.

import React from 'react';
import { Download, SlidersHorizontal } from 'lucide-react';
import type { Finding } from '@/lib/types/index';
import { riskScore, riskLabel, SEV_ORDER, SEV_CFG } from './findings-shared';

interface Props {
    findings:        Finding[];
    total:           number;
    filtersOpen:     boolean;
    onToggleFilters: () => void;
    onExport:        () => void;
}

export default function FindingsAttackHeader({ findings, total, filtersOpen, onToggleFilters, onExport }: Props) {
    const score = riskScore(findings);
    const { label, color } = riskLabel(score);

    const counts = SEV_ORDER.reduce<Record<string, number>>((acc, s) => {
        acc[s] = findings.filter(f => (f.severity ?? 'info').toLowerCase() === s).length;
        return acc;
    }, {});

    const critCount = counts.critical ?? 0;
    const highCount = counts.high ?? 0;
    const medCount  = counts.medium ?? 0;

    const insightParts: string[] = [];
    if (critCount > 0) insightParts.push(`${critCount} critical${critCount === 1 ? '' : ''} finding${critCount > 1 ? 's' : ''} demand immediate action`);
    if (highCount > 0) insightParts.push(`${highCount} high-severity issue${highCount > 1 ? 's' : ''} need remediation`);
    if (medCount  > 0 && critCount === 0 && highCount === 0) insightParts.push(`${medCount} medium finding${medCount > 1 ? 's' : ''} worth reviewing`);
    const insight = insightParts.length
        ? insightParts.join(' · ')
        : total > 0
            ? `${total} finding${total > 1 ? 's' : ''} across your attack surface`
            : 'No active findings — your attack surface looks clean';

    // Risk bar width as 0–100%
    const barPct = Math.round((score / 10) * 100);

    // Per-severity proportional segments for the bar
    const sevWeights: Record<string, number> = { critical: 10, high: 7, medium: 4, low: 1, info: 0 };
    const totalWeight = findings.reduce((acc, f) => acc + (sevWeights[(f.severity ?? 'info').toLowerCase()] ?? 0), 0);

    return (
        <div style={{
            padding:      '14px 24px',
            borderBottom: '1px solid var(--border-default)',
            background:   'var(--bg-card)',
            flexShrink:   0,
        }}>
            {/* Row 1: score + label + insight + actions */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 10 }}>

                {/* Score orb */}
                <div style={{
                    width:          44,
                    height:         44,
                    borderRadius:   '50%',
                    border:         `2px solid ${color}`,
                    display:        'flex',
                    alignItems:     'center',
                    justifyContent: 'center',
                    flexShrink:     0,
                    background:     'var(--bg-elevated)',
                }}>
                    <span style={{ fontSize: 15, fontWeight: 700, color, fontFamily: 'var(--font-sans)', lineHeight: 1 }}>
                        {score.toFixed(1)}
                    </span>
                </div>

                {/* Label + insight */}
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color }}>{label}</span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>·</span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{total} total findings</span>
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {insight}
                    </p>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    <button
                        onClick={onToggleFilters}
                        className="findings-ghost-btn"
                        style={{
                            display:      'inline-flex',
                            alignItems:   'center',
                            gap:          5,
                            height:       30,
                            padding:      '0 12px',
                            borderRadius: 'var(--radius-sm)',
                            border:       filtersOpen ? '1px solid var(--accent-primary)' : '1px solid var(--border-default)',
                            background:   filtersOpen ? 'var(--accent-subtle)' : 'transparent',
                            color:        filtersOpen ? 'var(--accent-primary)' : 'var(--text-secondary)',
                            fontSize:     12,
                            fontWeight:   500,
                            cursor:       'pointer',
                            fontFamily:   'var(--font-sans)',
                        }}
                    >
                        <SlidersHorizontal size={12} />
                        Filters
                    </button>
                    <button
                        onClick={onExport}
                        className="findings-ghost-btn"
                        style={{
                            display:      'inline-flex',
                            alignItems:   'center',
                            gap:          5,
                            height:       30,
                            padding:      '0 12px',
                            borderRadius: 'var(--radius-sm)',
                            border:       '1px solid var(--border-default)',
                            background:   'transparent',
                            color:        'var(--text-secondary)',
                            fontSize:     12,
                            fontWeight:   500,
                            cursor:       'pointer',
                            fontFamily:   'var(--font-sans)',
                        }}
                    >
                        <Download size={12} />
                        Export
                    </button>
                </div>
            </div>

            {/* Risk bar */}
            <div style={{ marginBottom: 8 }}>
                <div style={{
                    width:        '100%',
                    height:       5,
                    borderRadius: 'var(--radius-pill)',
                    background:   'var(--bg-elevated)',
                    overflow:     'hidden',
                }}>
                    {totalWeight > 0 ? (
                        <div style={{ display: 'flex', height: '100%', width: `${barPct}%`, transition: 'width 0.4s ease' }}>
                            {SEV_ORDER.map(s => {
                                if (!counts[s]) return null;
                                const segW = Math.round(((counts[s] * sevWeights[s]) / totalWeight) * 100);
                                return (
                                    <div key={s} style={{ flex: segW, background: SEV_CFG[s].dot, height: '100%' }} />
                                );
                            })}
                        </div>
                    ) : (
                        <div style={{ height: '100%', width: '0%', background: 'var(--status-success)' }} />
                    )}
                </div>
            </div>

            {/* FIX 7: Clean count summary line below the bar */}
            {SEV_ORDER.some(s => counts[s] > 0) && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    {SEV_ORDER.filter(s => counts[s] > 0).map(s => (
                        <span key={s} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--text-muted)' }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: SEV_CFG[s].dot, display: 'inline-block', flexShrink: 0 }} />
                            {SEV_CFG[s].label}:{' '}
                            <span style={{ fontWeight: 600, color: SEV_CFG[s].color }}>{counts[s]}</span>
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}
