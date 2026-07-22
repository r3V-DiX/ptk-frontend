'use client';
// src/app/dashboard/reports/studio/[id]/page.tsx
// Report Studio — flagship editing workspace for professional security reports.
// Three-panel layout: Explorer | Section Editor | Inspector

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AlertCircle, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { loadDraft } from '@/features/reports/store';
import { useStudio } from '@/features/reports/hooks/useStudio';
import { StudioTopBar } from '@/features/reports/components/studio/StudioTopBar';
import { ReportExplorer } from '@/features/reports/components/studio/ReportExplorer';
import { SectionEditor } from '@/features/reports/components/studio/SectionEditor';
import { InspectorPanel } from '@/features/reports/components/studio/InspectorPanel';
import { ResizeHandle } from '@/features/reports/components/studio/ResizeHandle';
import { LivePreview } from '@/features/reports/components/LivePreview';
import type { ReportDocument } from '@/features/reports/types';

// ── Studio inner ──────────────────────────────────────────────────────────────

function StudioInner({ initial }: { initial: ReportDocument }) {
    const router = useRouter();
    const [previewOpen, setPreviewOpen] = useState(false);

    const {
        doc,
        saveStatus, dirty,
        activeSectionId, setActiveSectionId,
        activeSection,
        sortedSections,
        enabledSections,
        inspectorTab, setInspectorTab,
        leftPanelOpen, setLeftPanelOpen,
        rightPanelOpen, setRightPanelOpen,
        panelSizes, setPanelWidth,
        outlineVisible, setOutlineVisible,
        toggleSection,
        reorderSections,
        setSectionContent,
        setName,
        setBranding,
        setAISummary,
        forceSave,
        navigateSection,
    } = useStudio(initial);

    // ── Keyboard shortcuts ────────────────────────────────────────────────────

    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                if (dirty) forceSave();
            }
            if ((e.ctrlKey || e.metaKey) && e.key === '\\') {
                e.preventDefault();
                setLeftPanelOpen(p => !p);
            }
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'I') {
                e.preventDefault();
                setRightPanelOpen(p => !p);
            }
            if (e.key === 'Escape' && previewOpen) {
                setPreviewOpen(false);
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [dirty, forceSave, setLeftPanelOpen, setRightPanelOpen, previewOpen]);

    // ── Panel resize handlers ─────────────────────────────────────────────────

    const handleLeftResize = useCallback((delta: number) => {
        setPanelWidth('left', Math.max(200, Math.min(400, panelSizes.left + delta)));
    }, [panelSizes.left, setPanelWidth]);

    const handleRightResize = useCallback((delta: number) => {
        setPanelWidth('right', Math.max(220, Math.min(420, panelSizes.right - delta)));
    }, [panelSizes.right, setPanelWidth]);

    // ── Preview modal ─────────────────────────────────────────────────────────

    if (previewOpen) {
        return (
            <div style={{ position: 'fixed', inset: 0, zIndex: 200, backgroundColor: 'var(--bg-elevated)', display: 'flex', flexDirection: 'column', fontFamily: 'var(--font-sans)' }}>
                <div style={{ height: 48, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8, padding: '0 16px', backgroundColor: 'var(--bg-card)', borderBottom: '1px solid var(--border-default)' }}>
                    <button onClick={() => setPreviewOpen(false)}
                        style={{ display: 'flex', alignItems: 'center', gap: 5, height: 30, padding: '0 12px', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                        ← Back to Studio
                    </button>
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>Preview — {doc.name}</span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', marginLeft: 'auto' }}>Press Esc to close</span>
                </div>
                <div style={{ flex: 1, overflowY: 'auto', padding: '24px 16px' }}>
                    <LivePreview doc={doc} mode="desktop" />
                </div>
            </div>
        );
    }

    return (
        <div style={{
            display: 'flex', flexDirection: 'column', height: '100vh',
            fontFamily: 'var(--font-sans)', overflow: 'hidden',
            backgroundColor: 'var(--bg-primary)',
        }}>
            {/* Top bar */}
            <StudioTopBar
                name={doc.name}
                saveStatus={saveStatus}
                leftPanelOpen={leftPanelOpen}
                rightPanelOpen={rightPanelOpen}
                outlineVisible={outlineVisible}
                onNameChange={setName}
                onBack={() => router.push('/dashboard/reports')}
                onSave={forceSave}
                onPreview={() => setPreviewOpen(true)}
                onExport={() => setInspectorTab('export')}
                onToggleLeft={() => setLeftPanelOpen(p => !p)}
                onToggleRight={() => setRightPanelOpen(p => !p)}
                onToggleOutline={() => setOutlineVisible(p => !p)}
            />

            {/* Three-panel body */}
            <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>

                {/* Left panel — Explorer */}
                {leftPanelOpen && (
                    <>
                        <div style={{
                            width: panelSizes.left, flexShrink: 0,
                            backgroundColor: 'var(--bg-card)',
                            borderRight: '1px solid var(--border-default)',
                            overflow: 'hidden', display: 'flex', flexDirection: 'column',
                        }}>
                            <ReportExplorer
                                sections={sortedSections}
                                activeSectionId={activeSectionId}
                                reportId={doc.id}
                                onSectionSelect={setActiveSectionId}
                                onSectionToggle={toggleSection}
                                onReorder={reorderSections}
                            />
                        </div>
                        <ResizeHandle onResize={handleLeftResize} />
                    </>
                )}

                {/* Center — Section editor */}
                <SectionEditor
                    doc={doc}
                    activeSection={activeSection}
                    enabledSections={enabledSections}
                    onSectionContent={setSectionContent}
                    onAISummary={setAISummary}
                    onNavigate={navigateSection}
                    onOpenInspector={setInspectorTab}
                    outlineVisible={outlineVisible}
                    onOutlineClose={() => setOutlineVisible(false)}
                />

                {/* Right panel — Inspector */}
                {rightPanelOpen && (
                    <>
                        <ResizeHandle onResize={handleRightResize} />
                        <div style={{
                            width: panelSizes.right, flexShrink: 0,
                            backgroundColor: 'var(--bg-card)',
                            borderLeft: '1px solid var(--border-default)',
                            overflow: 'hidden', display: 'flex', flexDirection: 'column',
                        }}>
                            <InspectorPanel
                                doc={doc}
                                activeSection={activeSection}
                                activeTab={inspectorTab}
                                onTabChange={setInspectorTab}
                                onBrandingChange={setBranding}
                            />
                        </div>
                    </>
                )}
            </div>

            {/* Global styles */}
            <style>{`
                textarea::placeholder { color: var(--text-muted); }
                textarea:focus { border-color: var(--accent-border) !important; }
                input::placeholder { color: var(--text-muted); }
                ::-webkit-scrollbar { width: 5px; height: 5px; }
                ::-webkit-scrollbar-track { background: transparent; }
                ::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: 3px; }
                ::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }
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

// ── Loader ────────────────────────────────────────────────────────────────────

function StudioLoader() {
    const params = useParams();
    const id = typeof params.id === 'string' ? params.id : null;
    const [doc, setDoc] = useState<ReportDocument | null | 'loading'>('loading');

    useEffect(() => {
        const loaded = id ? loadDraft(id) : null;
        queueMicrotask(() => setDoc(loaded));
    }, [id]);

    if (doc === 'loading') {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', fontFamily: 'var(--font-sans)' }}>
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading studio…</p>
            </div>
        );
    }
    if (!doc) return <NotFound />;
    return <StudioInner initial={doc} />;
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ReportStudioPage() {
    const { user, hasFeature } = useAuth();
    const router = useRouter();
    const isAdmin = user?.role === 'ADMIN';

    if (!isAdmin && !hasFeature('report_builder')) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', padding: 32, fontFamily: 'var(--font-sans)', textAlign: 'center' }}>
                <div style={{ width: 56, height: 56, borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
                    <Lock size={24} color="var(--text-muted)" />
                </div>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 8px', letterSpacing: '-0.01em' }}>Report Studio — Restricted Access</h2>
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
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', fontFamily: 'var(--font-sans)' }}>
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading…</p>
            </div>
        }>
            <StudioLoader />
        </Suspense>
    );
}
