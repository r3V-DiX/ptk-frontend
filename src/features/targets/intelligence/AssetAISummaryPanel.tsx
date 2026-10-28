'use client';
// AssetAISummaryPanel.tsx — Phase 9: AI Asset Summary (FE-V2-TARGETS-1)
// Calls POST /api/v2/targets/{id}/ai-summary via Bedrock.
// Renders structured summary without duplicating AIAnalysisPanel UI patterns.

import React, { useState } from 'react';
import { Sparkles, RefreshCw, Copy, Check } from 'lucide-react';
import { useAssetAISummary } from './AssetIntelligenceContext';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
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

// ── Main export ───────────────────────────────────────────────────────────────

interface Props {
    targetId: string;
}

export function AssetAISummaryPanel({ targetId }: Props) {
    // Shared with the page-level provider so a generated briefing survives tab switches.
    const { data, loading, error, generate, regenerate } = useAssetAISummary(targetId);
    const idle = !data && !loading;

    return (
        <section aria-label="AI Asset Intelligence" className="relative overflow-hidden rounded-[22px] shadow-xs"
            style={{ background: 'linear-gradient(120deg, color-mix(in srgb, var(--accent-primary) 10%, var(--bg-card)) 0%, color-mix(in srgb, var(--accent-primary) 3%, var(--bg-card)) 100%)', padding: '20px 24px' }}>

            {/* Ambient glow (decorative) */}
            <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-16 size-56 rounded-full"
                style={{ background: 'radial-gradient(closest-side, color-mix(in srgb, var(--accent-primary) 20%, transparent), transparent)', animation: 'ptk-pulse 4s ease-in-out infinite' }} />

            {/* One compact row: icon · title + one line · action */}
            <div className="relative flex items-center gap-4 flex-wrap">
                <span aria-hidden="true" className="relative grid place-items-center size-11 rounded-2xl shrink-0 bg-[var(--bg-card)]"
                    style={{ boxShadow: '0 6px 16px -8px var(--accent-primary)' }}>
                    {idle && (
                        <span className="absolute inset-0 rounded-2xl"
                            style={{ border: '1.5px solid var(--accent-primary)', opacity: 0.5, animation: 'ptk-ping 2.4s cubic-bezier(0, 0, 0.2, 1) infinite' }} />
                    )}
                    <Sparkles size={18} color="var(--accent-primary)" />
                </span>

                <div className="min-w-0 flex-1 basis-56">
                    <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>AI Asset Intelligence</h3>
                    <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                        {loading
                            ? 'Pentoolkit AI is analyzing your asset…'
                            : data
                                ? 'Briefing generated for this asset.'
                                : 'Executive summary, top risks and a prioritized fix plan.'}
                    </p>
                </div>

                {loading && (
                    <div aria-hidden="true" style={{ width: 20, height: 20, borderRadius: '50%', border: '2px solid var(--accent-subtle)', borderTopColor: 'var(--accent-primary)', animation: 'ptk-spin 0.75s linear infinite' }} />
                )}

                {idle && (
                    <button type="button" onClick={generate}
                        className="group relative overflow-hidden transition-all hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 hover:shadow-md active:scale-[0.98]"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 20px', background: 'var(--accent-primary)', color: 'var(--text-inverse)', border: 'none', borderRadius: 12, fontSize: 13, fontWeight: 600, fontFamily: 'var(--font-sans)', cursor: 'pointer' }}>
                        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 motion-reduce:hidden"
                            style={{ background: 'linear-gradient(110deg, transparent 30%, rgba(255,255,255,0.28) 50%, transparent 70%)' }} />
                        <Sparkles size={14} aria-hidden="true" /> <span className="relative">Generate Briefing</span>
                    </button>
                )}

                {data && !loading && (
                    <button type="button" onClick={regenerate} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 30, padding: '0 12px', fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 99, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                        <RefreshCw size={11} aria-hidden="true" /> Regenerate
                    </button>
                )}
            </div>

            {/* Error */}
            {error && (
                <div className="relative" style={{ marginTop: 12 }}>
                    <ErrorRetryBanner error={error} compact showRequestId={false} onRetry={generate} />
                </div>
            )}

            {/* Generated content */}
            {data && !loading && (
                <div className="relative" style={{ marginTop: 6 }}>
                    <SummaryContent data={data} />
                </div>
            )}
        </section>
    );
}
