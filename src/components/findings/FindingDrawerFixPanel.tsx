'use client';
// src/components/findings/FindingDrawerFixPanel.tsx
// Left-column AI fix panel for FindingDrawer (no tabs).

import React, { useState } from 'react';
import { Zap, Copy, Check } from 'lucide-react';
import { findingsAPI } from '@/features/findings/services/findings.service';

interface RemediationData {
    what_it_means?: string;
    steps?:         string[];
    verify?:        string;
    docker_note?:   string | null;
    text?:          string;
    generated_at:   string;
    model:          string;
}

interface Props {
    findingId:   string;
    initialData: RemediationData | null;
}

function parseInlineCode(text: string): React.ReactNode[] {
    const parts = text.split(/(`[^`]+`)/g);
    return parts.map((p, i) =>
        p.startsWith('`') && p.endsWith('`')
            ? <code key={i} style={{ fontFamily: 'var(--font-mono)', fontSize: 11, background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 3, padding: '1px 5px', color: 'var(--accent-primary-text)' }}>{p.slice(1, -1)}</code>
            : <span key={i}>{p}</span>
    );
}

export default function FindingDrawerFixPanel({ findingId, initialData }: Props) {
    const [data,    setData]    = useState<RemediationData | null>(initialData);
    const [loading, setLoading] = useState(false);
    const [error,   setError]   = useState<string | null>(null);
    const [copied,  setCopied]  = useState(false);

    const generate = async () => {
        setLoading(true); setError(null);
        try {
            const result = await findingsAPI.getRemediation(findingId);
            setData(result as RemediationData);
        } catch (e: unknown) {
            const ax = e as { response?: { status?: number; data?: { detail?: string } } };
            const s  = ax?.response?.status;
            const d  = ax?.response?.data?.detail;
            setError(s === 429 ? 'Daily AI quota reached.' : s === 503 ? 'AI unavailable — try again shortly.' : d || 'Failed to generate. Please retry.');
        } finally {
            setLoading(false);
        }
    };

    const copyAll = async () => {
        if (!data) return;
        const text = [
            data.what_it_means && `Root cause:\n${data.what_it_means}`,
            data.steps?.length  && `Steps:\n${data.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
            data.verify         && `Verify:\n${data.verify}`,
        ].filter(Boolean).join('\n\n');
        try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* */ }
    };

    const isStructured = data && !!(data.steps?.length || data.what_it_means);

    // Not generated
    if (!data && !loading) return (
        <div style={{ padding: '14px 16px' }}>
            {error && <div style={{ padding: '8px 10px', marginBottom: 10, background: 'var(--danger-dim)', border: '1px solid var(--danger-border)', borderRadius: 'var(--radius-sm)', fontSize: 11, color: 'var(--danger)' }}>{error}</div>}
            <div style={{ background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', borderRadius: 'var(--radius-sm)', padding: '14px 16px' }}>
                <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', margin: '0 0 4px' }}>Get AI-powered fix recommendations</p>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 12px', lineHeight: 1.5 }}>Haiku 4.5 will analyze this finding and provide specific remediation steps.</p>
                <button onClick={generate} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', height: 32, borderRadius: 'var(--radius-sm)', border: 'none', background: 'var(--accent-primary)', color: 'var(--text-inverse)', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                    <Zap size={13} /> Generate Fix
                </button>
            </div>
        </div>
    );

    // Loading
    if (loading) return (
        <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[90, 75, 60].map(w => <div key={w} style={{ height: 12, width: `${w}%`, borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', animation: 'ptk-pulse 1.5s ease-in-out infinite' }} />)}
            <p style={{ fontSize: 11, color: 'var(--text-muted)', fontStyle: 'italic', margin: '4px 0 0' }}>Analyzing with Haiku 4.5…</p>
        </div>
    );

    // Generated
    return (
        <div style={{ padding: '14px 16px' }}>
            {isStructured ? (
                <div>
                    {data!.what_it_means && (
                        <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 12px', padding: '8px 10px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                            {data!.what_it_means}
                        </p>
                    )}
                    {data!.steps && data!.steps.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                            {data!.steps.map((step, idx) => (
                                <div key={idx} style={{ display: 'flex', gap: 10, padding: '10px 0', borderBottom: idx < data!.steps!.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                                    <span style={{ flexShrink: 0, width: 20, height: 20, borderRadius: '50%', background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', color: 'var(--accent-primary)', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                                        {idx + 1}
                                    </span>
                                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                                        {parseInlineCode(step)}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                    {data!.verify && (
                        <div style={{ marginTop: 10, padding: '8px 10px', background: 'var(--bg-primary)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-primary)', lineHeight: 1.6 }}>
                            {data!.verify}
                        </div>
                    )}
                </div>
            ) : (
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>{data!.text}</p>
            )}
            <button onClick={copyAll} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 28, padding: '0 10px', fontSize: 11, color: copied ? 'var(--status-success)' : 'var(--text-muted)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', background: 'transparent', cursor: 'pointer', marginTop: 12, fontFamily: 'var(--font-sans)' }}>
                {copied ? <Check size={11} /> : <Copy size={11} />}
                {copied ? 'Copied' : 'Copy steps'}
            </button>
        </div>
    );
}
