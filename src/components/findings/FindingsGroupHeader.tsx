'use client';
// src/components/findings/FindingsGroupHeader.tsx
// Sticky severity-group header: dot + name + count + proportional risk bar + expand/collapse.

import React from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { SEV_CFG } from './findings-shared';
import type { SevKey } from './findings-shared';

interface Props {
    severity:   SevKey;
    count:      number;
    totalCount: number;   // grand total for proportional bar
    expanded:   boolean;
    onToggle:   () => void;
}

export default function FindingsGroupHeader({ severity, count, totalCount, expanded, onToggle }: Props) {
    const cfg    = SEV_CFG[severity];
    const barPct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;

    return (
        <button
            onClick={onToggle}
            style={{
                display:         'grid',
                gridTemplateColumns: '16px 1fr auto',
                alignItems:      'center',
                gap:             10,
                width:           '100%',
                height:          36,
                padding:         '0 24px',
                background:      'var(--bg-elevated)',
                border:          'none',
                borderBottom:    '1px solid var(--border-subtle)',
                borderTop:       '1px solid var(--border-subtle)',
                cursor:          'pointer',
                textAlign:       'left',
                position:        'sticky',
                top:             36,  // below table header
                zIndex:          8,
            }}
        >
            {/* Expand/collapse icon */}
            {expanded
                ? <ChevronDown size={12} color="var(--text-muted)" />
                : <ChevronRight size={12} color="var(--text-muted)" />
            }

            {/* Severity dot + label + count + risk bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, overflow: 'hidden' }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: cfg.dot, display: 'inline-block', flexShrink: 0 }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: cfg.color, textTransform: 'uppercase', letterSpacing: '0.06em', flexShrink: 0 }}>
                    {cfg.label}
                </span>
                <span style={{
                    fontSize:        10,
                    fontWeight:      600,
                    padding:         '1px 6px',
                    borderRadius:    'var(--radius-pill)',
                    background:      cfg.bg,
                    color:           cfg.color,
                    border:          `1px solid ${cfg.border}`,
                    flexShrink:      0,
                }}>
                    {count}
                </span>

                {/* Proportional risk bar */}
                <div style={{ flex: 1, height: 3, borderRadius: 'var(--radius-pill)', background: 'var(--border-subtle)', overflow: 'hidden', minWidth: 0 }}>
                    <div style={{
                        height:     '100%',
                        width:      `${barPct}%`,
                        background: cfg.dot,
                        borderRadius: 'var(--radius-pill)',
                        transition: 'width 0.3s ease',
                    }} />
                </div>

                <span style={{ fontSize: 10, color: 'var(--text-muted)', flexShrink: 0 }}>
                    {barPct}%
                </span>
            </div>

            {/* Spacer for grid alignment */}
            <div />
        </button>
    );
}
