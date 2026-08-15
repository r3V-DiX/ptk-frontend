'use client';
// src/components/findings/FindingsStatsBar.tsx
// Enterprise header: risk score · severity breakdown · status counts · search · actions

import React from 'react';
import { MagnifyingGlass as Search, X, SlidersHorizontal, DownloadSimple as Download } from '@phosphor-icons/react';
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

    const bySev: Record<string, number> = {};
    const byStat: Record<string, number> = { open: 0, fixed: 0, accepted_risk: 0, false_positive: 0 };
    for (const f of findings) {
        const s = (f.severity ?? 'info').toLowerCase();
        bySev[s] = (bySev[s] ?? 0) + 1;
        const st = f.status ?? 'open';
        if (st in byStat) byStat[st]++;
    }

    const hasSev  = SEV_ORDER.some(s => (bySev[s] ?? 0) > 0);

    return (
        <>
        <style>{`
            .fsbar-root      { flex-shrink: 0; }
            .fsbar-stat-card { transition: background 0.12s; }
            .fsbar-stat-card:hover { background: var(--bg-hover) !important; }
            @media (max-width: 767px) {
                .fsbar-root      { height: auto !important; flex-wrap: wrap !important; padding: 10px 14px !important; gap: 10px !important; row-gap: 8px !important; }
                .fsbar-divider   { display: none !important; }
                .fsbar-sev       { order: 2; }
                .fsbar-status    { display: none !important; }
                .fsbar-search    { order: 3; flex: 1 1 100% !important; max-width: 100% !important; }
                .fsbar-actions   { order: 4; margin-left: 0 !important; }
                .fsbar-btn-label { display: none; }
            }
            @media (max-width: 479px) {
                .fsbar-sev span { font-size: 10px !important; padding: 2px 6px !important; }
            }
        `}</style>
        <div className="fsbar-root" style={{
            padding:      '0 24px',
            height:       72,
            display:      'flex',
            alignItems:   'center',
            gap:          16,
            borderBottom: '1px solid var(--border-default)',
            background:   'var(--bg-card)',
        }}>

            {/* ── Risk score ring ── */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                <div style={{
                    width:          46,
                    height:         46,
                    borderRadius:   '50%',
                    border:         `2.5px solid ${color}`,
                    background:     'var(--bg-elevated)',
                    display:        'flex',
                    alignItems:     'center',
                    justifyContent: 'center',
                    flexShrink:     0,
                    boxShadow:      `0 0 0 4px ${color}18`,
                    position:       'relative',
                }}>
                    <span style={{ fontSize: 14, fontWeight: 800, color, fontFamily: 'var(--font-mono)', lineHeight: 1 }}>
                        {score.toFixed(1)}
                    </span>
                </div>
                <div>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color, lineHeight: 1.2 }}>{label}</p>
                    <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.3, marginTop: 1 }}>
                        {total.toLocaleString()} total
                    </p>
                </div>
            </div>

            <div className="fsbar-divider" style={{ width: 1, height: 36, background: 'var(--border-default)', flexShrink: 0 }} />

            {/* ── Severity breakdown ── */}
            <div className="fsbar-sev" style={{ display: 'flex', flexDirection: 'column', gap: 5, flexShrink: 0 }}>
                {hasSev && (
                    <div style={{ display: 'flex', height: 3, borderRadius: 2, overflow: 'hidden', minWidth: 100 }}>
                        {SEV_ORDER.filter(s => (bySev[s] ?? 0) > 0).map((s, i) => (
                            <div key={s} style={{ flex: bySev[s], background: SEV_CFG[s].dot, marginLeft: i > 0 ? 1 : 0 }} />
                        ))}
                    </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    {SEV_ORDER.filter(s => (bySev[s] ?? 0) > 0).map(s => {
                        const cfg = SEV_CFG[s];
                        return (
                            <span key={s} style={{
                                display:      'inline-flex',
                                alignItems:   'center',
                                gap:          4,
                                fontSize:     11,
                                fontWeight:   600,
                                padding:      '2px 8px',
                                borderRadius: 'var(--radius-sm)',
                                background:   cfg.bg,
                                color:        cfg.color,
                                border:       `1px solid ${cfg.border}`,
                                whiteSpace:   'nowrap',
                            }}>
                                <span style={{ width: 5, height: 5, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
                                {cfg.label} {bySev[s]}
                            </span>
                        );
                    })}
                </div>
            </div>

            <div className="fsbar-divider" style={{ width: 1, height: 36, background: 'var(--border-default)', flexShrink: 0 }} />

            {/* ── Status mini-cards ── */}
            <div className="fsbar-status" style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                {[
                    { key: 'open',           label: 'Open',     color: 'var(--warn)',                bg: 'var(--warn-dim)'           },
                    { key: 'fixed',          label: 'Fixed',    color: 'var(--status-success)',      bg: 'var(--status-success-bg)'  },
                    { key: 'accepted_risk',  label: 'Accepted', color: 'var(--sev-low-text)',        bg: 'var(--sev-low-bg)'         },
                    { key: 'false_positive', label: 'FP',       color: 'var(--text-muted)',          bg: 'var(--bg-elevated)'        },
                ].map(s => (
                    <div key={s.key} className="fsbar-stat-card" style={{
                        display:        'flex',
                        flexDirection:  'column',
                        alignItems:     'center',
                        padding:        '4px 10px',
                        borderRadius:   'var(--radius-sm)',
                        border:         '1px solid var(--border-subtle)',
                        background:     s.bg,
                        cursor:         'default',
                        minWidth:       46,
                    }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: s.color, fontFamily: 'var(--font-mono)', lineHeight: 1 }}>
                            {byStat[s.key]}
                        </span>
                        <span style={{ fontSize: 9, fontWeight: 600, color: s.color, letterSpacing: '0.04em', textTransform: 'uppercase', marginTop: 2, opacity: 0.8 }}>
                            {s.label}
                        </span>
                    </div>
                ))}
            </div>

            {/* ── Search ── */}
            <div className="fsbar-search" style={{ position: 'relative', flex: 1, minWidth: 0, maxWidth: 380 }}>
                <Search size={12} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-muted)' }} />
                <input
                    id="findings-search-input"
                    name="findingsSearch"
                    type="text"
                    placeholder="Search by title, CVE, CWE, OWASP, target…"
                    aria-label="Search findings by title, CVE, CWE, OWASP, target"
                    value={search}
                    onChange={e => onSearchChange(e.target.value)}
                    className="findings-search-input"
                    style={{
                        width:        '100%',
                        height:       32,
                        paddingLeft:  30,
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
                    <button onClick={() => onSearchChange('')} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', padding: 0 }}>
                        <X size={12} />
                    </button>
                )}
            </div>

            {/* ── Actions ── */}
            <div className="fsbar-actions" style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, marginLeft: 'auto' }}>
                <button onClick={onToggleFilters} className="findings-ghost-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 32, padding: '0 12px', borderRadius: 'var(--radius-sm)', border: filtersOpen ? '1px solid var(--accent-primary)' : '1px solid var(--border-default)', background: filtersOpen ? 'var(--accent-subtle)' : 'transparent', color: filtersOpen ? 'var(--accent-primary)' : 'var(--text-secondary)', fontSize: 12, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                    <SlidersHorizontal size={12} />
                    <span className="fsbar-btn-label">Filters</span>
                </button>
                <button onClick={onExport} className="findings-ghost-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 32, padding: '0 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--text-secondary)', fontSize: 12, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                    <Download size={12} />
                    <span className="fsbar-btn-label">Export</span>
                </button>
            </div>
        </div>
        </>
    );
}
