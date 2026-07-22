'use client';
// src/features/reports/components/studio/SectionEditor.tsx
// Center panel — section editing workspace with outline navigation overlay.

import React, { useRef, useEffect, useCallback, memo } from 'react';
import {
    FileText, ChevronLeft, ChevronRight, Sparkles,
    Hash, X, AlignLeft,
} from 'lucide-react';
import type { ReportDocument, ReportSection } from '../../types';
import type { InspectorTab } from '../../hooks/useStudio';
import { AIWriterPanel } from '../AIWriterPanel';

// ── Section card ──────────────────────────────────────────────────────────────

const SECTION_DESCRIPTIONS: Partial<Record<string, string>> = {
    cover:              'Title page with organization branding and report metadata.',
    executive_summary:  'High-level summary for executive and board audiences.',
    scope:              'Defines the scope, boundaries and objectives of the assessment.',
    methodology:        'Testing methodology, tools used, and approach taken.',
    assessment_summary: 'Consolidated findings overview with risk scoring.',
    risk_overview:      'Risk distribution charts and severity breakdown.',
    asset_summary:      'Inventory of assessed assets and targets.',
    threat_exposure:    'Identified threats, attack surfaces, and exposure metrics.',
    findings:           'Detailed vulnerability listings with evidence and CVSS scores.',
    evidence:           'Screenshots, logs, and raw evidence supporting findings.',
    compliance_mapping: 'Mapping of findings to compliance frameworks (SOC2, ISO27001, etc.).',
    recommendations:    'Prioritized remediation guidance and action items.',
    conclusion:         'Final assessment outcome and next steps.',
    appendix:           'Supplementary material, references, and methodology notes.',
};

const AI_ENABLED_SECTIONS = new Set([
    'executive_summary', 'scope', 'methodology', 'assessment_summary', 'recommendations', 'conclusion',
]);

interface SectionEditorProps {
    doc: ReportDocument;
    activeSection: ReportSection | null;
    enabledSections: ReportSection[];
    onSectionContent: (id: string, content: string) => void;
    onAISummary: (summary: import('../../types').ReportAISummary) => void;
    onNavigate: (dir: 'prev' | 'next') => void;
    onOpenInspector: (tab: InspectorTab) => void;
    outlineVisible: boolean;
    onOutlineClose: () => void;
}

