'use client';
// GraphLegend.tsx — Overengineered Cyber Threat HUD & Interactive Legend
// Features: Live Entity Telemetry, Interactive Filtering, Severity Distribution Matrix,
// Edge Vector Directory, Keyboard Shortcuts HUD, and Glassmorphism Cyber Styling.

import React, { useState, useMemo, useEffect } from 'react';
import type { NodeType, RiskLevel, GraphData, GraphFilter } from './types';
import { NODE_CONFIG, RISK_COLORS, NODE_ICON_PATHS } from './types';
import {
    Activity,
    ShieldAlert,
    GitCommit,
    Keyboard,
    Eye,
    EyeOff,
    Zap,
    ChevronDown,
    ChevronUp,
} from 'lucide-react';

interface Props {
    data?: GraphData;
    filter?: GraphFilter;
    onFilter?: (f: GraphFilter) => void;
    onHighlightNodes?: (ids: Set<string>) => void;
}

type LegendTab = 'nodes' | 'threats' | 'vectors' | 'keys';

const NODE_CATALOG: { type: NodeType; label: string; desc: string }[] = [
    { type: 'asset',       label: 'Asset / Root',   desc: 'Primary target / monitored host' },
    { type: 'finding',     label: 'Finding / Vuln', desc: 'Discovered security vulnerability' },
    { type: 'cve',         label: 'CVE Reference',  desc: 'Known CVE security advisory' },
    { type: 'ip',          label: 'IP Address',     desc: 'Resolved IPv4/IPv6 endpoint' },
    { type: 'port',        label: 'Open Port',      desc: 'Active listening network service' },
    { type: 'subdomain',   label: 'Subdomain',      desc: 'Discovered DNS hostname' },
    { type: 'technology',  label: 'Technology',     desc: 'Fingerprinted software stack' },
    { type: 'service',     label: 'Service',        desc: 'Running application daemon' },
    { type: 'scan',        label: 'Scan Job',       desc: 'Completed reconnaissance run' },
];

const RISK_CATALOG: { level: RiskLevel; label: string; glow: string }[] = [
    { level: 'critical', label: 'Critical', glow: 'rgba(220, 38, 38, 0.4)' },
    { level: 'high',     label: 'High',     glow: 'rgba(234, 88, 12, 0.4)' },
    { level: 'medium',   label: 'Medium',   glow: 'rgba(245, 158, 11, 0.3)' },
    { level: 'low',      label: 'Low',      glow: 'rgba(59, 130, 246, 0.3)' },
    { level: 'info',     label: 'Info',     glow: 'rgba(107, 114, 128, 0.2)' },
];

const EDGE_VECTORS = [
    { label: 'Has Finding',     color: '#EA580C', dash: 'solid',  desc: 'Asset affected by security issue' },
    { label: 'References CVE',  color: '#DC2626', dash: 'solid',  desc: 'Finding maps to CVE advisory' },
    { label: 'Resolves to IP',  color: '#8B5CF6', dash: 'solid',  desc: 'Domain resolves to IPv4/IPv6' },
    { label: 'Exposes Port',    color: '#EA580C', dash: 'solid',  desc: 'Host exposes listening port' },
    { label: 'Uses Technology', color: '#06B6D4', dash: 'solid',  desc: 'Asset runs detected software' },
    { label: 'Subdomain Of',    color: '#3B82F6', dash: '5,3',    desc: 'Child domain relationship' },
];

const KEY_SHORTCUTS = [
    { key: 'F / 0', desc: 'Fit view to screen' },
    { key: '+ / -', desc: 'Zoom in / Zoom out' },
    { key: '← ↑ → ↓', desc: 'Pan canvas position' },
    { key: 'Esc', desc: 'Deselect current node' },
    { key: 'L', desc: 'Toggle HUD Legend' },
];

