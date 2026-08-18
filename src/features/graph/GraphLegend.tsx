'use client';
// GraphLegend.tsx — Modern collapsible Cyber-HUD legend

import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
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
        <div className="absolute bottom-4 left-4 bg-[var(--bg-card)]/90 backdrop-blur-md border border-[var(--border-default)] rounded-xl shadow-lg overflow-hidden min-w-[150px] z-10">
            {/* Header */}
            <button
                type="button"
                onClick={() => setCollapsed(c => !c)}
                className="flex items-center justify-between w-full px-3 py-2 bg-[var(--bg-elevated)]/60 hover:bg-[var(--bg-elevated)] transition-colors border-none cursor-pointer text-left"
            >
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    HUD Legend
                </span>
                <span className="text-[var(--text-muted)]">
                    {collapsed ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </span>
            </button>

            {!collapsed && (
                <div className="p-3 flex flex-col gap-3">
                    {/* Node types */}
                    <div>
                        <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1.5">
                            Node Types
                        </span>
                        <div className="flex flex-col gap-1.5">
                            {NODE_ENTRIES.map(({ type, label }) => {
                                const cfg = NODE_CONFIG[type];
                                return (
                                    <div key={type} className="flex items-center gap-2">
                                        <svg width={14} height={14} className="shrink-0">
                                            <circle cx={7} cy={7} r={6} fill={cfg.bg} stroke={cfg.border} strokeWidth={1} />
                                            <text x={7} y={8} textAnchor="middle" dominantBaseline="central" fontSize={7} fill={cfg.color} fontFamily="var(--font-sans)">
                                                {cfg.icon}
                                            </text>
                                        </svg>
                                        <span className="text-[11px] text-[var(--text-secondary)] font-medium">{label}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="h-px w-full bg-[var(--border-subtle)]" />

                    {/* Risk levels */}
                    <div>
                        <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1.5">
                            Risk Level
                        </span>
                        <div className="flex flex-col gap-1.5">
                            {RISK_ENTRIES.map(({ level, label }) => {
                                const color = RISK_COLORS[level];
                                return (
                                    <div key={level} className="flex items-center gap-2">
                                        <div className="size-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                                        <span className="text-[11px] text-[var(--text-secondary)] font-medium">{label}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="h-px w-full bg-[var(--border-subtle)]" />

                    {/* Keyboard shortcuts */}
                    <div>
                        <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1.5">
                            Shortcuts
                        </span>
                        <div className="flex flex-col gap-1">
                            {[
                                ['F / 0', 'Fit screen'],
                                ['+ / -', 'Zoom'],
                                ['Arrows', 'Pan'],
                                ['Esc', 'Deselect'],
                            ].map(([key, desc]) => (
                                <div key={key} className="flex items-center justify-between gap-2 text-[10px]">
                                    <kbd className="font-mono text-[9px] font-bold text-[var(--accent-primary)] bg-[var(--accent-subtle)] border border-[var(--accent-border)] px-1.5 py-0.5 rounded">
                                        {key}
                                    </kbd>
                                    <span className="text-[var(--text-muted)]">{desc}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
