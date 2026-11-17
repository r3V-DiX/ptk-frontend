'use client';
// AssetAISummaryPanel.tsx — Phase 9: AI Asset Summary (FE-V2-TARGETS-1)
// Calls POST /api/v2/targets/{id}/ai-summary via Bedrock.
// Shell only (header, actions, loading, error). The briefing itself is rendered by AIBriefingContent:
// bottom line → risks / fixes / next steps → technical details (collapsed).

import React, { useState } from 'react';
import { Sparkles, RefreshCw, Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { useAssetAISummary } from './AssetIntelligenceContext';
import { AIBriefingLoader, AIOrb } from './AIBriefingLoader';
import { AIBriefingContent, briefingToText } from './AIBriefingContent';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';

// ── Header actions ────────────────────────────────────────────────────────────

const PILL = { display: 'inline-flex', alignItems: 'center', gap: 5, height: 28, padding: '0 12px', fontSize: 11.5, background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 99, cursor: 'pointer', fontFamily: 'var(--font-sans)' } as const;

function CopyBtn({ text }: { text: string }) {
    const [copied, setCopied] = useState(false);
    const handle = async () => {
        try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }
        catch { /* */ }
    };
    return (
        <button type="button" onClick={handle} style={{ ...PILL, color: copied ? 'var(--status-success)' : 'var(--text-muted)' }}>
            {copied ? <Check size={11} aria-hidden="true" /> : <Copy size={11} aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy'}
        </button>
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
    const [collapsed, setCollapsed] = useState(false);

    // Play the reveal only when a briefing finishes generating while this panel is mounted,
    // not when it is re-mounted with an already-generated briefing (tab switch).
    const [wasLoading, setWasLoading] = useState(loading);
    const [justGenerated, setJustGenerated] = useState(false);
    if (wasLoading !== loading) {
        setWasLoading(loading);
        setJustGenerated(!loading && !!data);
        if (!loading && !!data) setCollapsed(false);
    }

    return (
        <section aria-label="AI Asset Intelligence" aria-busy={loading} className="relative overflow-hidden rounded-[22px] border border-[var(--border-default)] shadow-xs px-4 py-4 sm:px-5"
            style={{ background: 'linear-gradient(120deg, color-mix(in srgb, var(--accent-primary) 10%, var(--bg-card)) 0%, color-mix(in srgb, var(--accent-primary) 3%, var(--bg-card)) 100%)' }}>

            {/* Ambient glow (decorative) */}
            <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-16 size-56 rounded-full"
                style={{ background: 'radial-gradient(closest-side, color-mix(in srgb, var(--accent-primary) 20%, transparent), transparent)', animation: 'ptk-pulse 4s ease-in-out infinite' }} />

            {/* Moving aurora while the AI is working (decorative) */}
            {loading && (
                <span aria-hidden="true" className="pointer-events-none absolute inset-0"
                    style={{ background: 'linear-gradient(100deg, transparent 0%, color-mix(in srgb, var(--accent-primary) 9%, transparent) 25%, transparent 50%, color-mix(in srgb, var(--accent-primary) 9%, transparent) 75%, transparent 100%)', backgroundSize: '200% 100%', animation: 'ptk-ai-aurora 4s linear infinite' }} />
            )}

            {/* One compact row: icon · title + one line · action */}
            <div className="relative flex items-center gap-x-3.5 gap-y-2.5 flex-wrap">
                <span className="relative shrink-0">
                    {idle && (
                        <span aria-hidden="true" className="absolute inset-0 rounded-xl"
                            style={{ border: '1.5px solid var(--accent-primary)', opacity: 0.5, animation: 'ptk-ping 2.4s cubic-bezier(0, 0, 0.2, 1) infinite' }} />
                    )}
                    <AIOrb active={loading} compact />
                </span>

                <div className="min-w-0 flex-1 basis-56">
                    <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>AI Asset Intelligence</h3>
                    <p style={{ margin: '1px 0 0', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                        {loading
                            ? 'Pentoolkit AI is analyzing your asset…'
                            : data
                                ? (collapsed ? 'Briefing hidden · Click Show to expand' : 'Briefing generated for this asset · Powered by Pentoolkit AI')
                                : 'A plain-language summary of your risks and what to fix first.'}
                    </p>
                </div>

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
                    <div className="flex items-center gap-2 shrink-0">
                        <CopyBtn text={briefingToText(data)} />
                        <button type="button" onClick={regenerate} style={{ ...PILL, color: 'var(--text-muted)' }}>
                            <RefreshCw size={11} aria-hidden="true" /> Regenerate
                        </button>
                        <button
                            type="button"
                            onClick={() => setCollapsed(c => !c)}
                            aria-expanded={!collapsed}
                            style={{ ...PILL, color: 'var(--text-muted)' }}
                            title={collapsed ? 'Show generated briefing' : 'Hide generated briefing'}
                        >
                            {collapsed ? <ChevronDown size={11} aria-hidden="true" /> : <ChevronUp size={11} aria-hidden="true" />}
                            {collapsed ? 'Show' : 'Hide'}
                        </button>
                    </div>
                )}
            </div>

            {/* Working */}
            {loading && <AIBriefingLoader />}

            {/* Error */}
            {error && !loading && (
                <div className="relative" style={{ marginTop: 12 }}>
                    <ErrorRetryBanner error={error} compact showRequestId={false} onRetry={generate} />
                </div>
            )}

            {/* Generated content */}
            {data && !loading && !collapsed && (
                <div className="relative" style={{ marginTop: 14 }}>
                    <AIBriefingContent data={data} animate={justGenerated} />
                </div>
            )}
        </section>
    );
}
