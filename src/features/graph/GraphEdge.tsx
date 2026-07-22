'use client';
// GraphEdge.tsx — SVG edge renderer with curved paths, labels, and risk highlighting

import React from 'react';
import type { GraphEdge as GraphEdgeType, GraphNode, RiskLevel } from './types';
import { RISK_COLORS } from './types';

interface Props {
    edge:        GraphEdgeType;
    sourceNode:  GraphNode;
    targetNode:  GraphNode;
    highlighted: boolean;
    dimmed:      boolean;
}

const EDGE_TYPE_LABELS: Partial<Record<string, string>> = {
    exposes_port:    'exposes',
    uses_technology: 'uses',
    has_subdomain:   'subdomain',
    has_finding:     'finding',
    references_cve:  'CVE',
    child_of:        'child of',
    scanned_by:      'scanned',
    resolves_to:     '→ IP',
};

function edgeColor(risk: RiskLevel | undefined, highlighted: boolean): string {
    if (highlighted) return '#6366F1';
    if (risk && risk !== 'none' && risk !== 'info') return RISK_COLORS[risk];
    return 'rgba(148,163,184,0.25)';
}

export function GraphEdge({ edge, sourceNode, targetNode, highlighted, dimmed }: Props) {
    const x1 = sourceNode.x;
    const y1 = sourceNode.y;
    const x2 = targetNode.x;
    const y2 = targetNode.y;

    // Quadratic bezier: control point is offset perpendicular to midpoint
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const curve = Math.min(len * 0.15, 40);
    const cpx = mx - (dy / len) * curve;
    const cpy = my + (dx / len) * curve;

    const pathD = `M ${x1} ${y1} Q ${cpx} ${cpy} ${x2} ${y2}`;
    const color = edgeColor(edge.risk, highlighted);
    const opacity = dimmed ? 0.12 : highlighted ? 1 : 0.55;
    const strokeWidth = highlighted ? 2 : edge.risk === 'critical' || edge.risk === 'high' ? 1.5 : 1;

    const edgeId = `edge-${edge.id.replace(/[^a-zA-Z0-9]/g, '_')}`;
    const labelText = EDGE_TYPE_LABELS[edge.type] ?? edge.type;
    const showLabel = highlighted && labelText;

    return (
        <g opacity={opacity} style={{ transition: 'opacity 0.2s' }}>
            {/* Arrow marker def is declared globally in GraphCanvas defs */}
            <path
                id={edgeId}
                d={pathD}
                fill="none"
                stroke={color}
                strokeWidth={strokeWidth}
                strokeDasharray={edge.type === 'child_of' ? '5,3' : undefined}
                markerEnd={highlighted ? `url(#arrowhead-highlight)` : `url(#arrowhead)`}
                style={{ transition: 'stroke 0.2s, stroke-width 0.2s' }}
            />
            {showLabel && (
                <text fontSize={9} fill={color} fontFamily="var(--font-sans)" style={{ userSelect: 'none' }}>
                    <textPath href={`#${edgeId}`} startOffset="50%" textAnchor="middle">
                        {labelText}
                    </textPath>
                </text>
            )}
        </g>
    );
}
