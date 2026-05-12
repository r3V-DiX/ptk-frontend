'use client';
// src/components/findings/AIFixTab.tsx

import React, { useState } from 'react';
import { Sparkles, RefreshCw, Copy, Check, ExternalLink } from 'lucide-react';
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
    findingId:    string;
    initialData:  RemediationData | null;
    onGenerated?: (data: RemediationData) => void;
}

function CopyButton({ text }: { text: string }) {
    const [copied, setCopied] = useState(false);
    const handle = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch { /* silent */ }
    };
    return (
        <button
            onClick={handle}
            title="Copy"
            style={{
                position:        'absolute',
                top:             6,
                right:           6,
                width:           28,
                height:          24,
                display:         'inline-flex',
                alignItems:      'center',
                justifyContent:  'center',
                borderRadius:    'var(--radius-xs)',
                border:          '1px solid var(--border-default)',
                background:      'var(--bg-elevated)',
                color:           copied ? 'var(--status-success)' : 'var(--text-muted)',
                cursor:          'pointer',
                transition:      'color var(--transition-fast)',
            }}
        >
            {copied ? <Check size={12} /> : <Copy size={12} />}
        </button>
    );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
    return (
        <p style={{
            fontSize:      11,
            fontWeight:    600,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color:         'var(--text-muted)',
            margin:        '16px 0 6px',
        }}>
            {children}
        </p>
    );
}

function CodeBlock({ code }: { code: string }) {
    return (
        <div style={{ position: 'relative' }}>
            <pre style={{
                backgroundColor: 'var(--bg-primary)',
                border:          '1px solid var(--border-default)',
                borderRadius:    'var(--radius-sm)',
                padding:         '10px 12px',
                fontFamily:      'var(--font-mono)',
                fontSize:        12,
                color:           'var(--text-primary)',
                whiteSpace:      'pre-wrap',
                wordBreak:       'break-word',
                lineHeight:      1.6,
                margin:          0,
            }}>
                {code}
            </pre>
            <CopyButton text={code} />
        </div>
    );
}

function parseCodeBlocks(text: string): Array<{ type: 'text' | 'code'; content: string }> {
    const parts: Array<{ type: 'text' | 'code'; content: string }> = [];
    const regex = /```[\w]*\n?([\s\S]*?)```/g;
    let last = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
        if (match.index > last) {
            parts.push({ type: 'text', content: text.slice(last, match.index) });
        }
        parts.push({ type: 'code', content: match[1].trim() });
        last = match.index + match[0].length;
    }
    if (last < text.length) {
        parts.push({ type: 'text', content: text.slice(last) });
    }
    return parts;
}

