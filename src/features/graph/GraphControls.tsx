'use client';
// GraphControls.tsx — Toolbar: zoom, fit, search, filter pills, target selector

import React from 'react';
import {
    ZoomIn, ZoomOut, Maximize2, Search, X, SlidersHorizontal, Download,
} from 'lucide-react';
import type { Viewport, GraphFilter, NodeType, RiskLevel } from './types';
import { NODE_CONFIG, RISK_COLORS } from './types';

interface Props {
    viewport:     Viewport;
    onViewport:   (vp: Viewport) => void;
    filter:       GraphFilter;
    onFilter:     (f: GraphFilter) => void;
    nodeCount:    number;
    edgeCount:    number;
    onFit:        () => void;
    onExport:     () => void;
    // Target selector
    targets:      { id: string; host: string }[];
    selectedTarget: string;
    onTargetChange: (id: string) => void;
}

const NODE_TYPES: NodeType[] = ['asset', 'subdomain', 'ip', 'port', 'technology', 'finding', 'cve', 'scan'];

const RISK_LEVELS: { level: RiskLevel; label: string }[] = [
    { level: 'critical', label: 'Crit' },
    { level: 'high',     label: 'High' },
    { level: 'medium',   label: 'Med'  },
    { level: 'low',      label: 'Low'  },
    { level: 'info',     label: 'Info' },
    { level: 'none',     label: 'None' },
];

function IconBtn({
    onClick, title, children, active = false,
}: {
    onClick: () => void; title: string; children: React.ReactNode; active?: boolean;
}) {
    return (
        <button
            onClick={onClick}
            title={title}
            style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                width: 30, height: 30, borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                backgroundColor: active ? 'var(--accent-primary-muted)' : 'var(--bg-elevated)',
                color: active ? 'var(--accent-primary)' : 'var(--text-muted)',
                transition: 'all 0.12s',
            }}
            onMouseEnter={e => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = 'var(--accent-primary)';
                el.style.color = 'var(--accent-primary)';
            }}
            onMouseLeave={e => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = active ? 'var(--accent-primary)' : 'var(--border-default)';
                el.style.color = active ? 'var(--accent-primary)' : 'var(--text-muted)';
            }}>
            {children}
        </button>
    );
}

