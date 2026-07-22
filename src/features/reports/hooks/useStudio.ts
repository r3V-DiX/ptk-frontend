'use client';
// src/features/reports/hooks/useStudio.ts
// State manager for the Report Studio — extends useReportBuilder with
// resizable panel sizes, outline navigation, and inspector context.

import { useState, useCallback, useEffect, useRef } from 'react';
import type { ReportDocument, ReportSection, ReportBranding, ReportAISummary } from '../types';
import { saveDraft } from '../store';

// ── Panel sizes ───────────────────────────────────────────────────────────────

const PANEL_STORAGE_KEY = 'ptk_studio_panels_v1';
const AUTO_SAVE_MS = 1200;

export type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'idle';
export type InspectorTab = 'properties' | 'branding' | 'export' | 'versions' | 'validation';

interface PanelSizes {
    left: number;   // px
    right: number;  // px
}

function loadPanelSizes(): PanelSizes {
    if (typeof window === 'undefined') return { left: 260, right: 280 };
    try {
        const raw = localStorage.getItem(PANEL_STORAGE_KEY);
        if (raw) return JSON.parse(raw) as PanelSizes;
    } catch { /* noop */ }
    return { left: 260, right: 280 };
}

function savePanelSizes(sizes: PanelSizes): void {
    if (typeof window === 'undefined') return;
    try { localStorage.setItem(PANEL_STORAGE_KEY, JSON.stringify(sizes)); } catch { /* noop */ }
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useStudio(initial: ReportDocument) {
    const [doc,           setDoc]           = useState<ReportDocument>(initial);
    const [saveStatus,    setSaveStatus]    = useState<SaveStatus>('idle');
    const [activeSectionId, setActiveSectionId] = useState<string | null>(
        () => initial.sections.find(s => s.enabled)?.id ?? null
    );
    const [inspectorTab,  setInspectorTab]  = useState<InspectorTab>('properties');
    const [leftPanelOpen, setLeftPanelOpen] = useState(true);
    const [rightPanelOpen, setRightPanelOpen] = useState(true);
    const [panelSizes,    setPanelSizes]    = useState<PanelSizes>(loadPanelSizes);
    const [outlineVisible, setOutlineVisible] = useState(false);
    const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // ── Auto-save ─────────────────────────────────────────────────────────────

    const dirty = saveStatus === 'unsaved';

    useEffect(() => {
        if (saveStatus !== 'unsaved') return;
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => {
            setSaveStatus('saving');
            saveDraft(doc);
            setTimeout(() => setSaveStatus('saved'), 350);
        }, AUTO_SAVE_MS);
        return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
    }, [doc, saveStatus]);

    const mutate = useCallback((updater: (d: ReportDocument) => ReportDocument) => {
        setDoc(prev => updater(prev));
        setSaveStatus('unsaved');
    }, []);

    // ── Sections ──────────────────────────────────────────────────────────────

    const toggleSection = useCallback((id: string) => {
        mutate(d => ({
            ...d,
            sections: d.sections.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s),
        }));
    }, [mutate]);

    const reorderSections = useCallback((sections: ReportSection[]) => {
        mutate(d => ({ ...d, sections: sections.map((s, i) => ({ ...s, order: i })) }));
    }, [mutate]);

    const setSectionContent = useCallback((id: string, content: string) => {
        mutate(d => ({
            ...d,
            sections: d.sections.map(s => s.id === id ? { ...s, content } : s),
        }));
    }, [mutate]);

    // ── Metadata ──────────────────────────────────────────────────────────────

    const setName = useCallback((name: string) => {
        mutate(d => ({ ...d, name }));
    }, [mutate]);

    const setBranding = useCallback((patch: Partial<ReportBranding>) => {
        mutate(d => ({ ...d, branding: { ...d.branding, ...patch } }));
    }, [mutate]);

    const setAISummary = useCallback((ai_summary: ReportAISummary | null) => {
        mutate(d => ({ ...d, ai_summary, status: ai_summary ? 'in_progress' : d.status }));
    }, [mutate]);

    // ── Manual save ───────────────────────────────────────────────────────────

    const forceSave = useCallback(() => {
        if (saveTimer.current) clearTimeout(saveTimer.current);
        setSaveStatus('saving');
        saveDraft(doc);
        setTimeout(() => setSaveStatus('saved'), 350);
    }, [doc]);

    // ── Panel sizes ───────────────────────────────────────────────────────────

    const setPanelWidth = useCallback((panel: 'left' | 'right', width: number) => {
        setPanelSizes(prev => {
            const next = { ...prev, [panel]: width };
            savePanelSizes(next);
            return next;
        });
    }, []);

    // ── Derived ───────────────────────────────────────────────────────────────

    const sortedSections = [...doc.sections].sort((a, b) => a.order - b.order);
    const enabledSections = sortedSections.filter(s => s.enabled);
    const activeSection = doc.sections.find(s => s.id === activeSectionId) ?? null;

    const navigateSection = useCallback((direction: 'prev' | 'next') => {
        if (!activeSectionId) {
            setActiveSectionId(enabledSections[0]?.id ?? null);
            return;
        }
        const idx = enabledSections.findIndex(s => s.id === activeSectionId);
        if (direction === 'next' && idx < enabledSections.length - 1) {
            setActiveSectionId(enabledSections[idx + 1].id);
        } else if (direction === 'prev' && idx > 0) {
            setActiveSectionId(enabledSections[idx - 1].id);
        }
    }, [activeSectionId, enabledSections]);

    return {
        doc,
        saveStatus,
        dirty,
        activeSectionId,    setActiveSectionId,
        activeSection,
        sortedSections,
        enabledSections,
        inspectorTab,       setInspectorTab,
        leftPanelOpen,      setLeftPanelOpen,
        rightPanelOpen,     setRightPanelOpen,
        panelSizes,         setPanelWidth,
        outlineVisible,     setOutlineVisible,
        toggleSection,
        reorderSections,
        setSectionContent,
        setName,
        setBranding,
        setAISummary,
        forceSave,
        navigateSection,
    };
}
