'use client';
// src/app/dashboard/reports/[id]/report-components.tsx

import React, { useState, useEffect } from 'react';
import { Copy, Check } from 'lucide-react';
import { getToolDisplayName } from '@/lib/config/tools';

export const card: React.CSSProperties = {
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
};

export const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;
export type Severity = typeof SEVERITY_ORDER[number];

export const SEVERITY_CFG: Record<Severity, { color: string; bg: string; border: string; label: string }> = {
    critical: { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)', label: 'CRITICAL' },
    high:     { color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',     border: 'var(--sev-high-border)',     label: 'HIGH'     },
    medium:   { color: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',   border: 'var(--sev-medium-border)',   label: 'MEDIUM'   },
    low:      { color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',      border: 'var(--sev-low-border)',      label: 'LOW'      },
    info:     { color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',     border: 'var(--sev-info-border)',     label: 'INFO'     },
};

export const TOOL_ACCENT: Record<string, string> = {
    nmap: 'var(--accent-primary)', httpx: 'var(--status-info)', nuclei: 'var(--sev-critical-text)', nikto: 'var(--sev-high-text)',
    wpscan: 'var(--status-success)', subfinder: 'var(--accent-primary-text)', waf: 'var(--sev-high-text)', dmarc: 'var(--status-info)',
    tlsinfo: 'var(--status-success)', headers: 'var(--accent-primary-text)', cors: 'var(--status-info)', dns: 'var(--status-success)',
    takeover: 'var(--sev-critical-text)', email_headers: 'var(--status-info)',
};

export function SeverityBadge({ severity }: { severity: string }) {
    const cfg = SEVERITY_CFG[severity as Severity] ?? SEVERITY_CFG.info;
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center',
            padding: '2px 6px', borderRadius: 'var(--radius-sm)',
            fontSize: 9, fontWeight: 700, letterSpacing: '0.05em',
            color: cfg.color, backgroundColor: cfg.bg, border: `1px solid ${cfg.border}`,
            fontFamily: 'var(--font-sans)',
        }}>
            {cfg.label}
        </span>
    );
}

export function RawOutputViewer({ toolRawOutputs }: { toolRawOutputs: Record<string, string> }) {
    const [activeTool, setActiveTool] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const tools = Object.entries(toolRawOutputs).filter(([, raw]) => raw?.trim());

    useEffect(() => {
        if (tools.length > 0 && !activeTool) {
            const first = tools[0][0];
            queueMicrotask(() => setActiveTool(first));
        }
    }, [tools, activeTool]);

    if (tools.length === 0) return (
        <div style={{ ...card, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '80px 24px' }}>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>No raw output captured for this scan</p>
        </div>
    );

    const activeRaw = activeTool ? (toolRawOutputs[activeTool] ?? '') : '';
    const trimmed = activeRaw.trim();
    const formatLabel = trimmed.startsWith('<') ? 'XML' : (trimmed.startsWith('{') || trimmed.startsWith('[')) ? 'JSON' : 'TEXT';

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {tools.map(([tool, raw]) => {
                    const accent = TOOL_ACCENT[tool] ?? 'var(--accent-primary)';
                    const isActive = activeTool === tool;
                    return (
                        <button key={tool} onClick={() => setActiveTool(tool)}
                            style={{
                                padding: '6px 12px', borderRadius: 'var(--radius-sm)',
                                fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-sans)',
                                color: isActive ? 'var(--text-inverse)' : 'var(--text-muted)',
                                backgroundColor: isActive ? accent : 'var(--bg-card)',
                                border: `1px solid ${isActive ? accent : 'var(--border-default)'}`,
                                cursor: 'pointer', transition: 'all 0.12s',
                            }}>
                            {getToolDisplayName(tool)}
                            <span style={{ marginLeft: 6, opacity: 0.6, fontSize: 10 }}>{(raw.length / 1024).toFixed(1)}kb</span>
                        </button>
                    );
                })}
            </div>
            {activeTool && (
                <div style={{ ...card, overflow: 'hidden' }}>
                    <div style={{
                        padding: '10px 16px',
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        borderBottom: '1px solid var(--border-default)',
                        backgroundColor: 'var(--bg-elevated)',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: TOOL_ACCENT[activeTool] ?? 'var(--accent-primary)', fontFamily: 'var(--font-sans)' }}>{activeTool}</span>
                            <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{formatLabel}</span>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>{activeRaw.length.toLocaleString()} chars</span>
                        </div>
                        <button onClick={() => { navigator.clipboard.writeText(activeRaw).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }); }}
                            style={{
                                display: 'inline-flex', alignItems: 'center', gap: 4,
                                padding: '5px 10px', borderRadius: 'var(--radius-sm)',
                                fontSize: 11, fontFamily: 'var(--font-sans)',
                                color: copied ? 'var(--status-success)' : 'var(--text-muted)',
                                backgroundColor: 'var(--bg-card)',
                                border: `1px solid ${copied ? 'var(--status-success-bg)' : 'var(--border-default)'}`,
                                cursor: 'pointer', transition: 'all 0.12s',
                            }}>
                            {copied ? <Check size={11} /> : <Copy size={11} />}
                            {copied ? 'Copied' : 'Copy'}
                        </button>
                    </div>
                    <pre style={{
                        fontFamily: 'var(--font-mono)', fontSize: 12,
                        backgroundColor: 'var(--bg-primary)',
                        color: 'var(--text-primary)',
                        padding: '16px 20px',
                        maxHeight: '60vh', overflow: 'auto',
                        whiteSpace: 'pre-wrap', wordBreak: 'break-all',
                        lineHeight: 1.7, margin: 0,
                    }}>
                        {activeRaw}
                    </pre>
                </div>
            )}
        </div>
    );
}

export function fmtDuration(secs: number | null | undefined): string {
    if (!secs) return '—';
    if (secs < 60) return `${secs}s`;
    const m = Math.floor(secs / 60), s = secs % 60;
    return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

export function fmtDate(iso: string | null | undefined): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
}
