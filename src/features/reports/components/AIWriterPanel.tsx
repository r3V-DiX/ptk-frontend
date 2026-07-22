'use client';
// src/features/reports/components/AIWriterPanel.tsx
// AI report writer — reuses the same patterns as AssetAISummaryPanel.
// Calls POST /api/v1/engagements/{id}/ai-summary or a scan-based summary endpoint.
// Falls back gracefully if no engagement is linked.

import React, { useState, useCallback } from 'react';
import { Sparkles, RefreshCw, Copy, Check, AlertTriangle } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import type { ReportAISummary } from '../types';
import type { ReportDocument } from '../types';

interface Props {
    doc:      ReportDocument;
    onResult: (summary: ReportAISummary) => void;
}

const RISK_CFG = {
    critical: { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)' },
    high:     { color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)'     },
    medium:   { color: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)'   },
    low:      { color: 'var(--sev-low-text)',       bg: 'var(--sev-low-bg)'     },
    info:     { color: 'var(--sev-info-text)',      bg: 'var(--sev-info-bg)'    },
};

function CopyBtn({ text }: { text: string }) {
    const [copied, setCopied] = useState(false);
    const handle = async () => {
        try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }
        catch { /* ignore */ }
    };
    return (
        <button onClick={handle} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, height: 22, padding: '0 7px', fontSize: 10, color: copied ? 'var(--status-success)' : 'var(--text-muted)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
            {copied ? <Check size={9} /> : <Copy size={9} />}
            {copied ? 'Copied' : 'Copy'}
        </button>
    );
}

function SectionHdr({ label }: { label: string }) {
    return <p style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '14px 0 6px' }}>{label}</p>;
}

