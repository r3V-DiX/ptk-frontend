'use client';
// src/components/findings/FindingsGroupHeader.tsx
// Sticky severity-group divider: dot + label + count + proportional bar + %.
// No toggle — all groups are always visible.

import React from 'react';
import { SEV_CFG } from './findings-shared';
import type { SevKey } from './findings-shared';

interface Props {
    severity:   SevKey;
    count:      number;
    totalCount: number;
}

export default function FindingsGroupHeader({ severity, count, totalCount }: Props) {
    const cfg    = SEV_CFG[severity];
    const barPct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;

    return (
        <div style={{
            display:      'flex',
            alignItems:   'center',
            gap:          10,
            height:       32,
            padding:      '0 24px',
            background:   'var(--bg-elevated)',
            borderTop:    '1px solid var(--border-subtle)',
            borderBottom: '1px solid var(--border-subtle)',
            position:     'sticky',
            top:          36,
            zIndex:       8,
        }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: cfg.color, textTransform: 'uppercase', letterSpacing: '0.07em', flexShrink: 0 }}>
                {cfg.label}
            </span>
            <span style={{ fontSize: 10, fontWeight: 600, padding: '1px 6px', borderRadius: 'var(--radius-pill)', background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`, flexShrink: 0 }}>
                {count}
            </span>

            {/* Proportional bar */}
            <div style={{ flex: 1, height: 3, borderRadius: 'var(--radius-pill)', background: 'var(--bg-card)', overflow: 'hidden', maxWidth: 160 }}>
                <div style={{ height: '100%', width: `${barPct}%`, background: cfg.dot, borderRadius: 'var(--radius-pill)', transition: 'width 0.4s ease' }} />
            </div>

            <span style={{ fontSize: 10, color: 'var(--text-muted)', flexShrink: 0 }}>
                {barPct}%
            </span>
        </div>
    );
}
