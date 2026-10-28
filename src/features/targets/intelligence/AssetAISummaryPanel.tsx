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

    return (
        <section aria-label="AI Asset Intelligence" className="relative overflow-hidden rounded-[22px] shadow-xs"
            style={{ background: 'linear-gradient(150deg, color-mix(in srgb, var(--accent-primary) 10%, var(--bg-card)) 0%, color-mix(in srgb, var(--accent-primary) 4%, var(--bg-card)) 100%)', padding: '30px 32px' }}>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span aria-hidden="true" style={{ width: 32, height: 32, borderRadius: 10, display: 'grid', placeItems: 'center', background: 'var(--bg-card)', boxShadow: '0 4px 12px -6px var(--accent-primary)' }}>
                        <Sparkles size={15} color="var(--accent-primary)" />
                    </span>
                    <h3 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>AI Asset Intelligence</h3>
                </div>
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Powered by Pentoolkit</span>
            </div>

            {/* Error */}
            {error && (
                <div style={{ marginBottom: 10 }}>
                    <ErrorRetryBanner error={error} compact showRequestId={false} onRetry={generate} />
                </div>
            )}

            {/* Empty state */}
            {!data && !loading && (
                <div style={{ textAlign: 'left' }}>
                    <h4 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 650, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
                        Security briefing for this asset
                    </h4>
                    <p style={{ fontSize: 13.5, color: 'var(--text-muted)', margin: '0 0 16px', lineHeight: 1.6, maxWidth: 520 }}>
                        Generate an AI-powered security briefing for this asset. Includes executive summary, top risks, and prioritized remediation.
                    </p>
                    <ul aria-label="Included in the briefing" style={{ listStyle: 'none', margin: '0 0 24px', padding: 0, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {['Executive summary', 'Top risks', 'Prioritized remediation'].map(perk => (
                            <li key={perk} style={{ fontSize: 12, fontWeight: 500, color: 'var(--accent-primary)', background: 'var(--bg-card)', padding: '6px 13px', borderRadius: 99 }}>
                                {perk}
                            </li>
                        ))}
                    </ul>
                    <button type="button" onClick={generate}
                        className="group relative overflow-hidden transition-all hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 hover:shadow-md active:scale-[0.98]"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 24px', background: 'var(--accent-primary)', color: 'var(--text-inverse)', border: 'none', borderRadius: 14, fontSize: 13.5, fontWeight: 600, fontFamily: 'var(--font-sans)', cursor: 'pointer' }}>
                        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 motion-reduce:hidden"
                            style={{ background: 'linear-gradient(110deg, transparent 30%, rgba(255,255,255,0.28) 50%, transparent 70%)' }} />
                        <Sparkles size={14} aria-hidden="true" /> <span className="relative">Generate Asset Briefing</span>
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
                    <button type="button" onClick={regenerate} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 10, height: 26, padding: '0 10px', fontSize: 10, color: 'var(--text-muted)', background: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                        <RefreshCw size={10} /> Regenerate
                    </button>
                </>
            )}
        </section>
    );
}
