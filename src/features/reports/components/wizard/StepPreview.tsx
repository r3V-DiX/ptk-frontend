'use client';
// src/features/reports/components/wizard/StepPreview.tsx
// Step 5 — Preview: build the document and render a live preview.

import React, { useEffect, useState } from 'react';
import { Loader, Sparkles, AlertCircle, ExternalLink } from 'lucide-react';
import type { WizardState } from '../../hooks/useWizard';
import type { ReportDocument, ReportAISummary } from '../../types';
import { LivePreview } from '../LivePreview';
import ptkClient from '@/lib/api/client';

interface Props {
    state:        WizardState;
    doc:          ReportDocument | null;
    onBuildDoc:   () => ReportDocument;
    onSetDoc:     (doc: ReportDocument) => void;
}

export function StepPreview({ state, doc, onBuildDoc, onSetDoc }: Props) {
    const [building, setBuilding] = useState(false);
    const [aiLoading, setAiLoading] = useState(false);
    const [aiError, setAiError]     = useState<string | null>(null);

    // Build document once when step mounts
    useEffect(() => {
        if (doc) return;
        setBuilding(true);
        const built = onBuildDoc();
        setBuilding(false);

        if (state.includeAISummary && state.scanId) {
            generateAI(built);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    async function generateAI(currentDoc: ReportDocument) {
        setAiLoading(true);
        setAiError(null);
        try {
            const res = await ptkClient.post<ReportAISummary>(
                '/api/v1/reports/ai-summary',
                { scan_ids: [state.scanId], report_name: state.reportName },
                { timeout: 90000 },
            );
            const summary = res.data as ReportAISummary;
            const updated: ReportDocument = {
                ...currentDoc,
                ai_summary: summary,
                sections: currentDoc.sections.map(s =>
                    s.id === 'executive_summary' && summary.executive_summary && !s.content
                        ? { ...s, content: summary.executive_summary }
                        : s,
                ),
            };
            onSetDoc(updated);
        } catch {
            setAiError('AI summary generation failed. The preview will use section defaults.');
        } finally {
            setAiLoading(false);
        }
    }

    if (building) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 48, gap: 12 }}>
                <Loader size={24} color="var(--accent-primary)" style={{ animation: 'ptk-spin 0.7s linear infinite' }} />
                <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Building document…</p>
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div>
                    <p style={{ margin: '0 0 2px', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                        Report Preview
                    </p>
                    <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                        This is a live preview. Click Export to generate the final document.
                    </p>
                </div>
                {doc && (
                    <a
                        href={`/dashboard/reports/studio/${doc.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 30, padding: '0 12px', fontSize: 11, fontWeight: 600, color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', borderRadius: 'var(--radius-sm)', textDecoration: 'none', flexShrink: 0 }}
                    >
                        <ExternalLink size={11} /> Open in Studio
                    </a>
                )}
            </div>

            {/* AI status */}
            {state.includeAISummary && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 'var(--radius-sm)', backgroundColor: aiError ? 'var(--status-error-bg)' : 'var(--accent-subtle)', border: `1px solid ${aiError ? 'var(--danger-border)' : 'var(--accent-border)'}` }}>
                    {aiLoading ? (
                        <><Loader size={12} style={{ animation: 'ptk-spin 0.7s linear infinite' }} color="var(--accent-primary)" /><span style={{ fontSize: 11, color: 'var(--accent-primary)' }}>Generating AI executive summary…</span></>
                    ) : aiError ? (
                        <><AlertCircle size={12} color="var(--status-error)" /><span style={{ fontSize: 11, color: 'var(--danger-text)' }}>{aiError}</span></>
                    ) : (
                        <><Sparkles size={12} color="var(--accent-primary)" /><span style={{ fontSize: 11, color: 'var(--accent-primary)' }}>AI summary applied to executive summary section.</span></>
                    )}
                </div>
            )}

            {/* Preview */}
            <div style={{ border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden', maxHeight: 500, overflowY: 'auto', backgroundColor: 'var(--bg-primary)' }}>
                {doc ? (
                    <LivePreview doc={doc} mode="desktop" />
                ) : (
                    <p style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12, margin: 0 }}>
                        Document not yet built.
                    </p>
                )}
            </div>
        </div>
    );
}
