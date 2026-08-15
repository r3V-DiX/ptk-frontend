'use client';
// AssetAISummaryPanel.tsx — Phase 9: AI Asset Summary (FE-V2-TARGETS-1)
// Calls POST /api/v2/targets/{id}/ai-summary via Bedrock.
// Renders structured summary without duplicating AIAnalysisPanel UI patterns.

import React, { useState, useCallback } from 'react';
import { Sparkles, RefreshCw, Copy, Check } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { targetsAPI } from '../services/targets.service';
import type { AssetAISummary } from './types';

// ── Small copy button ─────────────────────────────────────────────────────────

function CopyBtn({ text }: { text: string }) {
    const [copied, setCopied] = useState(false);
    const handle = async () => {
        try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }
        catch { /* */ }
    };
    return (
        <button onClick={handle} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, height: 22, padding: '0 7px', fontSize: 10, color: copied ? 'var(--status-success)' : 'var(--text-muted)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
            {copied ? <Check size={9} /> : <Copy size={9} />}
            {copied ? 'Copied' : 'Copy'}
        </button>
    );
}

// ── Numbered list renderer ────────────────────────────────────────────────────

function NumberedList({ items, color = 'var(--accent-primary)' }: { items: string[]; color?: string }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {items.map((item, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <span style={{ flexShrink: 0, width: 18, height: 18, borderRadius: '50%', background: 'var(--bg-elevated)', border: `1px solid ${color}50`, color, fontSize: 9, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                        {i + 1}
                    </span>
                    <p style={{ flex: 1, fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>{item}</p>
                </div>
            ))}
        </div>
    );
}

// ── Section header ────────────────────────────────────────────────────────────

function SectionHdr({ label }: { label: string }) {
    return (
        <p style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '14px 0 6px' }}>{label}</p>
    );
}

// ── Rendered summary ──────────────────────────────────────────────────────────

function SummaryContent({ data }: { data: AssetAISummary }) {
    const fullText = [
        `Executive Summary:\n${data.executive_summary}`,
        `Technical Summary:\n${data.technical_summary}`,
        `Top Risks:\n${data.top_risks.map((r, i) => `${i + 1}. ${r}`).join('\n')}`,
        `Attack Surface:\n${data.attack_surface_summary}`,
        `Remediation:\n${data.prioritized_remediation.map((r, i) => `${i + 1}. ${r}`).join('\n')}`,
        `Next Actions:\n${data.next_actions.map((a, i) => `${i + 1}. ${a}`).join('\n')}`,
    ].join('\n\n');

    return (
        <div>
            <SectionHdr label="Executive Summary" />
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>{data.executive_summary}</p>

            <SectionHdr label="Technical Summary" />
            <p style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>{data.technical_summary}</p>

            <SectionHdr label="Top Risks" />
            <NumberedList items={data.top_risks} color="var(--sev-high-text)" />

            <SectionHdr label="Attack Surface" />
            <p style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>{data.attack_surface_summary}</p>

            <SectionHdr label="Prioritized Remediation" />
            <NumberedList items={data.prioritized_remediation} color="var(--accent-primary)" />

            <SectionHdr label="Next Actions" />
            <NumberedList items={data.next_actions} color="var(--status-success)" />

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 10, borderTop: '1px solid var(--border-default)' }}>
                <span style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>Powered by Pentoolkit AI</span>
                <CopyBtn text={fullText} />
            </div>
        </div>
    );
}

// ── Error mapper ──────────────────────────────────────────────────────────────

function mapError(e: unknown): string {
    // ptkClient normalizes errors: status at err.error.status_code, detail at err.error.detail
    const ax = e as any;
    const status = ax?.error?.status_code ?? ax?.response?.status ?? 0;
    const detail = ax?.error?.detail ?? ax?.response?.data?.detail ?? '';
    if (status === 403) return 'AI summary is not available on your plan. Contact your admin to enable it.';
    if (status === 429 || detail?.toLowerCase().includes('quota')) return 'Daily AI quota reached. Try again tomorrow.';
    if (status === 503) return 'AI service timed out. Please try again.';
    if (detail) return detail;
    if (e instanceof Error) return e.message;
    return 'Failed to generate. Please try again.';
}

// ── Main export ───────────────────────────────────────────────────────────────

interface Props {
    targetId: string;
}

export function AssetAISummaryPanel({ targetId }: Props) {
    const [data,    setData]    = useState<AssetAISummary | null>(null);
    const [loading, setLoading] = useState(false);
    const [error,   setError]   = useState<string | null>(null);

    const generate = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const payload = await targetsAPI.getAISummary(targetId);
            setData(payload as AssetAISummary);
        } catch (e) {
            setError(mapError(e));
        } finally {
            setLoading(false);
        }
    }, [targetId]);

    const regenerate = () => { setData(null); generate(); };

    return (
        <div style={{ background: 'color-mix(in srgb, var(--accent-primary) 4%, var(--bg-primary))', border: '1px solid color-mix(in srgb, var(--accent-primary) 20%, transparent)', borderRadius: 'var(--radius-md)', padding: 16 }}>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Sparkles size={15} color="var(--accent-primary)" />
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>AI Asset Intelligence</span>
                </div>
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Powered by Pentoolkit</span>
            </div>

            {/* Error */}
            {error && (
                <div style={{ padding: '7px 10px', marginBottom: 10, background: 'var(--status-error-bg)', border: '1px solid var(--status-error-bg)', borderRadius: 'var(--radius-sm)', fontSize: 11, color: 'var(--status-error)' }}>
                    {error}
                </div>
            )}

            {/* Empty state */}
            {!data && !loading && (
                <div style={{ textAlign: 'center', padding: '20px 0 8px' }}>
                    <Sparkles size={28} color="var(--accent-primary)" style={{ margin: '0 auto 8px', display: 'block' }} />
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 12px', lineHeight: 1.6 }}>
                        Generate an AI-powered security briefing for this asset. Includes executive summary, top risks, and prioritized remediation.
                    </p>
                    <button onClick={generate} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 20px', width: '100%', justifyContent: 'center', background: 'var(--accent-primary)', color: 'var(--text-inverse)', border: 'none', borderRadius: 'var(--radius-md)', fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-sans)', cursor: 'pointer' }}>
                        <Sparkles size={12} /> Generate Asset Briefing
                    </button>
                </div>
            )}

            {/* Loading */}
            {loading && (
                <div style={{ textAlign: 'center', padding: '24px 0' }}>
                    <div style={{ width: 20, height: 20, borderRadius: '50%', border: '2px solid var(--accent-subtle)', borderTopColor: 'var(--accent-primary)', animation: 'ptk-spin 0.75s linear infinite', margin: '0 auto 10px' }} />
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', fontStyle: 'italic', margin: 0 }}>Pentoolkit AI is analyzing your asset…</p>
                </div>
            )}

            {/* Content */}
            {data && !loading && (
                <>
                    <SummaryContent data={data} />
                    <button onClick={regenerate} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 10, height: 26, padding: '0 10px', fontSize: 10, color: 'var(--text-muted)', background: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                        <RefreshCw size={10} /> Regenerate
                    </button>
                </>
            )}
        </div>
    );
}
