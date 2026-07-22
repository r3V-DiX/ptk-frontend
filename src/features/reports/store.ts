// src/features/reports/store.ts
// localStorage persistence for the report builder.
// No network calls — all state lives in the browser until export.

import type { ReportDocument, ReportTemplateId, ReportBranding } from './types';
import { DEFAULT_BRANDING } from './types';
import { templateToSections, getTemplate } from './templates';

const STORAGE_KEY = 'ptk_report_drafts_v1';

function generateId(): string {
    return `rpt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function nowIso(): string {
    return new Date().toISOString();
}

// ── Persistence ───────────────────────────────────────────────────────────────

export function loadAllDrafts(): ReportDocument[] {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        return JSON.parse(raw) as ReportDocument[];
    } catch {
        return [];
    }
}

export function saveDraft(doc: ReportDocument): void {
    const all = loadAllDrafts().filter(d => d.id !== doc.id);
    all.unshift({ ...doc, updated_at: nowIso() });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all.slice(0, 50)));
}

export function deleteDraft(id: string): void {
    const all = loadAllDrafts().filter(d => d.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

export function loadDraft(id: string): ReportDocument | null {
    return loadAllDrafts().find(d => d.id === id) ?? null;
}

// ── Factory ───────────────────────────────────────────────────────────────────

export function createReport(
    name: string,
    templateId: ReportTemplateId,
    opts?: { scanIds?: string[]; targetIds?: string[]; engagementId?: string | null },
): ReportDocument {
    const tpl = getTemplate(templateId);
    const doc: ReportDocument = {
        id:            generateId(),
        name,
        template_id:   templateId,
        status:        'draft',
        sections:      templateToSections(templateId),
        branding:      {
            ...DEFAULT_BRANDING,
            header_text: `${tpl.label} — ${name}`,
        },
        scan_ids:      opts?.scanIds      ?? [],
        target_ids:    opts?.targetIds    ?? [],
        engagement_id: opts?.engagementId ?? null,
        ai_summary:    null,
        created_at:    nowIso(),
        updated_at:    nowIso(),
        generated_at:  null,
        generated_by:  'me',
    };
    saveDraft(doc);
    return doc;
}

// ── Branding shortcut ─────────────────────────────────────────────────────────

export function updateBranding(doc: ReportDocument, patch: Partial<ReportBranding>): ReportDocument {
    return { ...doc, branding: { ...doc.branding, ...patch } };
}
