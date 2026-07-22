'use client';
// src/components/investigation/AIAnalysisPanel.tsx
// Unified AI panel — replaces RemediationSection (DrawerDetail) and AIFixTab (DetailLeft/Modal).
// Mode controls what it renders; callers only need to pass findingId + mode.

import React, { useState, useCallback } from 'react';
import { Sparkles, RefreshCw, Copy, Check, Terminal, Zap } from 'lucide-react';
import { findingsAPI } from '@/features/findings/services/findings.service';

// ── Types ─────────────────────────────────────────────────────────────────────

export type AIMode = 'remediation' | 'explanation';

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
    initialData?: RemediationData | null;
    mode?:        AIMode;
    compact?:     boolean;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function parseInlineCode(text: string): React.ReactNode[] {
    return text.split(/(`[^`]+`)/g).map((p, i) =>
        p.startsWith('`') && p.endsWith('`')
            ? <code key={i} style={{ fontFamily: 'var(--font-mono)', fontSize: 10, background: 'var(--bg-primary)', border: '1px solid var(--border-subtle)', borderRadius: 3, padding: '1px 5px', color: 'var(--accent-primary-text)' }}>{p.slice(1, -1)}</code>
            : <span key={i}>{p}</span>
    );
}

function parseCodeBlocks(text: string): Array<{ type: 'text' | 'code'; content: string }> {
    const parts: Array<{ type: 'text' | 'code'; content: string }> = [];
    const regex = /```[\w]*\n?([\s\S]*?)```/g;
    let last = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
        if (match.index > last) parts.push({ type: 'text', content: text.slice(last, match.index) });
        parts.push({ type: 'code', content: match[1].trim() });
        last = match.index + match[0].length;
    }
    if (last < text.length) parts.push({ type: 'text', content: text.slice(last) });
    return parts;
}

function CopyBtn({ text, size = 11 }: { text: string; size?: number }) {
    const [copied, setCopied] = useState(false);
    const handle = async () => {
        try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }
        catch { /* */ }
    };
    return (
        <button onClick={handle} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, height: 22, padding: '0 7px', fontSize: 10, color: copied ? 'var(--status-success)' : 'var(--text-muted)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'color 0.15s' }}>
            {copied ? <Check size={size - 1} /> : <Copy size={size - 1} />}
            {copied ? 'Copied' : 'Copy'}
        </button>
    );
}

function CodeBlock({ code }: { code: string }) {
    return (
        <div style={{ position: 'relative' }}>
            <pre style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', padding: '8px 10px', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-primary)', lineHeight: 1.6, overflowX: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all', margin: 0 }}>
                {code}
            </pre>
            <div style={{ position: 'absolute', top: 4, right: 4 }}>
                <CopyBtn text={code} />
            </div>
        </div>
    );
}

// ── Content renderers ─────────────────────────────────────────────────────────

function StructuredRemediation({ data, compact }: { data: RemediationData; compact: boolean }) {
    const fullText = [
        data.what_it_means && `Root cause:\n${data.what_it_means}`,
        data.steps?.length  && `Steps:\n${data.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
        data.verify         && `Verify:\n${data.verify}`,
        data.docker_note    && `Docker:\n${data.docker_note}`,
    ].filter(Boolean).join('\n\n');

    return (
        <div>
            {data.what_it_means && (
                <>
                    <p style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: compact ? '0 0 4px' : '12px 0 4px' }}>Root Cause</p>
                    <p style={{ fontSize: compact ? 11 : 12, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 8px' }}>{data.what_it_means}</p>
                </>
            )}

            {data.steps && data.steps.length > 0 && (
                <>
                    <p style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: compact ? '0 0 6px' : '12px 0 6px' }}>Fix Steps</p>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                        {data.steps.map((step, idx) => {
                            const parts = parseCodeBlocks(step);
                            return (
                                <div key={idx} style={{ display: 'flex', gap: 10, padding: '8px 0', borderBottom: idx < data.steps!.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                                    <span style={{ flexShrink: 0, width: 20, height: 20, borderRadius: '50%', background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', color: 'var(--accent-primary-text)', fontSize: 9, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                                        {idx + 1}
                                    </span>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        {parts.map((p, pi) =>
                                            p.type === 'code'
                                                ? <CodeBlock key={pi} code={p.content} />
                                                : <p key={pi} style={{ fontSize: compact ? 11 : 12, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 4px' }}>{parseInlineCode(p.content.trim())}</p>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}

            {data.verify && (
                <div style={{ marginTop: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                        <Terminal size={10} color="var(--status-success)" />
                        <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--status-success)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Verify Fix</span>
                        <CopyBtn text={data.verify} />
                    </div>
                    <CodeBlock code={data.verify} />
                </div>
            )}

            {data.docker_note && (
                <>
                    <p style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '10px 0 4px' }}>Docker Note</p>
                    <CodeBlock code={data.docker_note} />
                </>
            )}

            {!compact && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border-default)' }}>
                    <span style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        Powered by Pentoolkit ·{' '}
                        {new Date(data.generated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                    <CopyBtn text={fullText} />
                </div>
            )}
        </div>
    );
}

function LegacyContent({ data, compact }: { data: RemediationData; compact: boolean }) {
    const parts = parseCodeBlocks(data.text!);
    return (
        <div>
            {parts.map((p, i) =>
                p.type === 'code'
                    ? <CodeBlock key={i} code={p.content} />
                    : <p key={i} style={{ fontSize: compact ? 11 : 12, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 6px' }}>{p.content.trim()}</p>
            )}
        </div>
    );
}

// ── Error message mapper ──────────────────────────────────────────────────────

function mapError(e: unknown): string {
    const ax = e as { response?: { status?: number; data?: { detail?: string; error?: { message?: string } } } };
    const status = ax?.response?.status;
    const detail = ax?.response?.data?.detail ?? ax?.response?.data?.error?.message;
    if (status === 429 || detail?.toLowerCase().includes('quota')) return 'Daily AI quota reached. Try again tomorrow.';
    if (status === 503) return 'AI is temporarily unavailable.';
    if (detail) return detail;
    if (e instanceof Error) return e.message;
    return 'Failed to generate. Please try again.';
}

// ── Main component ────────────────────────────────────────────────────────────

export function AIAnalysisPanel({ findingId, initialData = null, compact = false }: Props) {
    const [data,    setData]    = useState<RemediationData | null>(initialData);
    const [loading, setLoading] = useState(false);
    const [error,   setError]   = useState<string | null>(null);

    const isStructured = (d: RemediationData) => !!(d.steps?.length || d.what_it_means || d.verify);

    const generate = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await findingsAPI.getRemediation(findingId);
            setData(result as unknown as RemediationData);
        } catch (e) {
            setError(mapError(e));
        } finally {
            setLoading(false);
        }
    }, [findingId]);

    const regenerate = () => { setData(null); generate(); };

    const panelBg = compact
        ? 'transparent'
        : 'color-mix(in srgb, var(--accent-primary) 4%, var(--bg-primary))';
    const panelBorder = compact
        ? 'none'
        : '1px solid color-mix(in srgb, var(--accent-primary) 20%, transparent)';

    return (
        <div style={{ background: panelBg, border: panelBorder, borderRadius: compact ? 0 : 'var(--radius-md)', padding: compact ? '0' : 16 }}>

            {/* Header */}
            {!compact && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Sparkles size={15} color="var(--accent-primary)" />
                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>AI Remediation</span>
                    </div>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Powered by Pentoolkit</span>
                </div>
            )}

            {/* Error */}
            {error && (
                <div style={{ padding: '7px 10px', marginBottom: 10, background: 'var(--status-error-bg)', border: '1px solid var(--status-error-bg)', borderRadius: 'var(--radius-sm)', fontSize: 11, color: 'var(--status-error)' }}>
                    {error}
                </div>
            )}

            {/* Empty state */}
            {!data && !loading && (
                <div style={{ textAlign: compact ? 'left' : 'center', padding: compact ? '4px 0' : '20px 0 8px' }}>
                    {!compact && <Sparkles size={28} color="var(--accent-primary)" style={{ margin: '0 auto 8px', display: 'block' }} />}
                    <p style={{ fontSize: compact ? 11 : 12, color: 'var(--text-muted)', margin: '0 0 12px', lineHeight: 1.6 }}>
                        {compact ? 'Generate AI-powered step-by-step remediation.' : 'Get step-by-step fix guidance'}
                    </p>
                    <button onClick={generate} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: compact ? '5px 12px' : '8px 20px', width: compact ? 'auto' : '100%', justifyContent: 'center', background: 'var(--accent-primary)', color: 'var(--text-inverse)', border: 'none', borderRadius: 'var(--radius-md)', fontSize: compact ? 11 : 12, fontWeight: 600, fontFamily: 'var(--font-sans)', cursor: 'pointer' }}>
                        <Sparkles size={12} /> Generate Fix Plan
                    </button>
                </div>
            )}

            {/* Loading */}
            {loading && (
                <div style={{ textAlign: 'center', padding: compact ? '12px 0' : '24px 0' }}>
                    <div style={{ width: 20, height: 20, borderRadius: '50%', border: '2px solid var(--accent-subtle)', borderTopColor: 'var(--accent-primary)', animation: 'ptk-spin 0.75s linear infinite', margin: '0 auto 10px' }} />
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', fontStyle: 'italic', margin: 0 }}>
                        Pentoolkit AI is analyzing…
                    </p>
                    {compact && [90, 75, 60].map(w => (
                        <div key={w} style={{ height: 8, width: `${w}%`, borderRadius: 3, background: 'var(--bg-elevated)', animation: 'ptk-pulse 1.5s ease-in-out infinite', margin: '4px auto 0' }} />
                    ))}
                </div>
            )}

            {/* Content */}
            {data && !loading && (
                <>
                    {isStructured(data)
                        ? <StructuredRemediation data={data} compact={compact} />
                        : <LegacyContent data={data} compact={compact} />
                    }
                    <button onClick={regenerate} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 10, height: compact ? 24 : 26, padding: compact ? '0 8px' : '0 10px', fontSize: 10, color: 'var(--text-muted)', background: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                        {compact ? <Zap size={10} /> : <RefreshCw size={10} />}
                        Regenerate
                    </button>
                </>
            )}
        </div>
    );
}
