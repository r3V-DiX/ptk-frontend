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
// We place the icon centered, so translate = (-iconSize/2, -iconSize/2)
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
                strokeWidth={2 / scale}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
            />
        </g>
    );
}

export function GraphNode({ node, selected, highlighted, dimmed, onSelect, onDragStart }: Props) {
    const cfg = NODE_CONFIG[node.type];
    const r   = cfg.radius;

    // Ring: selected = accent blue, asset uses its risk color, others use config border
    const baseRing  = node.type === 'asset' && node.risk !== 'info' && node.risk !== 'none'
        ? RISK_COLORS[node.risk]
        : cfg.border;
    const ringColor = selected ? '#6366F1' : highlighted ? RISK_COLORS[node.risk] : baseRing;
    const ringWidth = selected ? 2.5 : highlighted ? 2 : node.type === 'asset' ? 2 : 1.2;

    const fillOpacity = dimmed ? 0.2 : 1;
    const opacity     = dimmed ? 0.3 : 1;

    // Glow for critical/high risk nodes
    const showGlow  = !dimmed && (node.risk === 'critical' || node.risk === 'high');
    const glowColor = node.risk === 'critical' ? '#DC2626' : '#EA580C';

    // Pulse ring animation
    const showPulse = showGlow && !selected;

    // Labels
    const label    = truncate(node.label,    node.type === 'asset' ? 18 : 14);
    const sublabel = node.sublabel ? truncate(node.sublabel, 14) : null;

    // Icon size — slightly smaller than radius so it fits with padding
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

    return (
        <g
            transform={`translate(${node.x}, ${node.y})`}
            style={{ cursor: 'pointer', opacity, transition: 'opacity 0.2s' }}
            onClick={e => { e.stopPropagation(); onSelect(node.id); }}
            onMouseDown={e => { e.stopPropagation(); onDragStart(node.id, e); }}
            role="button"
            aria-label={`${node.type}: ${node.label}`}
        >
            {/* Glow backdrop for high/critical */}
            {showGlow && (
                <circle
                    r={r + 6}
                    fill={glowColor}
                    opacity={0.18}
                    filter="url(#glow)"
                />
            )}

            {/* Pulse ring */}
            {showPulse && (
                <circle
                    r={r + 10}
                    fill="none"
                    stroke={glowColor}
                    strokeWidth={1}
                    opacity={0.35}
                    style={{ animation: 'ptk-ping 2.2s ease-out infinite' }}
                />
            )}

            {/* Selected halo */}
            {selected && (
                <circle r={r + 6} fill="rgba(99,102,241,0.12)" stroke="rgba(99,102,241,0.30)" strokeWidth={1} />
            )}

            {/* Main circle */}
            <circle
                r={r}
                fill={cfg.bg}
                fillOpacity={fillOpacity}
                stroke={ringColor}
                strokeWidth={ringWidth}
                style={{ transition: 'stroke 0.2s, stroke-width 0.2s' }}
            />

            {/* Lucide icon */}
            <IconPath pathKey={cfg.icon} size={iconSize} color={cfg.color} />

            {/* Label below node */}
            <text
                y={r + 13}
                textAnchor="middle"
                fontSize={node.type === 'asset' ? 11 : 10}
                fontWeight={node.type === 'asset' ? 700 : 500}
                fill="var(--text-primary)"
                fontFamily="var(--font-mono)"
                style={{ userSelect: 'none', pointerEvents: 'none' }}>
                {label}
            </text>

            {/* Sublabel — severity color for findings, muted otherwise */}
            {sublabel && (
                <text
                    y={r + 25}
                    textAnchor="middle"
                    fontSize={9}
                    fontWeight={node.type === 'finding' ? 700 : 400}
                    fill={sublabelColor}
                    fontFamily="var(--font-sans)"
                    style={{ userSelect: 'none', pointerEvents: 'none' }}>
                    {sublabel}
                </text>
            )}

            {/* Finding count badge on asset nodes */}
            {node.type === 'asset' && openFindings > 0 && (
                <g transform={`translate(${r - 6}, ${-r + 4})`}>
                    <circle r={9} fill={badgeColor} />
                    <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={7}
                        fontWeight={700}
                        fill="white"
                        fontFamily="var(--font-sans)"
                        style={{ userSelect: 'none', pointerEvents: 'none' }}>
                        {openFindings > 99 ? '99+' : openFindings}
                    </text>
                </g>
            )}

            {/* Pin dot */}
            {node.pinned && (
                <circle r={4} cx={-r + 4} cy={-r + 4} fill="#6366F1" />
            )}
        </g>
    );
}
