'use client';
// src/components/findings/FindingsRow.tsx
// Single finding row in the table. No action buttons — click row opens drawer.

import React from 'react';
import type { Finding } from '@/lib/types/index';
import { formatDate } from '@/features/findings/services/findings.service';
import { sevCfg, statusCfg } from './findings-shared';
import { getToolDisplayName } from '@/lib/config/tools';

interface Props {
    finding:    Finding;
    isSelected: boolean;
    cols:       string;  // grid-template-columns value
    onClick:    () => void;
}

export default function FindingsRow({ finding, isSelected, cols, onClick }: Props) {
    const sev      = sevCfg(finding.severity);
    const st       = statusCfg(finding.status);
    const target   = finding.scan_info?.target || finding.target || '—';
    const tool     = finding.tool ? getToolDisplayName(finding.tool) : '—';
    const firstSeen = formatDate(finding.first_seen || finding.created_at);

    return (
        <div
            onClick={onClick}
            className={`findings-row${isSelected ? ' findings-row--active' : ''}`}
            style={{
                display:             'grid',
                gridTemplateColumns: cols,
                padding:             '0 24px',
                height:              40,
                alignItems:          'center',
                borderBottom:        '1px solid var(--border-subtle)',
                cursor:              'pointer',
                position:            'relative',
                transition:          'background var(--transition-fast)',
                background:          isSelected ? 'var(--accent-subtle)' : 'transparent',
                gap:                 12,
            }}
        >
            {/* Left accent bar — always visible for critical/high; hover-only for others */}
            <div
                className="findings-row-accent"
                style={{
                    position:   'absolute',
                    left:       0,
                    top:        0,
                    height:     '100%',
                    width:      3,
                    background: isSelected ? 'var(--accent-primary)' : sev.dot,
                    opacity:    isSelected || finding.severity === 'critical' || finding.severity === 'high' ? 1 : 0,
                    transition: 'opacity var(--transition-fast)',
                }}
            />

            {/* Col 1 — severity dot */}
            <span style={{
                width:           8,
                height:          8,
                borderRadius:    '50%',
                backgroundColor: sev.dot,
                display:         'block',
                flexShrink:      0,
                margin:          '0 auto',
            }} />

            {/* Col 2 — title + optional description */}
            <div style={{ minWidth: 0 }}>
                <p style={{
                    fontSize:     13,
                    fontWeight:   500,
                    color:        'var(--text-primary)',
                    margin:       0,
                    overflow:     'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace:   'nowrap',
                    lineHeight:   1.3,
                }}>
                    {finding.title}
                </p>
                {finding.description && (
                    <p style={{
                        fontSize:     11,
                        color:        'var(--text-muted)',
                        margin:       '2px 0 0',
                        overflow:     'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace:   'nowrap',
                        lineHeight:   1.3,
                    }}>
                        {finding.description}
                    </p>
                )}
            </div>

            {/* Col 3 — target (mono) */}
            <span style={{
                fontSize:     12,
                fontFamily:   'var(--font-mono)',
                color:        'var(--text-secondary)',
                overflow:     'hidden',
                textOverflow: 'ellipsis',
                whiteSpace:   'nowrap',
            }} title={target}>
                {target}
            </span>

            {/* Col 4 — tool badge */}
            <span style={{
                display:         'inline-block',
                fontSize:        11,
                fontFamily:      'var(--font-mono)',
                backgroundColor: 'var(--bg-elevated)',
                border:          '1px solid var(--border-default)',
                color:           'var(--text-muted)',
                padding:         '1px 6px',
                borderRadius:    'var(--radius-sm)',
                overflow:        'hidden',
                textOverflow:    'ellipsis',
                whiteSpace:      'nowrap',
                maxWidth:        '100%',
            }}>
                {tool}
            </span>

            {/* Col 5 — severity: text-only colored label */}
            <span style={{
                fontSize:    12,
                fontWeight:  600,
                color:       sev.color,
                whiteSpace:  'nowrap',
                overflow:    'hidden',
                textOverflow: 'ellipsis',
            }}>
                {sev.label}
            </span>

            {/* Col 6 — status pill */}
            <span style={{
                display:         'inline-block',
                fontSize:        10,
                fontWeight:      600,
                padding:         '2px 7px',
                borderRadius:    3,
                color:           st.color,
                backgroundColor: st.label === 'Open' ? 'transparent' : st.bg,
                border:          `1px solid ${st.border}`,
                whiteSpace:      'nowrap',
                overflow:        'hidden',
                textOverflow:    'ellipsis',
            }}>
                {st.label}
            </span>

            {/* Col 7 — first seen */}
            <span style={{
                fontSize:     12,
                color:        'var(--text-muted)',
                whiteSpace:   'nowrap',
                overflow:     'hidden',
                textOverflow: 'ellipsis',
            }}>
                {firstSeen}
            </span>
        </div>
    );
}
