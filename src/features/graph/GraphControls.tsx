'use client';
// GraphControls.tsx — Modern executive toolbar for Threat Exposure Graph

import React from 'react';
import {
    ZoomIn, ZoomOut, Maximize2, Search, X, SlidersHorizontal, Download, Globe,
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
    targets:      { id: string; host: string }[];
    selectedTarget: string;
    onTargetChange: (id: string) => void;
}

const NODE_TYPES: NodeType[] = ['asset', 'subdomain', 'ip', 'port', 'technology', 'finding', 'cve', 'scan'];

const RISK_LEVELS: { level: RiskLevel; label: string }[] = [
    { level: 'critical', label: 'Critical' },
    { level: 'high',     label: 'High' },
    { level: 'medium',   label: 'Medium' },
    { level: 'low',      label: 'Low' },
    { level: 'info',     label: 'Info' },
    { level: 'none',     label: 'Clean' },
];

function IconBtn({
    onClick, title, children, active = false,
}: {
    onClick: () => void; title: string; children: React.ReactNode; active?: boolean;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            title={title}
            className={`inline-flex items-center justify-center size-8 rounded-lg cursor-pointer transition-all duration-150 shadow-2xs ${
                active
                    ? 'bg-[var(--accent-primary)] text-white border border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-default)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
            }`}
        >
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
        <div className="absolute top-0 left-0 right-0 z-10 pointer-events-none flex flex-col">
            {/* ── Top Toolbar ── */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[var(--bg-card)]/90 backdrop-blur-md border-b border-[var(--border-default)] pointer-events-auto shadow-xs">
                <div className="flex items-center gap-2.5 flex-wrap">
                    {/* Target Selector */}
                    {targets.length > 0 && (
                        <div className="flex items-center gap-1.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl px-2.5 py-1 shadow-2xs">
                            <Globe size={13} className="text-[var(--accent-primary)] shrink-0" />
                            <select
                                value={selectedTarget}
                                onChange={e => onTargetChange(e.target.value)}
                                className="h-6 text-xs font-mono font-bold bg-transparent text-[var(--text-primary)] cursor-pointer outline-none border-none pr-2 max-w-[200px] truncate"
                            >
                                {targets.map(t => (
                                    <option key={t.id} value={t.id} className="bg-[var(--bg-card)] text-[var(--text-primary)]">
                                        {t.host}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div className="h-5 w-px bg-[var(--border-subtle)]" />

                    {/* Search */}
                    <div className="relative flex items-center">
                        <Search size={13} className="absolute left-2.5 text-[var(--text-muted)] pointer-events-none" />
                        <input
                            type="text"
                            placeholder="Search nodes…"
                            value={filter.searchQuery}
                            onChange={e => onFilter({ ...filter, searchQuery: e.target.value })}
                            className="h-8 pl-8 pr-7 text-xs rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] w-44 focus:w-60 transition-all duration-200 outline-none focus:border-[var(--accent-primary)] shadow-2xs"
                        />
                        {filter.searchQuery && (
                            <button
                                type="button"
                                onClick={() => onFilter({ ...filter, searchQuery: '' })}
                                className="absolute right-2 p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                                <X size={12} />
                            </button>
                        )}
                    </div>

                    <div className="h-5 w-px bg-[var(--border-subtle)]" />

                    {/* Viewport Actions */}
                    <div className="flex items-center gap-1">
                        <IconBtn onClick={() => onViewport({ ...viewport, scale: Math.min(3, viewport.scale * 1.2) })} title="Zoom in (+)">
                            <ZoomIn size={14} strokeWidth={2.2} />
                        </IconBtn>
                        <IconBtn onClick={() => onViewport({ ...viewport, scale: Math.max(0.15, viewport.scale * 0.83) })} title="Zoom out (-)">
                            <ZoomOut size={14} strokeWidth={2.2} />
                        </IconBtn>
                        <IconBtn onClick={onFit} title="Fit to screen (F)">
                            <Maximize2 size={14} strokeWidth={2.2} />
                        </IconBtn>
                        <IconBtn onClick={onExport} title="Export as SVG">
                            <Download size={14} strokeWidth={2.2} />
                        </IconBtn>
                    </div>

                    <span className="text-[11px] font-mono font-bold text-[var(--text-secondary)] min-w-9 text-center">
                        {Math.round(viewport.scale * 100)}%
                    </span>

                    <div className="h-5 w-px bg-[var(--border-subtle)]" />

                    {/* Filter Toggle */}
                    <IconBtn onClick={() => setShowFilters(s => !s)} title="Filter Nodes & Risks" active={showFilters}>
                        <SlidersHorizontal size={14} strokeWidth={2.2} />
                    </IconBtn>
                </div>

                {/* Telemetry Stats */}
                <div className="flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1 text-[var(--text-muted)]">
                        <span className="font-mono font-bold text-[var(--text-primary)]">{nodeCount}</span> nodes
                    </span>
                    <span className="text-[var(--border-subtle)]">·</span>
                    <span className="flex items-center gap-1 text-[var(--text-muted)]">
                        <span className="font-mono font-bold text-[var(--text-primary)]">{edgeCount}</span> relationships
                    </span>
                </div>
            </div>

            {/* ── Expandable Filter Ribbon ── */}
            {showFilters && (
                <div className="px-4 py-3 bg-[var(--bg-card)]/95 backdrop-blur-md border-b border-[var(--border-default)] flex gap-4 flex-wrap items-center pointer-events-auto shadow-xs animate-slideDown">
                    {/* Node types */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mr-1">
                            Node Types
                        </span>
                        {NODE_TYPES.map(t => {
                            const cfg = NODE_CONFIG[t];
                            const active = filter.showTypes.includes(t);
                            return (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => toggleType(t)}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                                        active
                                            ? 'shadow-2xs font-bold'
                                            : 'opacity-50 hover:opacity-100 bg-transparent border border-transparent'
                                    }`}
                                    style={{
                                        border: active ? `1px solid ${cfg.border}` : '1px solid var(--border-subtle)',
                                        backgroundColor: active ? cfg.bg : 'var(--bg-elevated)',
                                        color: active ? cfg.color : 'var(--text-muted)',
                                    }}
                                >
                                    <span>{cfg.icon}</span>
                                    <span className="capitalize">{t}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="h-5 w-px bg-[var(--border-subtle)]" />

                    {/* Risk levels */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mr-1">
                            Risk Level
                        </span>
                        {RISK_LEVELS.map(({ level, label }) => {
                            const color  = RISK_COLORS[level];
                            const active = filter.riskLevels.includes(level);
                            return (
                                <button
                                    key={level}
                                    type="button"
                                    onClick={() => toggleRisk(level)}
                                    className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold transition-all cursor-pointer ${
                                        active
                                            ? 'shadow-2xs'
                                            : 'opacity-50 hover:opacity-100 bg-transparent'
                                    }`}
                                    style={{
                                        border: active ? `1px solid ${color}60` : '1px solid var(--border-subtle)',
                                        backgroundColor: active ? `${color}18` : 'var(--bg-elevated)',
                                        color: active ? color : 'var(--text-muted)',
                                    }}
                                >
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
