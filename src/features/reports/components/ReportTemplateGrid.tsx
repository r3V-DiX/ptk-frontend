'use client';
// src/features/reports/components/ReportTemplateGrid.tsx
// Template picker displayed when creating a new report.

import React, { useState } from 'react';
import { REPORT_TEMPLATES } from '../templates';
import type { ReportTemplateId } from '../types';

interface Props {
    selected:   ReportTemplateId | null;
    onSelect:   (id: ReportTemplateId) => void;
}

export function ReportTemplateGrid({ selected, onSelect }: Props) {
    const [hovered, setHovered] = useState<ReportTemplateId | null>(null);

    return (
        <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gap: 10,
        }}>
            {REPORT_TEMPLATES.map(tpl => {
                const active = selected === tpl.id;
                const hover  = hovered === tpl.id;
                return (
                    <button
                        key={tpl.id}
                        onClick={() => onSelect(tpl.id)}
                        onMouseEnter={() => setHovered(tpl.id)}
                        onMouseLeave={() => setHovered(null)}
                        style={{
                            display:       'flex',
                            flexDirection: 'column',
                            alignItems:    'flex-start',
                            gap:           8,
                            padding:       '14px 14px 12px',
                            border:        `1.5px solid ${active ? tpl.color : hover ? tpl.border : 'var(--border-default)'}`,
                            borderRadius:  'var(--radius-md)',
                            backgroundColor: active ? tpl.bg : hover ? 'var(--bg-elevated)' : 'var(--bg-card)',
                            cursor:        'pointer',
                            textAlign:     'left',
                            transition:    'all 150ms ease',
                            fontFamily:    'var(--font-sans)',
                            outline:       active ? `2px solid ${tpl.color}30` : 'none',
                            outlineOffset: 2,
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                            <span style={{ fontSize: 20 }}>{tpl.icon}</span>
                            {active && (
                                <span style={{
                                    fontSize: 9, fontWeight: 700, textTransform: 'uppercase',
                                    letterSpacing: '0.06em', color: tpl.color,
                                    padding: '2px 6px', borderRadius: 'var(--radius-pill)',
                                    backgroundColor: tpl.bg, border: `1px solid ${tpl.border}`,
                                }}>Selected</span>
                            )}
                        </div>
                        <div>
                            <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: active ? tpl.color : 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                                {tpl.label}
                            </p>
                            <p style={{ margin: '3px 0 0', fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                                {tpl.description}
                            </p>
                        </div>
                        <div style={{
                            fontSize: 9, fontWeight: 600, color: tpl.color,
                            padding: '2px 7px', borderRadius: 'var(--radius-pill)',
                            backgroundColor: tpl.bg, border: `1px solid ${tpl.border}`,
                        }}>
                            {tpl.audience}
                        </div>
                        <div style={{ fontSize: 9, color: 'var(--text-muted)' }}>
                            {tpl.sections.length} sections
                        </div>
                    </button>
                );
            })}
        </div>
    );
}
