'use client';
// src/app/dashboard/reports/builder/[id]/page.tsx
// Full report builder: structure | branding | preview | export tabs.

import React, { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Save, FileText, Palette, Eye, Download, Monitor, Smartphone, Printer, AlertCircle, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { loadDraft } from '@/features/reports/store';
import { useReportBuilder } from '@/features/reports/hooks/useReportBuilder';
import { SectionSidebar } from '@/features/reports/components/SectionSidebar';
import { BrandingPanel } from '@/features/reports/components/BrandingPanel';
import { AIWriterPanel } from '@/features/reports/components/AIWriterPanel';
import { LivePreview } from '@/features/reports/components/LivePreview';
import { ReportExportPanel } from '@/features/reports/components/ReportExportPanel';
import type { ReportDocument, BuilderTab } from '@/features/reports/types';

// ── Tab config ────────────────────────────────────────────────────────────────

const TABS: { id: BuilderTab; label: string; icon: React.ReactNode }[] = [
    { id: 'structure', label: 'Structure', icon: <FileText size={14} /> },
    { id: 'branding',  label: 'Branding',  icon: <Palette  size={14} /> },
    { id: 'preview',   label: 'Preview',   icon: <Eye      size={14} /> },
    { id: 'export',    label: 'Export',    icon: <Download size={14} /> },
];

// ── Builder inner (needs loaded doc) ──────────────────────────────────────────

function BuilderInner({ initial }: { initial: ReportDocument }) {
    const router = useRouter();

    const {
        doc, activeTab, setActiveTab,
        dirty, saving,
        toggleSection, reorderSections, setSectionContent,
        setBranding, setName,
        setAISummary,
        forceSave,
    } = useReportBuilder(initial);

    const [activeSectionId, setActiveSectionId] = useState<string | null>(
        doc.sections.find(s => s.enabled)?.id ?? null
    );
    const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile' | 'print'>('desktop');

    const sortedEnabledSections = [...doc.sections].filter(s => s.enabled).sort((a, b) => a.order - b.order);

    const activeSection = doc.sections.find(s => s.id === activeSectionId);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', fontFamily: 'var(--font-sans)', overflow: 'hidden' }}>
            {/* Top bar */}
            <div style={{
                display: 'flex', alignItems: 'center', gap: 10,
                height: 52, padding: '0 16px', flexShrink: 0,
                backgroundColor: 'var(--bg-card)', borderBottom: '1px solid var(--border-default)',
            }}>
                <button
                    onClick={() => router.push('/dashboard/reports')}
                    style={{ display: 'flex', alignItems: 'center', gap: 5, height: 30, padding: '0 10px', fontSize: 11, color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                    <ArrowLeft size={12} /> Reports
                </button>

                {/* Editable name */}
                <input
                    value={doc.name}
                    onChange={e => setName(e.target.value)}
                    style={{
                        flex: 1, maxWidth: 360, height: 30, padding: '0 8px', fontSize: 13,
                        fontWeight: 600, backgroundColor: 'transparent', border: '1px solid transparent',
                        borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)',
                        fontFamily: 'var(--font-sans)', outline: 'none', cursor: 'text',
                    }}
                    onFocus={e => { e.target.style.border = '1px solid var(--border-default)'; e.target.style.backgroundColor = 'var(--bg-elevated)'; }}
                    onBlur={e => { e.target.style.border = '1px solid transparent'; e.target.style.backgroundColor = 'transparent'; }}
                />

                {/* Status indicators */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
                    <span style={{ fontSize: 10, color: saving ? 'var(--accent-primary)' : dirty ? 'var(--text-muted)' : 'var(--status-success)', fontWeight: 500 }}>
                        {saving ? 'Saving…' : dirty ? '● Unsaved' : '✓ Saved'}
                    </span>
                    <button
                        onClick={forceSave}
                        disabled={!dirty || saving}
                        style={{ display: 'flex', alignItems: 'center', gap: 5, height: 30, padding: '0 12px', fontSize: 11, fontWeight: 600, color: dirty ? 'white' : 'var(--text-muted)', backgroundColor: dirty ? 'var(--accent-primary)' : 'var(--bg-elevated)', border: `1px solid ${dirty ? 'var(--accent-primary)' : 'var(--border-default)'}`, borderRadius: 'var(--radius-sm)', cursor: dirty ? 'pointer' : 'not-allowed', fontFamily: 'var(--font-sans)', opacity: saving ? 0.6 : 1 }}>
                        <Save size={12} /> Save
                    </button>
                </div>
            </div>

            {/* Tab bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 2, padding: '0 16px', height: 40, flexShrink: 0, backgroundColor: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-subtle)' }}>
                {TABS.map(tab => {
                    const active = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 6, height: 30, padding: '0 12px',
                                fontSize: 11, fontWeight: active ? 600 : 500,
                                color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                backgroundColor: active ? 'var(--accent-subtle)' : 'transparent',
                                border: `1px solid ${active ? 'var(--accent-border)' : 'transparent'}`,
                                borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                                fontFamily: 'var(--font-sans)', transition: 'all 120ms ease',
                            }}>
                            {tab.icon} {tab.label}
                        </button>
                    );
                })}
            </div>

            {/* Body */}
            <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>

                {/* ── Structure tab ────────────────────────────────────────────── */}
                {activeTab === 'structure' && (
                    <>
                        {/* Left: section list */}
                        <div style={{ width: 220, flexShrink: 0, borderRight: '1px solid var(--border-default)', padding: '14px 10px', overflowY: 'auto', backgroundColor: 'var(--bg-card)' }}>
                            <SectionSidebar
                                sections={doc.sections}
                                activeSection={activeSectionId}
                                onSelect={setActiveSectionId}
                                onToggle={toggleSection}
                                onReorder={reorderSections}
                            />
                        </div>

                        {/* Right: section content editor */}
                        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
                            {activeSection ? (
                                <div style={{ maxWidth: 640 }}>
                                    <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 4px', letterSpacing: '-0.01em' }}>
                                        {activeSection.label}
                                    </h2>
                                    <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '0 0 16px' }}>
                                        Customize the content for this section. Leave empty to use auto-generated content.
                                    </p>
                                    <textarea
                                        value={activeSection.content ?? ''}
                                        onChange={e => setSectionContent(activeSection.id, e.target.value)}
                                        placeholder={`Enter ${activeSection.label.toLowerCase()} content…`}
                                        rows={12}
                                        style={{
                                            width: '100%', padding: '12px', fontSize: 12,
                                            fontFamily: 'var(--font-sans)', lineHeight: 1.7,
                                            backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                                            borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)',
                                            outline: 'none', resize: 'vertical', boxSizing: 'border-box',
                                        }}
                                    />

                                    {/* AI writer for text sections */}
                                    {['executive_summary', 'scope', 'methodology', 'assessment_summary', 'recommendations', 'conclusion'].includes(activeSection.id) && (
                                        <div style={{ marginTop: 20, padding: '14px', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)' }}>
                                            <AIWriterPanel
                                                doc={doc}
                                                onResult={summary => {
                                                    setAISummary(summary);
                                                    // Auto-populate matching section
                                                    if (activeSection.id === 'executive_summary' && summary.executive_summary) {
                                                        setSectionContent('executive_summary', summary.executive_summary);
                                                    }
                                                    if (activeSection.id === 'recommendations' && summary.prioritized_recommendations.length) {
                                                        setSectionContent('recommendations', summary.prioritized_recommendations.join('\n'));
                                                    }
                                                }}
                                            />
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60%', gap: 10, textAlign: 'center' }}>
                                    <FileText size={28} color="var(--text-muted)" style={{ opacity: 0.4 }} />
                                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0, fontWeight: 600 }}>Select a section</p>
                                    <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                                        Click a section in the panel to edit its content, or drag to reorder.
                                    </p>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {/* ── Branding tab ─────────────────────────────────────────────── */}
                {activeTab === 'branding' && (
                    <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
                        <div style={{ maxWidth: 560 }}>
                            <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 4px', letterSpacing: '-0.01em' }}>Branding</h2>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '0 0 20px' }}>Configure logos, colors, and document labeling for this report.</p>
                            <BrandingPanel branding={doc.branding} onChange={setBranding} />
                        </div>
                    </div>
                )}

                {/* ── Preview tab ──────────────────────────────────────────────── */}
                {activeTab === 'preview' && (
                    <div style={{ flex: 1, overflowY: 'auto', backgroundColor: 'var(--bg-elevated)' }}>
                        {/* Preview toolbar */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 16px', backgroundColor: 'var(--bg-card)', borderBottom: '1px solid var(--border-subtle)', position: 'sticky', top: 0, zIndex: 10 }}>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', marginRight: 6 }}>Preview mode:</span>
                            {([
                                { mode: 'desktop' as const, icon: <Monitor  size={13} />, label: 'Desktop' },
                                { mode: 'mobile'  as const, icon: <Smartphone size={13} />, label: 'Mobile' },
                                { mode: 'print'   as const, icon: <Printer  size={13} />, label: 'Print' },
                            ]).map(m => (
                                <button key={m.mode} onClick={() => setPreviewMode(m.mode)}
                                    style={{ display: 'flex', alignItems: 'center', gap: 5, height: 28, padding: '0 10px', fontSize: 11, fontWeight: previewMode === m.mode ? 600 : 400, color: previewMode === m.mode ? 'var(--accent-primary)' : 'var(--text-secondary)', backgroundColor: previewMode === m.mode ? 'var(--accent-subtle)' : 'transparent', border: `1px solid ${previewMode === m.mode ? 'var(--accent-border)' : 'transparent'}`, borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                                    {m.icon} {m.label}
                                </button>
                            ))}
                            <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--text-muted)' }}>
                                {sortedEnabledSections.length} section{sortedEnabledSections.length !== 1 ? 's' : ''}
                            </span>
                        </div>
                        <div style={{ padding: '24px 16px' }}>
                            <LivePreview doc={doc} mode={previewMode} />
                        </div>
                    </div>
                )}

                {/* ── Export tab ───────────────────────────────────────────────── */}
                {activeTab === 'export' && (
                    <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
                        <div style={{ maxWidth: 480 }}>
                            <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 4px', letterSpacing: '-0.01em' }}>Export</h2>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '0 0 20px' }}>Generate and download this report in your preferred format.</p>
                            <ReportExportPanel doc={doc} />
                        </div>
                    </div>
                )}
            </div>

            {/* CSS */}
            <style>{`
                textarea::placeholder { color: var(--text-muted); }
                textarea:focus { border-color: var(--accent-border) !important; }
                input::placeholder { color: var(--text-muted); }
            `}</style>
        </div>
    );
}

// ── Not found ─────────────────────────────────────────────────────────────────

function NotFound() {
    const router = useRouter();
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: 14, textAlign: 'center', fontFamily: 'var(--font-sans)' }}>
            <AlertCircle size={32} color="var(--sev-high-text)" />
            <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Report not found</p>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>This report may have been deleted or the URL is invalid.</p>
            <button onClick={() => router.push('/dashboard/reports')}
                style={{ height: 32, padding: '0 16px', fontSize: 12, fontWeight: 600, color: 'white', backgroundColor: 'var(--accent-primary)', border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                Back to Reports
            </button>
        </div>
    );
}

// ── Page loader ───────────────────────────────────────────────────────────────

function BuilderLoader() {
    const params = useParams();
    const id = typeof params.id === 'string' ? params.id : null;
    const [doc, setDoc] = useState<ReportDocument | null | 'loading'>('loading');

    useEffect(() => {
        const loaded = id ? loadDraft(id) : null;
        queueMicrotask(() => setDoc(loaded));
    }, [id]);

    if (doc === 'loading') {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>Loading report…</p>
            </div>
        );
    }
    if (!doc) return <NotFound />;
    return <BuilderInner initial={doc} />;
}

export default function ReportBuilderPage() {
    const { user, hasFeature } = useAuth();
    const router = useRouter();
    const isAdmin = user?.role === 'ADMIN';

    if (!isAdmin && !hasFeature('report_builder')) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', padding: 32, fontFamily: 'var(--font-sans)', textAlign: 'center' }}>
                <div style={{ width: 56, height: 56, borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
                    <Lock size={24} color="var(--text-muted)" />
                </div>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 8px', letterSpacing: '-0.01em' }}>Report Builder — Restricted Access</h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 24px', maxWidth: 380 }}>
                    This feature requires the <code style={{ fontFamily: 'var(--font-mono)', fontSize: 11, padding: '1px 5px', backgroundColor: 'var(--bg-elevated)', borderRadius: 3 }}>report_builder</code> plan. Contact your administrator.
                </p>
                <button onClick={() => router.push('/dashboard/reports')} style={{ height: 36, padding: '0 20px', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                    Back to Reports
                </button>
            </div>
        );
    }

    return (
        <Suspense fallback={
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>Loading…</p>
            </div>
        }>
            <BuilderLoader />
        </Suspense>
    );
}
