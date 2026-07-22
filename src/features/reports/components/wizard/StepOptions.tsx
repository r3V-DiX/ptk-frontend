'use client';
// src/features/reports/components/wizard/StepOptions.tsx
// Step 4 — Report Options: name, AI summary toggle.

import React from 'react';
import { FileText, Sparkles } from 'lucide-react';
import type { WizardState } from '../../hooks/useWizard';
import { getTemplate } from '../../templates';

interface Props {
    state:              WizardState;
    onNameChange:       (name: string) => void;
    onToggleAI:         (v: boolean) => void;
}

export function StepOptions({ state, onNameChange, onToggleAI }: Props) {
    const template = state.templateId ? getTemplate(state.templateId) : null;
    const includedFindings = state.findings.filter(f => f.included);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
                <p style={{ margin: '0 0 4px', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                    Report Options
                </p>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                    Finalise the report settings before generating.
                </p>
            </div>

            {/* Summary row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
                {[
                    { label: 'Source',    value: state.scanTarget ?? 'Not selected' },
                    { label: 'Template',  value: template?.label  ?? 'Not selected' },
                    { label: 'Findings',  value: `${includedFindings.length} selected` },
                ].map(item => (
                    <div key={item.label} style={{ padding: '10px 12px', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)' }}>
                        <p style={{ margin: '0 0 2px', fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>{item.label}</p>
                        <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.value}</p>
                    </div>
                ))}
            </div>

            {/* Report name */}
            <div>
                <label style={{ display: 'block', marginBottom: 6, fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Report Name *
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <FileText size={13} style={{ position: 'absolute', left: 10, color: 'var(--text-muted)', pointerEvents: 'none' }} />
                    <input
                        type="text"
                        value={state.reportName}
                        onChange={e => onNameChange(e.target.value)}
                        placeholder="Enter report name…"
                        style={{ width: '100%', height: 38, padding: '0 12px 0 32px', fontSize: 13, backgroundColor: 'var(--bg-elevated)', border: `1px solid ${state.reportName.trim() ? 'var(--border-default)' : 'var(--sev-high-border)'}`, borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', fontFamily: 'var(--font-sans)', outline: 'none', boxSizing: 'border-box', transition: 'border-color 100ms' }}
                        onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent-primary)'; }}
                        onBlur={e => { e.currentTarget.style.borderColor = state.reportName.trim() ? 'var(--border-default)' : 'var(--sev-high-border)'; }}
                    />
                </div>
                {!state.reportName.trim() && (
                    <p style={{ margin: '4px 0 0', fontSize: 11, color: 'var(--sev-high-text)' }}>Report name is required.</p>
                )}
            </div>

            {/* AI Summary toggle */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, padding: '14px 16px', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ display: 'flex', gap: 10, flex: 1 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Sparkles size={14} color="var(--accent-primary)" />
                    </div>
                    <div>
                        <p style={{ margin: '0 0 2px', fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
                            AI Executive Summary
                        </p>
                        <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                            Automatically generate an AI-written executive summary, business impact analysis, and prioritised recommendations.
                        </p>
                    </div>
                </div>
                <button
                    onClick={() => onToggleAI(!state.includeAISummary)}
                    role="switch"
                    aria-checked={state.includeAISummary}
                    style={{
                        flexShrink: 0, width: 40, height: 22, borderRadius: 'var(--radius-pill)',
                        backgroundColor: state.includeAISummary ? 'var(--accent-primary)' : 'var(--bg-hover)',
                        border: 'none', cursor: 'pointer', position: 'relative', transition: 'background 150ms',
                    }}
                >
                    <span style={{
                        position: 'absolute', top: 3, left: state.includeAISummary ? 20 : 3,
                        width: 16, height: 16, borderRadius: '50%', backgroundColor: 'white',
                        transition: 'left 150ms', boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                    }} />
                </button>
            </div>
        </div>
    );
}