export function GraphControls({
    viewport, onViewport, filter, onFilter,
    nodeCount, edgeCount, onFit, onExport,
    targets, selectedTarget, onTargetChange,
}: Props) {
    const [showFilters, setShowFilters] = React.useState(false);

    const toggleType = (t: NodeType) => {
        const has = filter.showTypes.includes(t);
        onFilter({ ...filter, showTypes: has ? filter.showTypes.filter(x => x !== t) : [...filter.showTypes, t] });
    };

    const toggleRisk = (r: RiskLevel) => {
        const has = filter.riskLevels.includes(r);
        onFilter({ ...filter, riskLevels: has ? filter.riskLevels.filter(x => x !== r) : [...filter.riskLevels, r] });
    };

    return (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, pointerEvents: 'none' }}>

            {/* ── Top toolbar ── */}
            <div style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px',
                backgroundColor: 'var(--bg-card)',
                borderBottom: '1px solid var(--border-default)',
                pointerEvents: 'all',
            }}>
                {/* Target selector */}
                {targets.length > 0 && (
                    <select
                        value={selectedTarget}
                        onChange={e => onTargetChange(e.target.value)}
                        style={{
                            height: 30, padding: '0 28px 0 10px', fontSize: 12, fontFamily: 'var(--font-mono)',
                            backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', cursor: 'pointer',
                            maxWidth: 220, outline: 'none',
                        }}>
                        {targets.map(t => (
                            <option key={t.id} value={t.id}>{t.host}</option>
                        ))}
                    </select>
                )}

                <div style={{ width: 1, height: 20, backgroundColor: 'var(--border-default)', flexShrink: 0 }} />

                {/* Search */}
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <Search size={12} color="var(--text-muted)" style={{ position: 'absolute', left: 8, pointerEvents: 'none' }} />
                    <input
                        type="text"
                        placeholder="Search nodes…"
                        value={filter.searchQuery}
                        onChange={e => onFilter({ ...filter, searchQuery: e.target.value })}
                        style={{
                            height: 30, paddingLeft: 26, paddingRight: filter.searchQuery ? 26 : 10,
                            fontSize: 12, fontFamily: 'var(--font-sans)',
                            backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', width: 160, outline: 'none',
                        }}
                    />
                    {filter.searchQuery && (
                        <button
                            onClick={() => onFilter({ ...filter, searchQuery: '' })}
                            style={{ position: 'absolute', right: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0, display: 'flex' }}>
                            <X size={11} />
                        </button>
                    )}
                </div>

                <div style={{ width: 1, height: 20, backgroundColor: 'var(--border-default)', flexShrink: 0 }} />

                {/* Zoom controls */}
                <IconBtn onClick={() => onViewport({ ...viewport, scale: Math.min(3, viewport.scale * 1.2) })} title="Zoom in (+)">
                    <ZoomIn size={13} />
                </IconBtn>
                <IconBtn onClick={() => onViewport({ ...viewport, scale: Math.max(0.15, viewport.scale * 0.83) })} title="Zoom out (-)">
                    <ZoomOut size={13} />
                </IconBtn>
                <IconBtn onClick={onFit} title="Fit to screen (F)">
                    <Maximize2 size={13} />
                </IconBtn>
                <IconBtn onClick={onExport} title="Export as SVG">
                    <Download size={13} />
                </IconBtn>

                {/* Zoom level indicator */}
                <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', minWidth: 36, textAlign: 'center' }}>
                    {Math.round(viewport.scale * 100)}%
                </span>

                <div style={{ width: 1, height: 20, backgroundColor: 'var(--border-default)', flexShrink: 0 }} />

                {/* Filter toggle */}
                <IconBtn onClick={() => setShowFilters(s => !s)} title="Filters" active={showFilters}>
                    <SlidersHorizontal size={13} />
                </IconBtn>

                {/* Stats */}
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                        <span style={{ color: 'var(--text-secondary)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{nodeCount}</span> nodes
                    </span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                        <span style={{ color: 'var(--text-secondary)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{edgeCount}</span> edges
                    </span>
                    <span style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                        Scroll to zoom · Drag canvas to pan · Drag nodes to reposition
                    </span>
                </div>
            </div>

            {/* ── Filter panel ── */}
            {showFilters && (
                <div style={{
                    padding: '10px 14px', backgroundColor: 'var(--bg-elevated)',
                    borderBottom: '1px solid var(--border-default)',
                    display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center',
                    pointerEvents: 'all',
                }}>
                    {/* Node types */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', flexShrink: 0 }}>Type</span>
                        {NODE_TYPES.map(t => {
                            const cfg = NODE_CONFIG[t];
                            const active = filter.showTypes.includes(t);
                            return (
                                <button key={t} onClick={() => toggleType(t)}
                                    style={{
                                        display: 'inline-flex', alignItems: 'center', gap: 4,
                                        height: 22, padding: '0 8px', borderRadius: 'var(--radius-pill)',
                                        fontSize: 10, fontWeight: 600, cursor: 'pointer', transition: 'all 0.12s',
                                        border: `1px solid ${active ? cfg.border : 'var(--border-default)'}`,
                                        backgroundColor: active ? cfg.bg : 'transparent',
                                        color: active ? cfg.color : 'var(--text-muted)',
                                        fontFamily: 'var(--font-sans)',
                                    }}>
                                    {cfg.icon} {t}
                                </button>
                            );
                        })}
                    </div>

                    <div style={{ width: 1, height: 20, backgroundColor: 'var(--border-default)', flexShrink: 0 }} />

                    {/* Risk levels */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', flexShrink: 0 }}>Risk</span>
                        {RISK_LEVELS.map(({ level, label }) => {
                            const color  = RISK_COLORS[level];
                            const active = filter.riskLevels.includes(level);
                            return (
                                <button key={level} onClick={() => toggleRisk(level)}
                                    style={{
                                        height: 22, padding: '0 8px', borderRadius: 'var(--radius-pill)',
                                        fontSize: 10, fontWeight: 600, cursor: 'pointer', transition: 'all 0.12s',
                                        border: `1px solid ${active ? color + '80' : 'var(--border-default)'}`,
                                        backgroundColor: active ? color + '18' : 'transparent',
                                        color: active ? color : 'var(--text-muted)',
                                        fontFamily: 'var(--font-sans)',
                                    }}>
                                    {label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
