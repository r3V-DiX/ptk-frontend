'use client';
// GraphNode.tsx — SVG node renderer for all node types

import React from 'react';
import type { GraphNode as GraphNodeType } from './types';
import { NODE_CONFIG, RISK_COLORS } from './types';

interface Props {
    node:        GraphNodeType;
    selected:    boolean;
    highlighted: boolean;
    dimmed:      boolean;
    onSelect:    (id: string) => void;
    onDragStart: (id: string, e: React.MouseEvent) => void;
}

// Label truncation
function truncate(s: string, max: number): string {
    return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

export function GraphNode({ node, selected, highlighted, dimmed, onSelect, onDragStart }: Props) {
    const cfg = NODE_CONFIG[node.type];
    const r   = cfg.radius;

    // Ring color: selected = accent, highlighted = risk, normal = config border
    const ringColor  = selected ? '#6366F1' : highlighted ? RISK_COLORS[node.risk] : cfg.border;
    const ringWidth  = selected ? 2.5 : highlighted ? 2 : 1.2;
    const fillOpacity = dimmed ? 0.2 : 1;
    const opacity     = dimmed ? 0.3 : 1;

    // Pulse ring for critical/high risk
    const showPulse = !dimmed && (node.risk === 'critical' || node.risk === 'high') && !selected;

    // Label lines
    const label    = truncate(node.label, node.type === 'asset' ? 18 : 14);
    const sublabel = node.sublabel ? truncate(node.sublabel, 14) : null;

    // Badge for finding count (asset nodes only)
    const showBadge = node.type === 'asset' && (node.meta as { open_findings?: number }).open_findings != null;
    const badgeCount = showBadge ? (node.meta as { open_findings: number }).open_findings : 0;
    const badgeColor = badgeCount > 0 ? RISK_COLORS[node.risk] : '#22C55E';

    return (
        <g
            transform={`translate(${node.x}, ${node.y})`}
            style={{ cursor: 'pointer', opacity, transition: 'opacity 0.2s' }}
            onClick={e => { e.stopPropagation(); onSelect(node.id); }}
            onMouseDown={e => { e.stopPropagation(); onDragStart(node.id, e); }}
            role="button"
            aria-label={`${node.type}: ${node.label}`}
        >
            {/* Pulse ring for high/critical */}
            {showPulse && (
                <circle
                    r={r + 8}
                    fill="none"
                    stroke={RISK_COLORS[node.risk]}
                    strokeWidth={1}
                    opacity={0.4}
                    style={{ animation: 'ptk-ping 2s ease-out infinite' }}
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

            {/* Icon */}
            <text
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={r * 0.7}
                fill={cfg.color}
                style={{ userSelect: 'none', pointerEvents: 'none', fontFamily: 'var(--font-sans)' }}>
                {cfg.icon}
            </text>

            {/* Label below */}
            <text
                y={r + 12}
                textAnchor="middle"
                fontSize={node.type === 'asset' ? 11 : 10}
                fontWeight={node.type === 'asset' ? 700 : 500}
                fill="var(--text-primary)"
                fontFamily="var(--font-mono)"
                style={{ userSelect: 'none', pointerEvents: 'none' }}>
                {label}
            </text>

            {sublabel && (
                <text
                    y={r + 24}
                    textAnchor="middle"
                    fontSize={9}
                    fill="var(--text-muted)"
                    fontFamily="var(--font-sans)"
                    style={{ userSelect: 'none', pointerEvents: 'none' }}>
                    {sublabel}
                </text>
            )}

            {/* Finding count badge (asset nodes) */}
            {showBadge && badgeCount > 0 && (
                <g transform={`translate(${r - 6}, ${-r + 4})`}>
                    <circle r={8} fill={badgeColor} />
                    <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={7}
                        fontWeight={700}
                        fill="white"
                        fontFamily="var(--font-sans)"
                        style={{ userSelect: 'none', pointerEvents: 'none' }}>
                        {badgeCount > 99 ? '99+' : badgeCount}
                    </text>
                </g>
            )}

            {/* Pin indicator */}
            {node.pinned && (
                <circle
                    r={4}
                    cx={-r + 4}
                    cy={-r + 4}
                    fill="#6366F1"
                />
            )}
        </g>
    );
}
