'use client';
// src/components/scans/ops/ScanLogViewer.tsx
// Professional log viewer & Live CLI Console.
// Combines structured event telemetry with real-time tool stdout/stderr terminal outputs.

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Search, Download, Copy, Check, ChevronDown, Terminal, ListFilter, RefreshCw } from 'lucide-react';
import type { ScanDetail } from '@/features/scans/hooks/use-scan-detail';
import type { ToolStatus } from '@/features/scans/hooks/use-scan-polling';
import { scansAPI, ScanLogsResponse } from '@/features/scans/services/scans.service';

// ── Types ─────────────────────────────────────────────────────────────────────

export type LogLevel = 'info' | 'success' | 'warning' | 'error' | 'debug';

export interface LogEntry {
    id:        string;
    timestamp: string;
    level:     LogLevel;
    source:    string;
    message:   string;
}

const LEVEL_CFG: Record<LogLevel, { color: string; bg: string; label: string }> = {
    info:    { color: 'var(--text-muted)',       bg: 'transparent',            label: 'INFO' },
    success: { color: 'var(--status-success)',   bg: 'transparent',            label: 'OK'   },
    warning: { color: 'var(--sev-medium-text)',  bg: 'transparent',            label: 'WARN' },
    error:   { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', label: 'ERR'  },
    debug:   { color: 'var(--text-muted)',       bg: 'transparent',            label: 'DBG'  },
};

// ── Derive event logs from scan metadata ─────────────────────────────────────

function buildLogs(
    scan: ScanDetail,
    toolStatuses: Record<string, ToolStatus> | undefined,
    scanStatus: string,
): LogEntry[] {
    const entries: LogEntry[] = [];
    const tools = scan.tools ?? scan.tools_used ?? [];
    const baseTs = scan.started_at ?? new Date().toISOString();

    entries.push({
        id: 'init', timestamp: baseTs,
        level: 'info', source: 'scanner', message: `Scan initialized for target: ${scan.target}`,
    });

    if (scan.started_at) {
        entries.push({
            id: 'start', timestamp: scan.started_at,
            level: 'info', source: 'scanner', message: `Scan started — ${tools.length} tool${tools.length !== 1 ? 's' : ''} queued: ${tools.join(', ')}`,
        });
    }

    if (toolStatuses) {
        tools.forEach((tool, idx) => {
            const ts = toolStatuses[tool];
            if (ts === 'running') {
                entries.push({
                    id: `tool-run-${tool}`, timestamp: baseTs,
                    level: 'info', source: tool, message: `[${idx + 1}/${tools.length}] Running ${tool}…`,
                });
            } else if (ts === 'done') {
                entries.push({
                    id: `tool-done-${tool}`, timestamp: baseTs,
                    level: 'success', source: tool, message: `[${idx + 1}/${tools.length}] ${tool} completed successfully`,
                });
            } else if (ts === 'failed') {
                const err = scan.tool_errors?.[tool];
                entries.push({
                    id: `tool-fail-${tool}`, timestamp: baseTs,
                    level: 'error', source: tool,
                    message: err ? `[${idx + 1}/${tools.length}] ${tool} failed: ${err}` : `[${idx + 1}/${tools.length}] ${tool} failed with unknown error`,
                });
            } else if (ts === 'timed_out') {
                entries.push({
                    id: `tool-timeout-${tool}`, timestamp: baseTs,
                    level: 'warning', source: tool, message: `[${idx + 1}/${tools.length}] ${tool} timed out — partial results recorded`,
                });
            }
        });
    }

    if (scan.tool_errors) {
        Object.entries(scan.tool_errors).forEach(([tool, err]) => {
            if (!toolStatuses?.[tool]) {
                entries.push({
                    id: `err-${tool}`, timestamp: baseTs,
                    level: 'error', source: tool, message: `${tool} error: ${err}`,
                });
            }
        });
    }

    if (scan.completed_at) {
        if (scanStatus === 'completed') {
            entries.push({
                id: 'done', timestamp: scan.completed_at,
                level: 'success', source: 'scanner', message: `Scan completed in ${scan.duration_seconds != null ? `${Math.round(scan.duration_seconds)}s` : 'completed'}`,
            });
        } else if (scanStatus === 'failed') {
            entries.push({
                id: 'failed', timestamp: scan.completed_at,
                level: 'error', source: 'scanner', message: scan.error ? `Scan failed: ${scan.error}` : 'Scan terminated with errors',
            });
        } else if (scanStatus === 'cancelled') {
            entries.push({
                id: 'cancelled', timestamp: scan.completed_at,
                level: 'warning', source: 'scanner', message: 'Scan cancelled by user',
            });
        }
    }

    return entries.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

function fmtTs(ts: string): string {
    try {
        const d = new Date(ts);
        return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    } catch { return ts; }
}

// ── Main component ────────────────────────────────────────────────────────────

interface Props {
    scan:          ScanDetail;
    toolStatuses?: Record<string, ToolStatus>;
    scanStatus:    string;
    maxHeight?:    number;
}

const LEVEL_FILTERS: { value: LogLevel | 'all'; label: string }[] = [
    { value: 'all',     label: 'All Levels' },
    { value: 'error',   label: 'Errors' },
    { value: 'warning', label: 'Warnings' },
    { value: 'success', label: 'OK' },
    { value: 'info',    label: 'Info' },
];

export function ScanLogViewer({ scan, toolStatuses, scanStatus, maxHeight = 380 }: Props) {
    const [viewMode,      setViewMode]      = useState<'events' | 'cli'>('cli');
    const [selectedTool,  setSelectedTool]  = useState<string>('all');
    const [search,        setSearch]        = useState('');
    const [levelFilter,   setLevelFilter]   = useState<LogLevel | 'all'>('all');
    const [autoScroll,    setAutoScroll]    = useState(true);
    const [copied,        setCopied]        = useState(false);
    const [searchFocused, setSearchFocused] = useState(false);
    const [rawLogs,       setRawLogs]       = useState<ScanLogsResponse | null>(null);
    const [loadingLogs,   setLoadingLogs]   = useState(false);

    const containerRef = useRef<HTMLDivElement>(null);
    const bottomRef = useRef<HTMLDivElement>(null);

    const tools = useMemo(() => {
        const base = scan.tools ?? scan.tools_used ?? [];
        const fromRaw = Object.keys(rawLogs?.raw_outputs || {});
        const fromErrors = Object.keys(rawLogs?.tool_errors || {});
        return Array.from(new Set([...base, ...fromRaw, ...fromErrors]));
    }, [scan.tools, scan.tools_used, rawLogs]);

    // Fetch real logs from backend
    const fetchLogs = useCallback(async () => {
        if (!scan.id) return;
        try {
            const data = await scansAPI.getLogs(scan.id);
            setRawLogs(data);
        } catch {
            // gracefully ignore
        }
    }, [scan.id]);

    useEffect(() => {
        fetchLogs();
        if (scanStatus === 'running') {
            const timer = setInterval(fetchLogs, 3000);
            return () => clearInterval(timer);
        }
    }, [fetchLogs, scanStatus]);

    const allLogs = useMemo(
        () => buildLogs(scan, toolStatuses, scanStatus),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [scan.started_at, scan.completed_at, scan.tool_errors, toolStatuses, scanStatus],
    );

    const filteredEvents = useMemo(() => {
        let list = allLogs;
        if (levelFilter !== 'all') list = list.filter(e => e.level === levelFilter);
        if (selectedTool !== 'all') list = list.filter(e => e.source.toLowerCase() === selectedTool.toLowerCase());
        if (search.trim()) {
            const q = search.toLowerCase();
            list = list.filter(e => e.message.toLowerCase().includes(q) || e.source.toLowerCase().includes(q));
        }
        return list;
    }, [allLogs, levelFilter, selectedTool, search]);

    // Active raw CLI content
    const cliOutputText = useMemo(() => {
        const rawOutputs = rawLogs?.raw_outputs || {};
        const errors = rawLogs?.tool_errors || {};

        if (selectedTool === 'all') {
            const blocks: string[] = [];
            tools.forEach(t => {
                const out = rawOutputs[t] || errors[t];
                if (out) {
                    blocks.push(`═══════════════════ [ ${t.toUpperCase()} ] ═══════════════════\n${out.trim()}`);
                }
            });
            return blocks.length > 0 ? blocks.join('\n\n') : '';
        }

        const out = rawOutputs[selectedTool] || errors[selectedTool];
        return out ? out.trim() : '';
    }, [rawLogs, selectedTool, tools]);

    // Auto-scroll
    useEffect(() => {
        if (autoScroll && containerRef.current) {
            containerRef.current.scrollTop = containerRef.current.scrollHeight;
        }
    }, [filteredEvents.length, cliOutputText, autoScroll]);

    const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
        const el = e.currentTarget;
        const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        setAutoScroll(atBottom);
    }, []);

    const copyText = viewMode === 'cli' ? cliOutputText || allLogs.map(e => e.message).join('\n') : allLogs.map(e => `[${fmtTs(e.timestamp)}] [${e.level.toUpperCase()}] [${e.source}] ${e.message}`).join('\n');

    const handleCopy = async () => {
        try { await navigator.clipboard.writeText(copyText); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* */ }
    };

    const handleDownload = () => {
        const blob = new Blob([copyText], { type: 'text/plain' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `scan-${scan.id ?? 'log'}-${viewMode}.log`;
        a.click();
        URL.revokeObjectURL(a.href);
    };

    const errorCount = allLogs.filter(e => e.level === 'error').length;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
            {/* Header Tabs */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-default)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                        type="button"
                        onClick={() => setViewMode('cli')}
                        style={{
                            display: 'flex', alignItems: 'center', gap: 5,
                            padding: '4px 10px', borderRadius: 'var(--radius-sm)',
                            border: '1px solid',
                            borderColor: viewMode === 'cli' ? 'var(--accent-primary)' : 'var(--border-default)',
                            background: viewMode === 'cli' ? 'var(--accent-primary)' : 'transparent',
                            color: viewMode === 'cli' ? 'var(--text-inverse)' : 'var(--text-secondary)',
                            fontSize: 11, fontWeight: 700, cursor: 'pointer',
                        }}
                    >
                        <Terminal size={12} />
                        Raw CLI Terminal
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode('events')}
                        style={{
                            display: 'flex', alignItems: 'center', gap: 5,
                            padding: '4px 10px', borderRadius: 'var(--radius-sm)',
                            border: '1px solid',
                            borderColor: viewMode === 'events' ? 'var(--accent-primary)' : 'var(--border-default)',
                            background: viewMode === 'events' ? 'var(--accent-primary)' : 'transparent',
                            color: viewMode === 'events' ? 'var(--text-inverse)' : 'var(--text-secondary)',
                            fontSize: 11, fontWeight: 700, cursor: 'pointer',
                        }}
                    >
                        <ListFilter size={12} />
                        Activity Events
                    </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {scanStatus === 'running' && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'var(--status-info)', fontWeight: 600 }}>
                            <RefreshCw size={10} className="animate-spin" />
                            <span>Live Streaming</span>
                        </div>
                    )}
                    <button onClick={handleCopy} title="Copy log text" style={{ display: 'flex', alignItems: 'center', gap: 4, height: 26, padding: '0 8px', fontSize: 10, color: copied ? 'var(--status-success)' : 'var(--text-muted)', background: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}>
                        {copied ? <Check size={10} /> : <Copy size={10} />}
                        {copied ? 'Copied' : 'Copy'}
                    </button>
                    <button onClick={handleDownload} title="Download .log" style={{ display: 'flex', alignItems: 'center', gap: 4, height: 26, padding: '0 8px', fontSize: 10, color: 'var(--text-muted)', background: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}>
                        <Download size={10} /> .log
                    </button>
                </div>
            </div>

            {/* Tool Filter Bar */}
            {tools.length > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '6px 12px', background: 'var(--bg-base)', borderBottom: '1px solid var(--border-subtle)', overflowX: 'auto' }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginRight: 4 }}>Scanner:</span>
                    <button
                        type="button"
                        onClick={() => setSelectedTool('all')}
                        style={{
                            padding: '2px 8px', borderRadius: 'var(--radius-sm)', border: 'none',
                            background: selectedTool === 'all' ? 'var(--accent-subtle)' : 'transparent',
                            color: selectedTool === 'all' ? 'var(--accent-primary)' : 'var(--text-muted)',
                            fontSize: 10, fontWeight: 600, cursor: 'pointer',
                        }}
                    >
                        All Tools ({tools.length})
                    </button>
                    {tools.map(t => (
                        <button
                            key={t}
                            type="button"
                            onClick={() => setSelectedTool(t)}
                            style={{
                                padding: '2px 8px', borderRadius: 'var(--radius-sm)', border: 'none',
                                background: selectedTool === t ? 'var(--accent-subtle)' : 'transparent',
                                color: selectedTool === t ? 'var(--accent-primary)' : 'var(--text-muted)',
                                fontSize: 10, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-mono)',
                            }}
                        >
                            {t}
                        </button>
                    ))}
                </div>
            )}

            {/* Body */}
            <div
                ref={containerRef}
                onScroll={handleScroll}
                style={{
                    maxHeight,
                    minHeight: 200,
                    overflowY: 'auto',
                    background: '#090d16',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                    lineHeight: 1.6,
                    padding: 12,
                    color: '#e2e8f0',
                }}
            >
                {viewMode === 'cli' ? (
                    cliOutputText ? (
                        <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontFamily: 'inherit' }}>
                            {cliOutputText}
                        </pre>
                    ) : (
                        <div style={{ padding: '30px 12px', textAlign: 'center', color: '#64748b' }}>
                            {scanStatus === 'running'
                                ? `[+] Scanner engine dispatched... Streaming stdout/stderr output for ${selectedTool === 'all' ? 'tools' : selectedTool}…`
                                : `No raw terminal logs captured for ${selectedTool === 'all' ? 'this scan' : selectedTool}.`}
                        </div>
                    )
                ) : (
                    filteredEvents.length === 0 ? (
                        <div style={{ padding: '24px 12px', textAlign: 'center', color: '#64748b' }}>
                            No activity events recorded.
                        </div>
                    ) : (
                        filteredEvents.map((entry) => {
                            const cfg = LEVEL_CFG[entry.level];
                            return (
                                <div key={entry.id} style={{ display: 'flex', gap: 8, padding: '2px 0', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                                    <span style={{ color: '#64748b', fontSize: 10, minWidth: 65 }}>{fmtTs(entry.timestamp)}</span>
                                    <span style={{ color: cfg.color, fontWeight: 700, minWidth: 34, fontSize: 10 }}>{cfg.label}</span>
                                    <span style={{ color: '#38bdf8', minWidth: 65, fontSize: 10 }}>[{entry.source}]</span>
                                    <span style={{ color: entry.level === 'error' ? '#f87171' : entry.level === 'warning' ? '#fbbf24' : '#e2e8f0', flex: 1 }}>
                                        {entry.message}
                                    </span>
                                </div>
                            );
                        })
                    )
                )}
                <div ref={bottomRef} />
            </div>

            {/* Footer */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 12px', background: 'var(--bg-elevated)', borderTop: '1px solid var(--border-default)', fontSize: 10, color: 'var(--text-muted)' }}>
                <span>Target: {scan.target} · Status: {scanStatus.toUpperCase()}</span>
                {!autoScroll && scanStatus === 'running' && (
                    <button
                        onClick={() => { setAutoScroll(true); bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }}
                        style={{ fontSize: 10, color: 'var(--accent-primary)', background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                    >
                        <ChevronDown size={10} /> Resume auto-scroll
                    </button>
                )}
            </div>
        </div>
    );
}
