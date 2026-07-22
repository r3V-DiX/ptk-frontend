'use client';
// GraphLegend.tsx — Node type legend + risk level key

import React, { useState } from 'react';
import type { NodeType, RiskLevel } from './types';
import { NODE_CONFIG, RISK_COLORS } from './types';

const NODE_ENTRIES: { type: NodeType; label: string }[] = [
    { type: 'asset',       label: 'Asset / Host'   },
    { type: 'subdomain',   label: 'Subdomain'      },
    { type: 'ip',          label: 'IP Address'     },
    { type: 'port',        label: 'Open Port'      },
    { type: 'technology',  label: 'Technology'     },
    { type: 'finding',     label: 'Finding'        },
    { type: 'scan',        label: 'Scan'           },
];

const RISK_ENTRIES: { level: RiskLevel; label: string }[] = [
    { level: 'critical', label: 'Critical' },
    { level: 'high',     label: 'High'     },
    { level: 'medium',   label: 'Medium'   },
    { level: 'low',      label: 'Low'      },
    { level: 'info',     label: 'Info'     },
];

export function GraphLegend() {
    const [collapsed, setCollapsed] = useState(false);

    return (
        <div style={{
            position: 'absolute', bottom: 16, left: 16,
            backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)', overflow: 'hidden',
            boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
            minWidth: 140,
        }}>
            {/* Header */}
            <button
                onClick={() => setCollapsed(c => !c)}
                style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    width: '100%', padding: '7px 10px',
                    backgroundColor: 'var(--bg-elevated)', border: 'none',
                    borderBottom: collapsed ? 'none' : '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                }}>
                <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>Legend</span>
                <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>{collapsed ? '▸' : '▾'}</span>
            </button>

            {!collapsed && (
                <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {/* Node types */}
                    <div>
                        <p style={{ fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 5px' }}>Node Types</p>
                        {NODE_ENTRIES.map(({ type, label }) => {
                            const cfg = NODE_CONFIG[type];
                            return (
                                <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
                                    <svg width={16} height={16}>
                                        <circle cx={8} cy={8} r={7} fill={cfg.bg} stroke={cfg.border} strokeWidth={1} />
                                        <text x={8} y={9} textAnchor="middle" dominantBaseline="central" fontSize={8} fill={cfg.color} fontFamily="var(--font-sans)">{cfg.icon}</text>
                                    </svg>
                                    <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>{label}</span>
                                </div>
                            );
                        })}
                    </div>

                    <div style={{ height: 1, backgroundColor: 'var(--border-subtle)' }} />

                    {/* Risk levels */}
                    <div>
                        <p style={{ fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 5px' }}>Risk Level</p>
                        {RISK_ENTRIES.map(({ level, label }) => {
                            const color = RISK_COLORS[level];
                            return (
                                <div key={level} style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
                                    <div style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: color, flexShrink: 0 }} />
                                    <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>{label}</span>
                                </div>
                            );
                        })}
                    </div>

                    <div style={{ height: 1, backgroundColor: 'var(--border-subtle)' }} />

                    {/* Keyboard shortcuts */}
                    <div>
                        <p style={{ fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 5px' }}>Keyboard</p>
                        {[
                            ['F / 0', 'Fit to screen'],
                            ['+ / -', 'Zoom in/out'],
                            ['← → ↑ ↓', 'Pan canvas'],
                            ['Esc', 'Deselect'],
                        ].map(([key, desc]) => (
                            <div key={key} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 3 }}>
                                <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)', padding: '1px 4px', borderRadius: 3 }}>{key}</span>
                                <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>{desc}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
