'use client';
// src/features/reports/components/wizard/StepTemplate.tsx
// Step 3 — Choose a report template.

import React from 'react';
import { CheckCircle } from 'lucide-react';
import type { ReportTemplateId } from '../../types';
import { REPORT_TEMPLATES } from '../../templates';
import type { WizardState } from '../../hooks/useWizard';

interface Props {
    state:      WizardState;
    onSelect:   (id: ReportTemplateId) => void;
}

export function StepTemplate({ state, onSelect }: Props) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
                <p style={{ margin: '0 0 4px', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                    Choose a report template
                </p>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                    Templates define the sections, structure, and audience of your report.
                </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
                {REPORT_TEMPLATES.map(tpl => {
                    const isSelected = state.templateId === tpl.id;
                    return (
                        <button
                            key={tpl.id}
                            onClick={() => onSelect(tpl.id as ReportTemplateId)}
                            style={{
                                position: 'relative', textAlign: 'left', padding: '12px 14px',
                                backgroundColor: isSelected ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
                                border: `1px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                                borderRadius: 'var(--radius-md)', cursor: 'pointer',
                                fontFamily: 'var(--font-sans)',
                                transition: 'border-color 80ms, background 80ms',
                            }}
                            onMouseEnter={e => { if (!isSelected) { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-hover)'; } }}
                            onMouseLeave={e => { if (!isSelected) { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)'; } }}
                        >
                            {isSelected && (
                                <span style={{ position: 'absolute', top: 8, right: 8 }}>
                                    <CheckCircle size={14} color="var(--accent-primary)" />
                                </span>
                            )}
                            <div style={{ fontSize: 20, marginBottom: 6 }}>{tpl.icon}</div>
                            <p style={{ margin: '0 0 3px', fontSize: 12, fontWeight: 700, color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)' }}>
                                {tpl.label}
                            </p>
                            <p style={{ margin: '0 0 6px', fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.4 }}>
                                {tpl.description}
                            </p>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                                <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', padding: '2px 6px', borderRadius: 'var(--radius-pill)', backgroundColor: tpl.bg ?? 'var(--bg-elevated)', border: `1px solid ${tpl.border ?? 'var(--border-default)'}`, color: tpl.color ?? 'var(--text-muted)' }}>
                                    {tpl.audience}
                                </span>
                                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                                    {tpl.sections.length} sections
                                </span>
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
