'use client';
// src/features/reports/hooks/useWizard.ts
// State machine for the 6-step Report Generation Wizard.
// All state lives in memory; no network calls here.

import { useState, useCallback, useMemo } from 'react';
import type { ReportTemplateId, ReportDocument } from '../types';
import { createReport, saveDraft } from '../store';

// ── Step definitions ──────────────────────────────────────────────────────────

export type WizardStep =
    | 'source'       // Step 1 — pick scan / engagement
    | 'findings'     // Step 2 — include / exclude findings
    | 'template'     // Step 3 — choose report template
    | 'options'      // Step 4 — name, branding, sections
    | 'preview'      // Step 5 — live preview
    | 'export';      // Step 6 — export / history

export const WIZARD_STEPS: WizardStep[] = [
    'source', 'findings', 'template', 'options', 'preview', 'export',
];

export const STEP_LABELS: Record<WizardStep, string> = {
    source:   'Select Source',
    findings: 'Choose Findings',
    template: 'Choose Template',
    options:  'Report Options',
    preview:  'Preview',
    export:   'Export',
};

export const STEP_NUMBERS: Record<WizardStep, number> = {
    source:   1,
    findings: 2,
    template: 3,
    options:  4,
    preview:  5,
    export:   6,
};

// ── Finding selection ─────────────────────────────────────────────────────────

export interface WizardFinding {
    id: string;
    title: string;
    severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
    tool: string;
    included: boolean;
}

// ── Wizard state ──────────────────────────────────────────────────────────────

export interface WizardState {
    // Step 1
    scanId: string | null;
    scanTarget: string | null;
    engagementId: string | null;
    sourceType: 'scan' | 'engagement' | null;

    // Step 2
    findings: WizardFinding[];
    severityFilter: 'all' | 'critical' | 'high' | 'medium' | 'low' | 'info';
    findingSearch: string;

    // Step 3
    templateId: ReportTemplateId | null;

    // Step 4
    reportName: string;
    includeAISummary: boolean;
    customSections: string[];

    // Step 5 / 6
    doc: ReportDocument | null;
    generatedAt: string | null;
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useWizard(initialScanId?: string, initialTarget?: string) {
    const [step, setStep] = useState<WizardStep>(WIZARD_STEPS[0]);
    const [state, setState] = useState<WizardState>({
        scanId:         initialScanId ?? null,
        scanTarget:     initialTarget ?? null,
        engagementId:   null,
        sourceType:     initialScanId ? 'scan' : null,
        findings:       [],
        severityFilter: 'all',
        findingSearch:  '',
        templateId:     null,
        reportName:     initialTarget ? `Security Assessment — ${initialTarget}` : '',
        includeAISummary: true,
        customSections: [],
        doc:            null,
        generatedAt:    null,
    });

    const stepIndex = WIZARD_STEPS.indexOf(step);

    // ── Navigation ────────────────────────────────────────────────────────────

    const goNext = useCallback(() => {
        const next = WIZARD_STEPS[stepIndex + 1];
        if (next) setStep(next);
    }, [stepIndex]);

    const goPrev = useCallback(() => {
        const prev = WIZARD_STEPS[stepIndex - 1];
        if (prev) setStep(prev);
    }, [stepIndex]);

    const goTo = useCallback((target: WizardStep) => {
        setStep(target);
    }, []);

    // ── Mutators ──────────────────────────────────────────────────────────────

    const setSource = useCallback((
        scanId: string | null,
        scanTarget: string | null,
        sourceType: 'scan' | 'engagement',
        engagementId?: string | null,
    ) => {
        setState(s => ({
            ...s,
            scanId,
            scanTarget,
            sourceType,
            engagementId: engagementId ?? null,
            reportName: scanTarget ? `Security Assessment — ${scanTarget}` : s.reportName,
        }));
    }, []);

    const setFindings = useCallback((findings: WizardFinding[]) => {
        setState(s => ({ ...s, findings }));
    }, []);

    const toggleFinding = useCallback((id: string) => {
        setState(s => ({
            ...s,
            findings: s.findings.map(f => f.id === id ? { ...f, included: !f.included } : f),
        }));
    }, []);

    const toggleAllFindings = useCallback((included: boolean) => {
        setState(s => ({
            ...s,
            findings: s.findings.map(f => ({ ...f, included })),
        }));
    }, []);

    const setSeverityFilter = useCallback((v: WizardState['severityFilter']) => {
        setState(s => ({ ...s, severityFilter: v }));
    }, []);

    const setFindingSearch = useCallback((v: string) => {
        setState(s => ({ ...s, findingSearch: v }));
    }, []);

    const setTemplateId = useCallback((id: ReportTemplateId) => {
        setState(s => ({ ...s, templateId: id }));
    }, []);

    const setReportName = useCallback((name: string) => {
        setState(s => ({ ...s, reportName: name }));
    }, []);

    const setIncludeAISummary = useCallback((v: boolean) => {
        setState(s => ({ ...s, includeAISummary: v }));
    }, []);

    // ── Build doc ─────────────────────────────────────────────────────────────

    const buildDoc = useCallback((): ReportDocument => {
        const { scanId, engagementId, templateId, reportName } = state;
        const id = templateId ?? 'technical';
        const doc = createReport(reportName || 'Untitled Report', id, {
            scanIds:       scanId ? [scanId] : [],
            engagementId:  engagementId,
        });
        setState(s => ({ ...s, doc, generatedAt: new Date().toISOString() }));
        return doc;
    }, [state]);

    const setDoc = useCallback((doc: ReportDocument) => {
        setState(s => ({ ...s, doc }));
        saveDraft(doc);
    }, []);

    // ── Derived ───────────────────────────────────────────────────────────────

    const filteredFindings = useMemo(() => {
        let list = state.findings;
        if (state.severityFilter !== 'all') {
            list = list.filter(f => f.severity === state.severityFilter);
        }
        if (state.findingSearch.trim()) {
            const q = state.findingSearch.toLowerCase();
            list = list.filter(f =>
                f.title.toLowerCase().includes(q) || f.tool.toLowerCase().includes(q),
            );
        }
        return list;
    }, [state.findings, state.severityFilter, state.findingSearch]);

    const includedCount = useMemo(
        () => state.findings.filter(f => f.included).length,
        [state.findings],
    );

    // ── Step validation ───────────────────────────────────────────────────────

    const canProceed = useMemo((): boolean => {
        switch (step) {
            case 'source':   return !!state.scanId || !!state.engagementId;
            case 'findings': return includedCount > 0;
            case 'template': return !!state.templateId;
            case 'options':  return state.reportName.trim().length > 0;
            case 'preview':  return true;
            case 'export':   return true;
            default:         return false;
        }
    }, [step, state.scanId, state.engagementId, includedCount, state.templateId, state.reportName]);

    return {
        step, stepIndex, totalSteps: WIZARD_STEPS.length,
        state, filteredFindings, includedCount, canProceed,
        goNext, goPrev, goTo,
        setSource, setFindings, toggleFinding, toggleAllFindings,
        setSeverityFilter, setFindingSearch,
        setTemplateId, setReportName, setIncludeAISummary,
        buildDoc, setDoc,
    };
}