export const SectionEditor = memo(function SectionEditor({
    doc, activeSection, enabledSections,
    onSectionContent, onAISummary, onNavigate,
    onOpenInspector, outlineVisible, onOutlineClose,
}: SectionEditorProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const activeSectionId = activeSection?.id;
    // Focus textarea when section changes
    useEffect(() => {
        if (activeSection && textareaRef.current) {
            textareaRef.current.focus();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeSectionId]);

    const currentIdx = activeSection
        ? enabledSections.findIndex(s => s.id === activeSection.id)
        : -1;

    const hasPrev = currentIdx > 0;
    const hasNext = currentIdx < enabledSections.length - 1;

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Tab' && e.altKey) {
            e.preventDefault();
            onNavigate(e.shiftKey ? 'prev' : 'next');
        }
    }, [onNavigate]);

    return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>

            {/* Outline overlay */}
            {outlineVisible && (
                <OutlinePanel
                    sections={doc.sections}
                    activeId={activeSection?.id ?? null}
                    onClose={onOutlineClose}
                />
            )}

            {/* Section nav bar */}
            <div style={{
                height: 40, flexShrink: 0,
                display: 'flex', alignItems: 'center', gap: 8, padding: '0 16px',
                borderBottom: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-card)',
                fontFamily: 'var(--font-sans)',
            }}>
                <button
                    onClick={() => onNavigate('prev')}
                    disabled={!hasPrev}
                    title="Previous section (Alt+Shift+Tab)"
                    style={{ ...navBtn, opacity: hasPrev ? 1 : 0.3, cursor: hasPrev ? 'pointer' : 'not-allowed' }}
                >
                    <ChevronLeft size={13} />
                </button>

                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    {activeSection ? (
                        <>
                            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {activeSection.label}
                            </span>
                            <span style={{ fontSize: 10, color: 'var(--text-muted)', flexShrink: 0 }}>
                                {currentIdx + 1} / {enabledSections.length}
                            </span>
                        </>
                    ) : (
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>No section selected</span>
                    )}
                </div>

                <button
                    onClick={() => onNavigate('next')}
                    disabled={!hasNext}
                    title="Next section (Alt+Tab)"
                    style={{ ...navBtn, opacity: hasNext ? 1 : 0.3, cursor: hasNext ? 'pointer' : 'not-allowed' }}
                >
                    <ChevronRight size={13} />
                </button>
            </div>

            {/* Editor body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px', backgroundColor: 'var(--bg-primary)' }}>
                {activeSection ? (
                    <div style={{ maxWidth: 720, margin: '0 auto' }}>
                        {/* Section header */}
                        <div style={{ marginBottom: 20 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                                <div style={{
                                    width: 28, height: 28, borderRadius: 'var(--radius-sm)',
                                    backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                }}>
                                    <Hash size={13} color="var(--accent-primary)" />
                                </div>
                                <h2 style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                                    {activeSection.label}
                                </h2>
                            </div>
                            {SECTION_DESCRIPTIONS[activeSection.id] && (
                                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 0 36px', lineHeight: 1.5 }}>
                                    {SECTION_DESCRIPTIONS[activeSection.id]}
                                </p>
                            )}
                        </div>

                        {/* Content editor */}
                        <div style={{
                            backgroundColor: 'var(--bg-card)',
                            border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-md)',
                            overflow: 'hidden',
                            marginBottom: 16,
                        }}>
                            {/* Editor toolbar */}
                            <div style={{
                                display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px',
                                borderBottom: '1px solid var(--border-subtle)',
                                backgroundColor: 'var(--bg-elevated)',
                            }}>
                                <AlignLeft size={12} style={{ color: 'var(--text-muted)' }} />
                                <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Content</span>
                                <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-muted)' }}>
                                    {(activeSection.content ?? '').length} chars
                                </span>
                                {activeSection.content && (
                                    <button
                                        onClick={() => onSectionContent(activeSection.id, '')}
                                        title="Clear content"
                                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2, display: 'flex', alignItems: 'center' }}
                                    >
                                        <X size={11} />
                                    </button>
                                )}
                            </div>
                            <textarea
                                ref={textareaRef}
                                value={activeSection.content ?? ''}
                                onChange={e => onSectionContent(activeSection.id, e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder={`Enter ${activeSection.label.toLowerCase()} content… Leave empty to use auto-generated content.`}
                                rows={14}
                                style={{
                                    width: '100%', padding: '14px 16px', fontSize: 13,
                                    fontFamily: 'var(--font-sans)', lineHeight: 1.75,
                                    backgroundColor: 'transparent',
                                    border: 'none', outline: 'none',
                                    color: 'var(--text-primary)',
                                    resize: 'vertical', boxSizing: 'border-box',
                                    display: 'block', minHeight: 200,
                                }}
                            />
                        </div>

                        {/* AI Writer */}
                        {AI_ENABLED_SECTIONS.has(activeSection.id) && (
                            <div style={{
                                padding: 16,
                                backgroundColor: 'var(--bg-card)',
                                border: '1px solid var(--border-default)',
                                borderRadius: 'var(--radius-md)',
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                                    <Sparkles size={13} color="var(--accent-primary)" />
                                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                                        AI Writer
                                    </span>
                                </div>
                                <AIWriterPanel
                                    doc={doc}
                                    onResult={summary => {
                                        onAISummary(summary);
                                        if (activeSection.id === 'executive_summary' && summary.executive_summary)
                                            onSectionContent('executive_summary', summary.executive_summary);
                                        if (activeSection.id === 'recommendations' && summary.prioritized_recommendations.length)
                                            onSectionContent('recommendations', summary.prioritized_recommendations.join('\n'));
                                    }}
                                />
                            </div>
                        )}

                        {/* Keyboard hint */}
                        <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 12, textAlign: 'center' }}>
                            Alt+Tab / Alt+Shift+Tab to navigate sections
                        </p>
                    </div>
                ) : (
                    <EmptyState onOpenInspector={onOpenInspector} />
                )}
            </div>
        </div>
    );
});

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState({ onOpenInspector }: { onOpenInspector: (tab: InspectorTab) => void }) {
    return (
        <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', height: '60%', gap: 14, textAlign: 'center',
            padding: '0 24px',
        }}>
            <div style={{
                width: 52, height: 52, borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
                <FileText size={22} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
            </div>
            <div>
                <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px', letterSpacing: '-0.01em' }}>
                    Select a section
                </p>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0, lineHeight: 1.6, maxWidth: 280 }}>
                    Choose a section from the explorer to start editing, or use the Inspector to configure report properties.
                </p>
            </div>
            <button
                onClick={() => onOpenInspector('properties')}
                style={{ display: 'flex', alignItems: 'center', gap: 6, height: 32, padding: '0 16px', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
            >
                Open Inspector
            </button>
        </div>
    );
}

// ── Outline panel ─────────────────────────────────────────────────────────────

function OutlinePanel({ sections, activeId, onClose }: {
    sections: ReportSection[];
    activeId: string | null;
    onClose: () => void;
}) {
    const sorted = [...sections].filter(s => s.enabled).sort((a, b) => a.order - b.order);

    return (
        <div style={{
            position: 'absolute', top: 40, left: 0, bottom: 0, width: 220,
            zIndex: 50, backgroundColor: 'var(--bg-card)',
            borderRight: '1px solid var(--border-default)',
            display: 'flex', flexDirection: 'column',
            boxShadow: '4px 0 16px rgba(0,0,0,0.15)',
        }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', borderBottom: '1px solid var(--border-subtle)' }}>
                <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>Outline</span>
                <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2, display: 'flex', alignItems: 'center' }}>
                    <X size={13} />
                </button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '6px 8px' }}>
                {sorted.map((s, idx) => (
                    <div key={s.id} style={{
                        display: 'flex', alignItems: 'center', gap: 7, padding: '6px 8px',
                        borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                        backgroundColor: s.id === activeId ? 'var(--accent-subtle)' : 'transparent',
                        border: `1px solid ${s.id === activeId ? 'var(--accent-border)' : 'transparent'}`,
                        transition: 'all 100ms',
                    }}>
                        <span style={{ fontSize: 9, fontWeight: 700, color: s.id === activeId ? 'var(--accent-primary)' : 'var(--text-muted)', width: 16, flexShrink: 0, fontFamily: 'var(--font-mono)' }}>
                            {idx + 1}
                        </span>
                        <span style={{ fontSize: 11, fontWeight: s.id === activeId ? 600 : 400, color: s.id === activeId ? 'var(--accent-primary)' : 'var(--text-secondary)' }}>
                            {s.label}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

const navBtn: React.CSSProperties = {
    width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'none', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
    cursor: 'pointer', color: 'var(--text-muted)', flexShrink: 0, transition: 'all 100ms',
    fontFamily: 'var(--font-sans)',
};