function NumberedList({ items }: { items: string[] }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {items.map((item, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <span style={{ flexShrink: 0, width: 18, height: 18, borderRadius: '50%', background: 'var(--bg-elevated)', border: '1px solid var(--accent-primary)40', color: 'var(--accent-primary)', fontSize: 9, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>{i + 1}</span>
                    <p style={{ flex: 1, fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>{item}</p>
                </div>
            ))}
        </div>
    );
}

function buildPayload(doc: ReportDocument) {
    return {
        report_name:   doc.name,
        template:      doc.template_id,
        scan_ids:      doc.scan_ids,
        target_ids:    doc.target_ids,
        engagement_id: doc.engagement_id,
    };
}

export function AIWriterPanel({ doc, onResult }: Props) {
    const [loading,  setLoading]  = useState(false);
    const [error,    setError]    = useState<string | null>(null);
    const summary = doc.ai_summary;

    const generate = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const endpoint = doc.engagement_id
                ? `/api/v1/engagements/${doc.engagement_id}/ai-summary`
                : `/api/v1/reports/ai-summary`;
            const res = await ptkClient.post(endpoint, buildPayload(doc), { timeout: 90_000 });
            const data = res.data?.data ?? res.data;
            onResult({
                executive_summary:           data.executive_summary           ?? '',
                technical_summary:           data.technical_summary           ?? '',
                business_impact:             data.business_impact             ?? '',
                overall_risk:                data.overall_risk                ?? 'info',
                prioritized_recommendations: data.prioritized_recommendations ?? [],
                management_summary:          data.management_summary          ?? '',
                generated_at:                new Date().toISOString(),
            });
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'AI generation failed';
            if (msg.includes('quota') || msg.includes('429')) {
                setError('AI quota reached — try again shortly');
            } else if (msg.includes('timeout') || msg.includes('ECONNABORTED')) {
                setError('AI request timed out — try again');
            } else {
                setError(msg);
            }
        } finally {
            setLoading(false);
        }
    }, [doc, onResult]);

    const allText = summary ? [
        summary.executive_summary,
        summary.technical_summary,
        summary.business_impact,
        ...(Array.isArray(summary.prioritized_recommendations) ? summary.prioritized_recommendations : [summary.prioritized_recommendations].filter(Boolean)),
        summary.management_summary,
    ].join('\n\n') : '';

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Sparkles size={14} color="var(--accent-primary)" />
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>AI Report Writer</span>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                    {summary && <CopyBtn text={allText} />}
                    <button
                        onClick={generate}
                        disabled={loading}
                        style={{
                            display: 'inline-flex', alignItems: 'center', gap: 6,
                            height: 28, padding: '0 12px',
                            backgroundColor: loading ? 'var(--bg-elevated)' : 'var(--accent-primary)',
                            color: loading ? 'var(--text-muted)' : 'white',
                            border: `1px solid ${loading ? 'var(--border-default)' : 'var(--accent-primary)'}`,
                            borderRadius: 'var(--radius-sm)', fontSize: 11, fontWeight: 600,
                            cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)',
                        }}>
                        <RefreshCw size={11} style={{ animation: loading ? 'ptk-spin 1s linear infinite' : 'none' }} />
                        {loading ? 'Generating…' : summary ? 'Regenerate' : 'Generate'}
                    </button>
                </div>
            </div>

            {/* Error */}
            {error && (
                <div style={{ display: 'flex', gap: 8, padding: '8px 10px', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', borderRadius: 'var(--radius-sm)' }}>
                    <AlertTriangle size={13} color="var(--sev-high-text)" style={{ flexShrink: 0, marginTop: 1 }} />
                    <p style={{ fontSize: 11, color: 'var(--sev-high-text)', margin: 0 }}>{error}</p>
                </div>
            )}

            {/* Loading skeleton */}
            {loading && !summary && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[80, 60, 90, 70, 50].map((w, i) => (
                        <div key={i} style={{ height: 12, width: `${w}%`, backgroundColor: 'var(--bg-elevated)', borderRadius: 4, animation: 'ptk-pulse 1.5s ease-in-out infinite', animationDelay: `${i * 100}ms` }} />
                    ))}
                </div>
            )}

            {/* Results */}
            {summary && !loading && (
                <div style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', padding: '14px 16px' }}>
                    {/* Risk badge */}
                    {summary.overall_risk && (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 'var(--radius-pill)', backgroundColor: RISK_CFG[summary.overall_risk]?.bg ?? 'var(--bg-card)', marginBottom: 8 }}>
                            <span style={{ fontSize: 10, fontWeight: 700, color: RISK_CFG[summary.overall_risk]?.color ?? 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                Overall Risk: {summary.overall_risk}
                            </span>
                        </div>
                    )}

                    <SectionHdr label="Executive Summary" />
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>{summary.executive_summary}</p>

                    <SectionHdr label="Business Impact" />
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>{summary.business_impact}</p>

                    <SectionHdr label="Technical Summary" />
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>{summary.technical_summary}</p>

                    {summary.prioritized_recommendations?.length > 0 && (
                        <>
                            <SectionHdr label="Prioritized Recommendations" />
                            <NumberedList items={summary.prioritized_recommendations} />
                        </>
                    )}

                    {summary.management_summary && (
                        <>
                            <SectionHdr label="Management Summary" />
                            <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>{summary.management_summary}</p>
                        </>
                    )}

                    <p style={{ fontSize: 9, color: 'var(--text-muted)', margin: '14px 0 0' }}>
                        Generated {new Date(summary.generated_at).toLocaleString()}
                    </p>
                </div>
            )}

            {/* Empty state */}
            {!summary && !loading && !error && (
                <div style={{ padding: '24px 16px', textAlign: 'center', backgroundColor: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px dashed var(--border-default)' }}>
                    <Sparkles size={24} color="var(--accent-primary)" style={{ opacity: 0.4, marginBottom: 8 }} />
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 4px', fontWeight: 600 }}>AI-generated report narrative</p>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                        Generates executive summary, technical summary, business impact, and recommendations.
                    </p>
                </div>
            )}
        </div>
    );
}