export function GraphLegend({ data, filter, onFilter }: Props) {
    const [collapsed, setCollapsed] = useState(false);
    const [activeTab, setActiveTab] = useState<LegendTab>('nodes');
    const [activeKey, setActiveKey] = useState<string | null>(null);

    // Keyboard listener for 'L' to toggle HUD
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return;
            if (e.key === 'l' || e.key === 'L') {
                setCollapsed(prev => !prev);
            }
            setActiveKey(e.key);
            setTimeout(() => setActiveKey(null), 300);
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    // ── Live Entity Telemetry Counts ──────────────────────────────────────────
    const nodeCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        if (!data?.nodes) return counts;
        data.nodes.forEach(n => {
            counts[n.type] = (counts[n.type] ?? 0) + 1;
        });
        return counts;
    }, [data?.nodes]);

    const riskCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        if (!data?.nodes) return counts;
        data.nodes.forEach(n => {
            if (n.risk && n.risk !== 'none') {
                counts[n.risk] = (counts[n.risk] ?? 0) + 1;
            }
        });
        return counts;
    }, [data?.nodes]);

    const totalNodes = data?.nodes.length ?? 0;
    const totalEdges = data?.edges.length ?? 0;
    const totalVulns = (riskCounts.critical ?? 0) + (riskCounts.high ?? 0) + (riskCounts.medium ?? 0) + (riskCounts.low ?? 0) + (riskCounts.info ?? 0);

    // ── Filter helpers ────────────────────────────────────────────────────────
    const toggleType = (t: NodeType) => {
        if (!filter || !onFilter) return;
        const has = filter.showTypes.includes(t);
        onFilter({
            ...filter,
            showTypes: has ? filter.showTypes.filter(x => x !== t) : [...filter.showTypes, t],
        });
    };

    const soloType = (t: NodeType, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!filter || !onFilter) return;
        if (filter.showTypes.length === 1 && filter.showTypes[0] === t) {
            // Restore all
            onFilter({
                ...filter,
                showTypes: ['asset', 'subdomain', 'ip', 'port', 'technology', 'finding', 'cve', 'service', 'scan'],
            });
        } else {
            // Isolate single type (plus asset for context)
            onFilter({
                ...filter,
                showTypes: t === 'asset' ? ['asset'] : ['asset', t],
            });
        }
    };

    const toggleRisk = (r: RiskLevel) => {
        if (!filter || !onFilter) return;
        const has = filter.riskLevels.includes(r);
        onFilter({
            ...filter,
            riskLevels: has ? filter.riskLevels.filter(x => x !== r) : [...filter.riskLevels, r],
        });
    };

    const soloRisk = (r: RiskLevel, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!filter || !onFilter) return;
        if (filter.riskLevels.length === 1 && filter.riskLevels[0] === r) {
            onFilter({
                ...filter,
                riskLevels: ['critical', 'high', 'medium', 'low', 'info', 'none'],
            });
        } else {
            onFilter({
                ...filter,
                riskLevels: [r],
            });
        }
    };

    const isolateCriticalBlastRadius = () => {
        if (!filter || !onFilter) return;
        onFilter({
            ...filter,
            showTypes: ['asset', 'finding', 'cve', 'port'],
            riskLevels: ['critical', 'high'],
        });
    };

    const resetFilters = () => {
        if (!filter || !onFilter) return;
        onFilter({
            ...filter,
            showTypes: ['asset', 'subdomain', 'ip', 'port', 'technology', 'finding', 'cve', 'service', 'scan'],
            riskLevels: ['critical', 'high', 'medium', 'low', 'info', 'none'],
            searchQuery: '',
        });
    };

    return (
        <div style={{
            position: 'absolute',
            bottom: 16,
            left: 16,
            zIndex: 20,
            maxWidth: 320,
            width: '100%',
            backgroundColor: 'var(--bg-card)',
            backdropFilter: 'blur(16px)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.24)',
            overflow: 'hidden',
            fontFamily: 'var(--font-sans)',
            transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        }}>
            {/* ── Header HUD Banner ── */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                backgroundColor: 'var(--bg-elevated)',
                borderBottom: '1px solid var(--border-default)',
                userSelect: 'none',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        backgroundColor: '#10B981',
                        boxShadow: '0 0 8px #10B981',
                        animation: 'ptk-pulse 2s infinite',
                    }} />
                    <span style={{
                        fontSize: 10,
                        fontWeight: 800,
                        letterSpacing: '0.08em',
                        textTransform: 'uppercase',
                        color: 'var(--text-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                    }}>
                        Threat HUD <span style={{ fontSize: 9, color: 'var(--accent-primary)', fontWeight: 700 }}>[L]</span>
                    </span>
                    <span style={{
                        fontSize: 9,
                        padding: '1px 6px',
                        borderRadius: 'var(--radius-pill)',
                        backgroundColor: 'var(--accent-primary-muted)',
                        color: 'var(--accent-primary)',
                        fontWeight: 700,
                        fontFamily: 'var(--font-mono)',
                    }}>
                        {totalNodes}N • {totalEdges}E
                    </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <button
                        onClick={() => setCollapsed(c => !c)}
                        title={collapsed ? 'Expand HUD (L)' : 'Minimize HUD (L)'}
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: 22,
                            height: 22,
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--border-subtle)',
                            backgroundColor: 'var(--bg-card)',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                        }}>
                        {collapsed ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>
                </div>
            </div>

            {!collapsed && (
                <div>
                    {/* ── Navigation Tabs ── */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(4, 1fr)',
                        borderBottom: '1px solid var(--border-subtle)',
                        backgroundColor: 'var(--bg-card)',
                    }}>
                        {[
                            { id: 'nodes', label: 'Entities', icon: Activity, count: totalNodes },
                            { id: 'threats', label: 'Threats', icon: ShieldAlert, count: totalVulns },
                            { id: 'vectors', label: 'Vectors', icon: GitCommit },
                            { id: 'keys', label: 'Keys', icon: Keyboard },
                        ].map(t => {
                            const Icon = t.icon;
                            const isActive = activeTab === t.id;
                            return (
                                <button
                                    key={t.id}
                                    onClick={() => setActiveTab(t.id as LegendTab)}
                                    style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: 3,
                                        padding: '7px 4px',
                                        border: 'none',
                                        borderBottom: `2px solid ${isActive ? 'var(--accent-primary)' : 'transparent'}`,
                                        backgroundColor: isActive ? 'var(--accent-primary-muted)' : 'transparent',
                                        color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
                                        fontSize: 9.5,
                                        fontWeight: isActive ? 700 : 500,
                                        cursor: 'pointer',
                                        transition: 'all 0.12s',
                                    }}>
                                    <Icon size={12} />
                                    <span>{t.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* ── Tab Content ── */}
                    <div style={{ padding: '12px 14px', maxHeight: 280, overflowY: 'auto' }}>
                        {/* TAB 1: Entities / Nodes */}
                        {activeTab === 'nodes' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                                    <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                                        Graph Entity Catalog
                                    </span>
                                    <button
                                        onClick={resetFilters}
                                        style={{ fontSize: 9, color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                                        Reset All
                                    </button>
                                </div>

                                {NODE_CATALOG.map(({ type, label }) => {
                                    const cfg = NODE_CONFIG[type] ?? NODE_CONFIG.asset;
                                    const count = nodeCounts[type] ?? 0;
                                    const isVisible = filter ? filter.showTypes.includes(type) : true;
                                    if (count === 0 && type !== 'asset' && type !== 'finding') return null;

                                    return (
                                        <div
                                            key={type}
                                            onClick={() => toggleType(type)}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                padding: '5px 8px',
                                                borderRadius: 'var(--radius-sm)',
                                                backgroundColor: isVisible ? 'var(--bg-elevated)' : 'transparent',
                                                border: `1px solid ${isVisible ? 'var(--border-subtle)' : 'transparent'}`,
                                                opacity: isVisible ? 1 : 0.45,
                                                cursor: 'pointer',
                                                transition: 'all 0.1s',
                                            }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                {/* Mini Node Icon */}
                                                <div style={{
                                                    width: 18,
                                                    height: 18,
                                                    borderRadius: '50%',
                                                    backgroundColor: cfg.bg,
                                                    border: `1.5px solid ${cfg.border}`,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    flexShrink: 0,
                                                }}>
                                                    <svg width={10} height={10} viewBox="-12 -12 24 24">
                                                        <path
                                                            d={NODE_ICON_PATHS[cfg.icon] || ''}
                                                            stroke={cfg.color}
                                                            strokeWidth={2.5}
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            fill="none"
                                                        />
                                                    </svg>
                                                </div>
                                                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
                                                    {label}
                                                </span>
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                {count > 0 && (
                                                    <span style={{
                                                        fontSize: 9.5,
                                                        fontWeight: 700,
                                                        fontFamily: 'var(--font-mono)',
                                                        padding: '1px 5px',
                                                        borderRadius: 'var(--radius-pill)',
                                                        backgroundColor: isVisible ? cfg.bg : 'var(--bg-muted)',
                                                        color: isVisible ? cfg.color : 'var(--text-muted)',
                                                    }}>
                                                        {count}
                                                    </span>
                                                )}
                                                <button
                                                    onClick={(e) => soloType(type, e)}
                                                    title="Solo this entity type"
                                                    style={{
                                                        fontSize: 8.5,
                                                        padding: '1px 4px',
                                                        borderRadius: 3,
                                                        border: '1px solid var(--border-default)',
                                                        backgroundColor: 'var(--bg-card)',
                                                        color: 'var(--text-muted)',
                                                        cursor: 'pointer',
                                                    }}>
                                                    solo
                                                </button>
                                                {isVisible ? <Eye size={11} color="var(--accent-primary)" /> : <EyeOff size={11} color="var(--text-muted)" />}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* TAB 2: Threat Matrix & Severity */}
                        {activeTab === 'threats' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                <div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                                        <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                                            Severity Distribution
                                        </span>
                                        <span style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                                            {totalVulns} total
                                        </span>
                                    </div>

                                    {/* Segmented Risk Meter */}
                                    <div style={{
                                        display: 'flex',
                                        height: 8,
                                        borderRadius: 'var(--radius-pill)',
                                        overflow: 'hidden',
                                        backgroundColor: 'var(--bg-elevated)',
                                        border: '1px solid var(--border-default)',
                                        marginBottom: 10,
                                    }}>
                                        {RISK_CATALOG.map(({ level }) => {
                                            const count = riskCounts[level] ?? 0;
                                            if (count === 0 || totalVulns === 0) return null;
                                            const pct = (count / totalVulns) * 100;
                                            return (
                                                <div
                                                    key={level}
                                                    title={`${count} ${level} (${Math.round(pct)}%)`}
                                                    style={{
                                                        width: `${pct}%`,
                                                        height: '100%',
                                                        backgroundColor: RISK_COLORS[level],
                                                    }}
                                                />
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Severity Toggle Rows */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                                    {RISK_CATALOG.map(({ level, label }) => {
                                        const count = riskCounts[level] ?? 0;
                                        const color = RISK_COLORS[level];
                                        const isVisible = filter ? filter.riskLevels.includes(level) : true;

                                        return (
                                            <div
                                                key={level}
                                                onClick={() => toggleRisk(level)}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    padding: '5px 8px',
                                                    borderRadius: 'var(--radius-sm)',
                                                    backgroundColor: isVisible ? `${color}10` : 'transparent',
                                                    border: `1px solid ${isVisible ? `${color}35` : 'transparent'}`,
                                                    opacity: isVisible ? 1 : 0.45,
                                                    cursor: 'pointer',
                                                }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                                                    <div style={{
                                                        width: 8,
                                                        height: 8,
                                                        borderRadius: '50%',
                                                        backgroundColor: color,
                                                        boxShadow: level === 'critical' || level === 'high' ? `0 0 6px ${color}` : undefined,
                                                    }} />
                                                    <span style={{ fontSize: 11, fontWeight: 700, color: isVisible ? color : 'var(--text-muted)' }}>
                                                        {label}
                                                    </span>
                                                </div>

                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                    <span style={{
                                                        fontSize: 9.5,
                                                        fontWeight: 700,
                                                        fontFamily: 'var(--font-mono)',
                                                        color: isVisible ? color : 'var(--text-muted)',
                                                    }}>
                                                        {count}
                                                    </span>
                                                    <button
                                                        onClick={(e) => soloRisk(level, e)}
                                                        title="Solo this risk level"
                                                        style={{
                                                            fontSize: 8.5,
                                                            padding: '1px 4px',
                                                            borderRadius: 3,
                                                            border: '1px solid var(--border-default)',
                                                            backgroundColor: 'var(--bg-card)',
                                                            color: 'var(--text-muted)',
                                                            cursor: 'pointer',
                                                        }}>
                                                        solo
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                <button
                                    onClick={isolateCriticalBlastRadius}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: 6,
                                        padding: '7px 10px',
                                        marginTop: 4,
                                        borderRadius: 'var(--radius-sm)',
                                        border: '1px solid var(--sev-high-border)',
                                        backgroundColor: 'var(--sev-high-bg)',
                                        color: 'var(--sev-high-text)',
                                        fontSize: 10.5,
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        transition: 'all 0.12s',
                                    }}>
                                    <Zap size={12} /> Isolate High-Risk Blast Radius
                                </button>
                            </div>
                        )}

                        {/* TAB 3: Attack Vectors & Edges */}
                        {activeTab === 'vectors' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 2 }}>
                                    Attack Path & Vectors
                                </span>
                                {EDGE_VECTORS.map((v, i) => (
                                    <div
                                        key={i}
                                        style={{
                                            padding: '6px 8px',
                                            borderRadius: 'var(--radius-sm)',
                                            backgroundColor: 'var(--bg-elevated)',
                                            border: '1px solid var(--border-subtle)',
                                        }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                                            <div style={{
                                                width: 18,
                                                height: 2,
                                                backgroundColor: v.color,
                                                borderStyle: v.dash === '5,3' ? 'dashed' : 'solid',
                                            }} />
                                            <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                                                {v.label}
                                            </span>
                                        </div>
                                        <p style={{ fontSize: 9, color: 'var(--text-muted)', margin: 0 }}>
                                            {v.desc}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* TAB 4: Shortcuts HUD */}
                        {activeTab === 'keys' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 2 }}>
                                    Canvas Controls
                                </span>
                                {KEY_SHORTCUTS.map((s, i) => (
                                    <div
                                        key={i}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            padding: '4px 6px',
                                            borderRadius: 'var(--radius-sm)',
                                            backgroundColor: activeKey && s.key.toLowerCase().includes(activeKey.toLowerCase()) ? 'var(--accent-primary-muted)' : 'var(--bg-elevated)',
                                            border: '1px solid var(--border-subtle)',
                                        }}>
                                        <span style={{
                                            fontSize: 9.5,
                                            fontFamily: 'var(--font-mono)',
                                            fontWeight: 700,
                                            color: 'var(--accent-primary)',
                                            backgroundColor: 'var(--bg-card)',
                                            padding: '2px 5px',
                                            borderRadius: 4,
                                            border: '1px solid var(--border-default)',
                                        }}>
                                            {s.key}
                                        </span>
                                        <span style={{ fontSize: 9.5, color: 'var(--text-secondary)' }}>
                                            {s.desc}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* ── Footer Status ── */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '6px 12px',
                        backgroundColor: 'var(--bg-elevated)',
                        borderTop: '1px solid var(--border-subtle)',
                        fontSize: 9,
                        color: 'var(--text-muted)',
                    }}>
                        <span>Interactive Threat Topology</span>
                        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>SOC v2.4</span>
                    </div>
                </div>
            )}
        </div>
    );
}