function StructuredContent({ data }: { data: RemediationData }) {
    const fullText = [
        data.what_it_means && `What it means:\n${data.what_it_means}`,
        data.steps?.length  && `Steps:\n${data.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
        data.verify         && `Verify:\n${data.verify}`,
        data.docker_note    && `Docker:\n${data.docker_note}`,
    ].filter(Boolean).join('\n\n');

    const [copiedAll, setCopiedAll] = useState(false);
    const handleCopyAll = async () => {
        try {
            await navigator.clipboard.writeText(fullText);
            setCopiedAll(true);
            setTimeout(() => setCopiedAll(false), 1500);
        } catch { /* silent */ }
    };

    return (
        <div>
            {data.what_it_means && (
                <>
                    <SectionLabel>Root Cause</SectionLabel>
                    <p style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.6, margin: 0 }}>
                        {data.what_it_means}
                    </p>
                </>
            )}

            {data.steps && data.steps.length > 0 && (
                <>
                    <SectionLabel>How to Fix</SectionLabel>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {data.steps.map((step, idx) => {
                            const parts = parseCodeBlocks(step);
                            return (
                                <div key={idx} style={{ display: 'flex', gap: 10 }}>
                                    <span style={{
                                        flexShrink:  0,
                                        width:       20,
                                        height:      20,
                                        borderRadius: '50%',
                                        backgroundColor: 'var(--accent-subtle)',
                                        color:        'var(--accent-primary)',
                                        fontSize:     11,
                                        fontWeight:   700,
                                        display:      'flex',
                                        alignItems:   'center',
                                        justifyContent: 'center',
                                        marginTop:    2,
                                    }}>
                                        {idx + 1}
                                    </span>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        {parts.map((p, pi) =>
                                            p.type === 'code'
                                                ? <CodeBlock key={pi} code={p.content} />
                                                : <p key={pi} style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.6, margin: '0 0 4px' }}>{p.content.trim()}</p>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}

            {data.docker_note && (
                <>
                    <SectionLabel>Docker Note</SectionLabel>
                    <CodeBlock code={data.docker_note} />
                </>
            )}

            {data.verify && (
                <>
                    <SectionLabel>Verify Fix</SectionLabel>
                    <CodeBlock code={data.verify} />
                </>
            )}

            <div style={{
                display:       'flex',
                alignItems:    'center',
                justifyContent: 'space-between',
                marginTop:     16,
                paddingTop:    12,
                borderTop:     '1px solid var(--border-default)',
            }}>
                <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: 0, fontFamily: 'var(--font-mono)' }}>
                    Powered by R-Kavach ·{' '}
                    {new Date(data.generated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                </p>
                <button
                    onClick={handleCopyAll}
                    style={{
                        display:      'inline-flex',
                        alignItems:   'center',
                        gap:          4,
                        fontSize:     11,
                        color:        copiedAll ? 'var(--status-success)' : 'var(--text-muted)',
                        background:   'transparent',
                        border:       '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-xs)',
                        padding:      '3px 8px',
                        cursor:       'pointer',
                    }}
                >
                    {copiedAll ? <Check size={11} /> : <Copy size={11} />}
                    {copiedAll ? 'Copied' : 'Copy all'}
                </button>
            </div>
        </div>
    );
}

function LegacyContent({ data }: { data: RemediationData }) {
    const parts = parseCodeBlocks(data.text!);
    return (
        <div>
            {parts.map((p, i) =>
                p.type === 'code'
                    ? <CodeBlock key={i} code={p.content} />
                    : <p key={i} style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.6, margin: '0 0 8px' }}>{p.content.trim()}</p>
            )}
        </div>
    );
}

export default function AIFixTab({ findingId, initialData, onGenerated }: Props) {
    const [remediation, setRemediation] = useState<RemediationData | null>(initialData);
    const [loading,     setLoading]     = useState(false);
    const [error,       setError]       = useState<string | null>(null);

    const isStructured = (d: RemediationData) =>
        !!(d.steps?.length || d.what_it_means || d.verify);

    const handleGenerate = async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await findingsAPI.getRemediation(findingId);
            setRemediation(result as RemediationData);
            onGenerated?.(result as RemediationData);
        } catch (e: unknown) {
            const ax = e as { response?: { status?: number; data?: { detail?: string; error?: { message?: string } } } };
            const status = ax?.response?.status;
            const detail = ax?.response?.data?.detail ?? ax?.response?.data?.error?.message;
            let msg: string;
            if (status === 429 || detail?.toLowerCase().includes('quota')) {
                msg = 'Daily AI quota reached. Try again tomorrow.';
            } else if (status === 503) {
                msg = 'AI is temporarily unavailable. Try again shortly.';
            } else if (detail) {
                msg = detail;
            } else if (e instanceof Error) {
                msg = e.message;
            } else {
                msg = 'Failed to generate fix guide. Please try again.';
            }
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleRegenerate = () => {
        setRemediation(null);
        setError(null);
        handleGenerate();
    };

    const panelStyle: React.CSSProperties = {
        backgroundColor: 'color-mix(in srgb, var(--accent-primary) 4%, var(--bg-primary))',
        border:          '1px solid color-mix(in srgb, var(--accent-primary) 20%, transparent)',
        borderRadius:    'var(--radius-md)',
        padding:         16,
    };

    return (
        <div style={panelStyle}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Sparkles size={16} color="var(--accent-primary)" />
                    <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
                        AI Remediation
                    </span>
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                    Powered by R-Kavach
                </span>
            </div>

            {/* Error */}
            {error && (
                <div style={{
                    padding:         '8px 12px',
                    marginBottom:    12,
                    backgroundColor: 'var(--danger-dim)',
                    border:          '1px solid var(--danger-border)',
                    borderRadius:    'var(--radius-sm)',
                    fontSize:        12,
                    color:           'var(--danger)',
                }}>
                    {error}
                </div>
            )}

            {/* Not yet generated */}
            {!remediation && !loading && (
                <div style={{ textAlign: 'center', padding: '24px 0 8px' }}>
                    <Sparkles size={32} color="var(--accent-primary)" style={{ margin: '0 auto 8px', display: 'block' }} />
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 16px', fontFamily: 'var(--font-sans)' }}>
                        Get step-by-step fix guidance
                    </p>
                    <button
                        onClick={handleGenerate}
                        style={{
                            display:         'inline-flex',
                            alignItems:      'center',
                            gap:             8,
                            padding:         '8px 20px',
                            width:           '100%',
                            justifyContent:  'center',
                            backgroundColor: 'var(--accent-primary)',
                            color:           'var(--text-inverse)',
                            border:          'none',
                            borderRadius:    'var(--radius-md)',
                            fontSize:        13,
                            fontWeight:      500,
                            fontFamily:      'var(--font-sans)',
                            cursor:          'pointer',
                        }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary-hover)'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary)'}
                    >
                        <Sparkles size={14} />
                        Generate Fix Guide
                    </button>
                </div>
            )}

            {/* Loading */}
            {loading && (
                <div style={{ textAlign: 'center', padding: '32px 0' }}>
                    <div style={{
                        width:        24,
                        height:       24,
                        borderRadius: '50%',
                        border:       '2px solid var(--accent-subtle)',
                        borderTopColor: 'var(--accent-primary)',
                        animation:    'ai-spin 0.75s linear infinite',
                        margin:       '0 auto 12px',
                    }} />
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic', margin: 0, fontFamily: 'var(--font-sans)' }}>
                        R-Kavach AI is analyzing…
                    </p>
                </div>
            )}

            {/* Content */}
            {remediation && !loading && (
                <>
                    {isStructured(remediation)
                        ? <StructuredContent data={remediation} />
                        : <LegacyContent data={remediation} />
                    }
                    <button
                        onClick={handleRegenerate}
                        style={{
                            display:      'inline-flex',
                            alignItems:   'center',
                            gap:          6,
                            marginTop:    12,
                            fontSize:     12,
                            color:        'var(--text-muted)',
                            background:   'transparent',
                            border:       '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-sm)',
                            padding:      '4px 10px',
                            cursor:       'pointer',
                            fontFamily:   'var(--font-sans)',
                        }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'}
                    >
                        <RefreshCw size={12} />
                        Regenerate
                    </button>
                </>
            )}

            <style>{`@keyframes ai-spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
}
