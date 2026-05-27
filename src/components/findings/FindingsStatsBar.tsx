'use client';
// src/components/findings/FindingsStatsBar.tsx
// Compact header: risk score + sev counts + search + filter/export buttons.

import React from 'react';
import { Search, X, SlidersHorizontal, Download } from 'lucide-react';
import type { Finding } from '@/lib/types/index';
import { SEV_ORDER, SEV_CFG, riskScore, riskLabel } from './findings-shared';

interface Props {
    findings:        Finding[];
    total:           number;
    search:          string;
    filtersOpen:     boolean;
    onSearchChange:  (v: string) => void;
    onToggleFilters: () => void;
    onExport:        () => void;
}

export default function FindingsStatsBar({
    findings, total, search, filtersOpen, onSearchChange, onToggleFilters, onExport,
}: Props) {
    const score            = riskScore(findings);
    const { label, color } = riskLabel(score);

    const counts = SEV_ORDER.reduce<Record<string, number>>((acc, s) => {
        acc[s] = findings.filter(f => (f.severity ?? 'info').toLowerCase() === s).length;
        return acc;
    }, {});

    return (
        <>
        <style>{`
            @media (max-width: 639px) {
                .fsbar-root      { height: auto !important; flex-wrap: wrap !important; padding: 8px 12px !important; gap: 8px !important; row-gap: 6px !important; }
                .fsbar-divider   { display: none !important; }
                .fsbar-chips     { order: 2; }
                .fsbar-search    { order: 3; flex: 1 1 100% !important; max-width: 100% !important; }
                .fsbar-actions   { order: 4; margin-left: 0 !important; }
                .fsbar-btn-label { display: none; }
            }
            @media (max-width: 479px) {
                .fsbar-chips span { font-size: 10px !important; padding: 2px 5px !important; }
            }
        `}</style>
        <div className="fsbar-root" style={{
            padding:      '0 24px',
            height:       52,
            display:      'flex',
            alignItems:   'center',
            gap:          16,
            borderBottom: '1px solid var(--border-default)',
            background:   'var(--bg-card)',
            flexShrink:   0,
        }}>
            {/* Risk score */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <div style={{
                    width:          36,
                    height:         36,
                    borderRadius:   '50%',
                    border:         `2px solid ${color}`,
                    background:     'var(--bg-elevated)',
                    display:        'flex',
                    alignItems:     'center',
                    justifyContent: 'center',
                    flexShrink:     0,
                }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color, lineHeight: 1 }}>
                        {score.toFixed(1)}
                    </span>
                </div>
                <div>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color, lineHeight: 1.2 }}>{label}</p>
                    <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.2 }}>{total} findings</p>
                </div>
            </div>

            {/* Divider */}
            <div className="fsbar-divider" style={{ width: 1, height: 28, background: 'var(--border-default)', flexShrink: 0 }} />

            {/* Severity chips */}
            <div className="fsbar-chips" style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                {SEV_ORDER.filter(s => counts[s] > 0).map(s => {
                    const cfg = SEV_CFG[s];
                    return (
                        <span key={s} style={{
                            display:      'inline-flex',
                            alignItems:   'center',
                            gap:          4,
                            fontSize:     11,
                            fontWeight:   600,
                            padding:      '3px 8px',
                            borderRadius: 'var(--radius-sm)',
                            background:   cfg.bg,
                            color:        cfg.color,
                            border:       `1px solid ${cfg.border}`,
                            whiteSpace:   'nowrap',
                        }}>
                            <span style={{ width: 5, height: 5, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
                            {counts[s]}
                        </span>
                    );
                })}
            </div>

            {/* Search — flex grows to fill remaining space */}
            <div className="fsbar-search" style={{ position: 'relative', flex: 1, minWidth: 0, maxWidth: 320 }}>
                <Search size={12} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-muted)' }} />
                <input
                    type="text"
                    placeholder="Search findings…"
                    value={search}
                    onChange={e => onSearchChange(e.target.value)}
                    className="findings-search-input"
                    style={{
                        width:        '100%',
                        height:       30,
                        paddingLeft:  28,
                        paddingRight: search ? 28 : 10,
                        borderRadius: 'var(--radius-sm)',
                        border:       '1px solid var(--border-default)',
                        background:   'var(--bg-elevated)',
                        color:        'var(--text-primary)',
                        fontSize:     12,
                        fontFamily:   'var(--font-sans)',
                        outline:      'none',
                        boxSizing:    'border-box',
                    }}
                />
                {search && (
                    <button
                        onClick={() => onSearchChange('')}
                        style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', padding: 0 }}
                    >
                        <X size={12} />
                    </button>
                )}
            </div>

            {/* Actions */}
            <div className="fsbar-actions" style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, marginLeft: 'auto' }}>
                <button
                    onClick={onToggleFilters}
                    className="findings-ghost-btn"
                    style={{
                        display:    'inline-flex',
                        alignItems: 'center',
                        gap:        5,
                        height:     30,
                        padding:    '0 12px',
                        borderRadius: 'var(--radius-sm)',
                        border:     filtersOpen ? '1px solid var(--accent-primary)' : '1px solid var(--border-default)',
                        background: filtersOpen ? 'var(--accent-subtle)' : 'transparent',
                        color:      filtersOpen ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        fontSize:   12,
                        fontWeight: 500,
                        cursor:     'pointer',
                        fontFamily: 'var(--font-sans)',
                    }}
                >
                    <SlidersHorizontal size={12} />
                    <span className="fsbar-btn-label">Filters</span>
                </button>
                <button
                    onClick={onExport}
                    className="findings-ghost-btn"
                    style={{
                        display:    'inline-flex',
                        alignItems: 'center',
                        gap:        5,
                        height:     30,
                        padding:    '0 12px',
                        borderRadius: 'var(--radius-sm)',
                        border:     '1px solid var(--border-default)',
                        background: 'transparent',
                        color:      'var(--text-secondary)',
                        fontSize:   12,
                        fontWeight: 500,
                        cursor:     'pointer',
                        fontFamily: 'var(--font-sans)',
                    }}
                >
                    <Download size={12} />
                    <span className="fsbar-btn-label">Export</span>
                </button>
            </div>
        </div>
        </>
    );
}
