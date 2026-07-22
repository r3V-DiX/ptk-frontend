'use client';
// src/features/reports/hooks/useReportBuilder.ts
// Central state manager for the report builder.

import { useState, useCallback, useEffect, useRef } from 'react';
import type { ReportDocument, ReportSection, ReportBranding, BuilderTab, ReportAISummary } from '../types';
import { saveDraft } from '../store';

const AUTO_SAVE_DEBOUNCE = 1200; // ms

export function useReportBuilder(initial: ReportDocument) {
    const [doc,         setDoc]         = useState<ReportDocument>(initial);
    const [activeTab,   setActiveTab]   = useState<BuilderTab>('structure');
    const [dirty,       setDirty]       = useState(false);
    const [saving,      setSaving]      = useState(false);
    const [generating,  setGenerating]  = useState(false);
    const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // ── Auto-save on change ───────────────────────────────────────────────────
    useEffect(() => {
        if (!dirty) return;
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => {
            setSaving(true);
            saveDraft(doc);
            setTimeout(() => setSaving(false), 400);
            setDirty(false);
        }, AUTO_SAVE_DEBOUNCE);
        return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
    }, [doc, dirty]);

    const mutate = useCallback((updater: (d: ReportDocument) => ReportDocument) => {
        setDoc(prev => updater(prev));
        setDirty(true);
    }, []);

    // ── Section operations ────────────────────────────────────────────────────

    const toggleSection = useCallback((id: string) => {
        mutate(d => ({
            ...d,
            sections: d.sections.map(s =>
                s.id === id ? { ...s, enabled: !s.enabled } : s
            ),
        }));
    }, [mutate]);

    const reorderSections = useCallback((sections: ReportSection[]) => {
        mutate(d => ({
            ...d,
            sections: sections.map((s, i) => ({ ...s, order: i })),
        }));
    }, [mutate]);

    const setSectionContent = useCallback((id: string, content: string) => {
        mutate(d => ({
            ...d,
            sections: d.sections.map(s =>
                s.id === id ? { ...s, content } : s
            ),
        }));
    }, [mutate]);

    // ── Branding ──────────────────────────────────────────────────────────────

    const setBranding = useCallback((patch: Partial<ReportBranding>) => {
        mutate(d => ({ ...d, branding: { ...d.branding, ...patch } }));
    }, [mutate]);

    // ── Metadata ──────────────────────────────────────────────────────────────

    const setName = useCallback((name: string) => {
        mutate(d => ({ ...d, name }));
    }, [mutate]);

    const setScanIds = useCallback((scan_ids: string[]) => {
        mutate(d => ({ ...d, scan_ids }));
    }, [mutate]);

    const setTargetIds = useCallback((target_ids: string[]) => {
        mutate(d => ({ ...d, target_ids }));
    }, [mutate]);

    // ── AI summary ────────────────────────────────────────────────────────────

    const setAISummary = useCallback((ai_summary: ReportAISummary | null) => {
        mutate(d => ({ ...d, ai_summary, status: ai_summary ? 'in_progress' : d.status }));
        setGenerating(false);
    }, [mutate]);

    // ── Manual save ───────────────────────────────────────────────────────────

    const forceSave = useCallback(() => {
        if (saveTimer.current) clearTimeout(saveTimer.current);
        setSaving(true);
        saveDraft(doc);
        setTimeout(() => setSaving(false), 400);
        setDirty(false);
    }, [doc]);

    return {
        doc,
        activeTab,   setActiveTab,
        dirty,
        saving,
        generating,  setGenerating,
        toggleSection,
        reorderSections,
        setSectionContent,
        setBranding,
        setName,
        setScanIds,
        setTargetIds,
        setAISummary,
        forceSave,
    };
}
