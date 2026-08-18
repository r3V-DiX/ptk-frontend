'use client';
// GraphNode.tsx — SVG node renderer with Lucide icon paths and risk glow

import React from 'react';
import type { GraphNode as GraphNodeType } from './types';
import { NODE_CONFIG, NODE_ICON_PATHS, RISK_COLORS } from './types';

interface Props {
    node:        GraphNodeType;
    selected:    boolean;
    highlighted: boolean;
    dimmed:      boolean;
    onSelect:    (id: string) => void;
    onDragStart: (id: string, e: React.MouseEvent) => void;
}

function truncate(s: string, max: number): string {
    return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

// Scale a 24×24 Lucide path to fit inside a circle of radius r
function IconPath({ pathKey, size, color }: { pathKey: string; size: number; color: string }) {
    const d = NODE_ICON_PATHS[pathKey];
    if (!d) return null;
    const half = size / 2;
    const scale = size / 24;
    return (
        <g transform={`translate(${-half}, ${-half}) scale(${scale})`} style={{ pointerEvents: 'none' }}>
            <path
                d={d}
                stroke={color}
                strokeWidth={2.2 / scale}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
            />
        </g>
    );
}

export function GraphNode({ node, selected, highlighted, dimmed, onSelect, onDragStart }: Props) {
    const cfg = NODE_CONFIG[node.type] ?? NODE_CONFIG.asset;
    const r   = cfg.radius;

    // Ring: selected = accent purple, asset uses risk color, others use config border
    const baseRing  = node.type === 'asset' && node.risk !== 'info' && node.risk !== 'none'
        ? RISK_COLORS[node.risk]
        : cfg.border;
    const ringColor = selected ? 'var(--accent-primary)' : highlighted ? RISK_COLORS[node.risk] : baseRing;
    const ringWidth = selected ? 3 : highlighted ? 2.5 : node.type === 'asset' ? 2.5 : 1.5;

    const fillOpacity = dimmed ? 0.2 : 1;
    const opacity     = dimmed ? 0.25 : 1;

    // Glow for critical/high risk nodes
    const showGlow  = !dimmed && (node.risk === 'critical' || node.risk === 'high');
    const glowColor = node.risk === 'critical' ? '#DC2626' : '#EA580C';

    // Pulse ring animation
    const showPulse = showGlow && !selected;

    // Labels with increased max length
    const label    = truncate(node.label, node.type === 'asset' ? 24 : 20);
    const sublabel = node.sublabel ? truncate(node.sublabel, 16) : null;

    // Icon size
    const iconSize = r * 0.85;

    // Finding count badge on asset nodes
    const openFindings = node.type === 'asset'
        ? ((node.meta as { open_findings?: number }).open_findings ?? 0)
        : 0;
    const badgeColor = openFindings > 0 ? RISK_COLORS[node.risk] : '#22C55E';

    // Severity color for finding sublabel pill
    const sublabelColor = node.type === 'finding'
        ? RISK_COLORS[node.risk]
        : 'var(--text-muted)';

    // Label pill dimensions estimation
    const labelWidth = Math.max(label.length * 6.5 + 14, 50);
    const pillHeight = sublabel ? 28 : 17;

    return (
        <g
            transform={`translate(${node.x}, ${node.y})`}
            style={{ cursor: 'pointer', opacity, transition: 'opacity 0.2s, transform 0.1s' }}
            onClick={e => { e.stopPropagation(); onSelect(node.id); }}
            onMouseDown={e => { e.stopPropagation(); onDragStart(node.id, e); }}
            role="button"
            aria-label={`${node.type}: ${node.label}`}
        >
            {/* Glow backdrop for high/critical */}
            {showGlow && (
                <circle
                    r={r + 8}
                    fill={glowColor}
                    opacity={0.22}
                    filter="url(#glow)"
                />
            )}

            {/* Pulse ring */}
            {showPulse && (
                <circle
                    r={r + 12}
                    fill="none"
                    stroke={glowColor}
                    strokeWidth={1.5}
                    opacity={0.4}
                    style={{ animation: 'ptk-ping 2.2s ease-out infinite' }}
                />
            )}

            {/* Selected halo */}
            {selected && (
                <circle r={r + 8} fill="rgba(124,58,237,0.15)" stroke="var(--accent-primary)" strokeWidth={1.5} strokeDasharray="3,3" />
            )}

            {/* Main circle with shadow */}
            <circle
                r={r}
                fill={cfg.bg}
                fillOpacity={fillOpacity}
                stroke={ringColor}
                strokeWidth={ringWidth}
                style={{ transition: 'stroke 0.2s, stroke-width 0.2s', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.10))' }}
            />

            {/* Icon */}
            <IconPath pathKey={cfg.icon} size={iconSize} color={cfg.color} />

            {/* Label Background Pill */}
            <g transform={`translate(${-labelWidth / 2}, ${r + 6})`}>
                <rect
                    width={labelWidth}
                    height={pillHeight}
                    rx={4}
                    ry={4}
                    fill="var(--bg-card)"
                    stroke="var(--border-subtle)"
                    strokeWidth={1}
                    style={{ opacity: 0.95, filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.12))' }}
                />
                <text
                    x={labelWidth / 2}
                    y={sublabel ? 11 : 12}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={node.type === 'asset' ? 10.5 : 9.5}
                    fontWeight={node.type === 'asset' ? 700 : 600}
                    fill="var(--text-primary)"
                    fontFamily="var(--font-mono)"
                    style={{ userSelect: 'none', pointerEvents: 'none' }}>
                    {label}
                </text>
                {sublabel && (
                    <text
                        x={labelWidth / 2}
                        y={21}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={8.5}
                        fontWeight={node.type === 'finding' ? 800 : 500}
                        fill={sublabelColor}
                        fontFamily="var(--font-sans)"
                        style={{ userSelect: 'none', pointerEvents: 'none', letterSpacing: '0.04em' }}>
                        {sublabel}
                    </text>
                )}
            </g>

            {/* Finding count badge on asset nodes */}
            {node.type === 'asset' && openFindings > 0 && (
                <g transform={`translate(${r - 6}, ${-r + 4})`}>
                    <circle r={9} fill={badgeColor} stroke="var(--bg-card)" strokeWidth={1.5} />
                    <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={7.5}
                        fontWeight={800}
                        fill="white"
                        fontFamily="var(--font-sans)"
                        style={{ userSelect: 'none', pointerEvents: 'none' }}>
                        {openFindings > 99 ? '99+' : openFindings}
                    </text>
                </g>
            )}

            {/* Pin dot */}
            {node.pinned && (
                <circle r={4} cx={-r + 4} cy={-r + 4} fill="var(--accent-primary)" stroke="white" strokeWidth={1} />
            )}
        </g>
    );
}
