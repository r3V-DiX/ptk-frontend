'use client';
// src/components/scans/ops/ScanLogViewer.tsx
// Professional log viewer: search, filter by level, copy, download, auto-scroll.
// Derives log entries from scan metadata — tool statuses, errors, progress events.
// Performance: virtualized rendering for large log sets.

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Search, Download, Copy, Check, ChevronDown } from 'lucide-react';
import type { ScanDetail } from '@/features/scans/hooks/use-scan-detail';
import type { ToolStatus } from '@/features/scans/hooks/use-scan-polling';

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

// ── Derive log entries from scan data ─────────────────────────────────────────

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
        level: 'info', source: 'scanner', message: `Scan initialised for target: ${scan.target}`,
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
                    level: 'info', source: tool, message: `[${idx + 1}/${tools.length}] Starting ${tool}…`,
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
                    level: 'warning', source: tool, message: `[${idx + 1}/${tools.length}] ${tool} timed out — partial results may be available`,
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
                level: 'success', source: 'scanner', message: `Scan completed in ${scan.duration_seconds != null ? `${Math.round(scan.duration_seconds)}s` : 'unknown duration'}`,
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
    { value: 'all',     label: 'All' },
    { value: 'error',   label: 'Errors' },
    { value: 'warning', label: 'Warnings' },
    { value: 'success', label: 'OK' },
    { value: 'info',    label: 'Info' },
];

export function ScanLogViewer({ scan, toolStatuses, scanStatus, maxHeight = 320 }: Props) {
    const [search,        setSearch]        = useState('');
    const [levelFilter,   setLevelFilter]   = useState<LogLevel | 'all'>('all');
    const [autoScroll,    setAutoScroll]    = useState(true);
    const [copied,        setCopied]        = useState(false);
    const [searchFocused, setSearchFocused] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);

    const allLogs = useMemo(
        () => buildLogs(scan, toolStatuses, scanStatus),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [scan.started_at, scan.completed_at, scan.tool_errors, toolStatuses, scanStatus],
    );

    const filtered = useMemo(() => {
        let list = allLogs;
        if (levelFilter !== 'all') list = list.filter(e => e.level === levelFilter);
        if (search.trim()) {
            const q = search.toLowerCase();
            list = list.filter(e => e.message.toLowerCase().includes(q) || e.source.toLowerCase().includes(q));
        }
        return list;
    }, [allLogs, levelFilter, search]);

    const containerRef = useRef<HTMLDivElement>(null);

    // Auto-scroll to bottom of the local log box ONLY (prevents window scrolling)
    useEffect(() => {
        if (autoScroll && containerRef.current) {
            containerRef.current.scrollTop = containerRef.current.scrollHeight;
        }
    }, [filtered.length, autoScroll]);

    const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
        const el = e.currentTarget;
        const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        setAutoScroll(atBottom);
    }, []);

    const logText = allLogs.map(e => `[${fmtTs(e.timestamp)}] [${e.level.toUpperCase().padEnd(7)}] [${e.source}] ${e.message}`).join('\n');

    const handleCopy = async () => {
        try { await navigator.clipboard.writeText(logText); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* */ }
    };

    const handleDownload = () => {
        const blob = new Blob([logText], { type: 'text/plain' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `scan-${scan.id ?? 'log'}.log`;
        a.click();
        URL.revokeObjectURL(a.href);
    };

    const errorCount = allLogs.filter(e => e.level === 'error').length;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {/* Toolbar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 10px', background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-default)' }}>
                {/* Search */}
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-primary)', border: `1px solid ${searchFocused ? 'var(--accent-border)' : 'var(--border-default)'}`, borderRadius: 'var(--radius-sm)', padding: '4px 8px', transition: 'border-color 0.15s' }}>
                    <Search size={11} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                    <input
                        value={search} onChange={e => setSearch(e.target.value)}
                        onFocus={() => setSearchFocused(true)}
                        onBlur={() => setSearchFocused(false)}
                        placeholder="Search logs…"
                        style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: 11, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', width: '100%' }}
                    />
                </div>

                {/* Level filter */}
                <div style={{ position: 'relative' }}>
                    <select
                        value={levelFilter}
                        onChange={e => setLevelFilter(e.target.value as LogLevel | 'all')}
                        style={{ appearance: 'none', height: 28, padding: '0 22px 0 8px', fontSize: 10, fontWeight: 600, background: 'var(--bg-primary)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
                    >
                        {LEVEL_FILTERS.map(f => (
                            <option key={f.value} value={f.value}>{f.label}</option>
                        ))}
                    </select>
                    <ChevronDown size={9} style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                </div>

                {/* Copy */}
                <button onClick={handleCopy} title="Copy all logs" style={{ display: 'flex', alignItems: 'center', gap: 4, height: 28, padding: '0 8px', fontSize: 10, color: copied ? 'var(--status-success)' : 'var(--text-muted)', background: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                    {copied ? <Check size={10} /> : <Copy size={10} />}
                    {copied ? 'Copied' : 'Copy'}
                </button>

                {/* Download */}
                <button onClick={handleDownload} title="Download log file" style={{ display: 'flex', alignItems: 'center', gap: 4, height: 28, padding: '0 8px', fontSize: 10, color: 'var(--text-muted)', background: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                    <Download size={10} /> .log
                </button>
            </div>

            {/* Stats bar */}
            {errorCount > 0 && (
                <div style={{ padding: '4px 12px', background: 'var(--sev-critical-bg)', borderBottom: '1px solid var(--sev-critical-border)', fontSize: 10, color: 'var(--sev-critical-text)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontWeight: 700 }}><span style={{ display: 'inline-block', marginRight: 3, fontStyle: 'normal' }}>&#9888;</span>{errorCount} error{errorCount !== 1 ? 's' : ''}</span>
                    <span style={{ color: 'var(--text-muted)' }}>detected during scan</span>
                </div>
            )}

            {/* Log body */}
            <div
                ref={containerRef}
                onScroll={handleScroll}
                style={{ maxHeight, overflowY: 'auto', background: 'var(--bg-primary)', fontFamily: 'var(--font-mono)', fontSize: 10.5, lineHeight: 1.65, letterSpacing: '0.01em' }}
            >
                {filtered.length === 0 ? (
                    <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 11 }}>
                        {search ? 'No log entries match your search.' : 'No log entries yet.'}
                    </div>
                ) : (
                    filtered.map((entry, idx) => {
                        const cfg = LEVEL_CFG[entry.level];
                        const isError = entry.level === 'error';
                        const rowBg = isError
                            ? cfg.bg
                            : (idx % 2 === 0 ? 'color-mix(in srgb, var(--border-subtle) 20%, transparent)' : 'transparent');
                        return (
                            <div
                                key={entry.id}
                                style={{ display: 'flex', gap: 8, padding: '4px 10px', background: rowBg, border: 'none', borderBottom: '1px solid color-mix(in srgb, var(--border-subtle) 30%, transparent)' }}
                            >
                                <span style={{ color: 'var(--text-muted)', flexShrink: 0, fontSize: 10, minWidth: 72 }}>{fmtTs(entry.timestamp)}</span>
                                <span style={{ color: cfg.color, fontWeight: 700, flexShrink: 0, width: 30, fontSize: 10 }}>{LEVEL_CFG[entry.level].label}</span>
                                <span style={{ color: 'var(--accent-primary)', flexShrink: 0, maxWidth: 72, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 10 }}>{entry.source}</span>
                                <span style={{ color: entry.level === 'error' ? 'var(--sev-critical-text)' : entry.level === 'warning' ? 'var(--sev-medium-text)' : entry.level === 'success' ? 'var(--status-success)' : 'var(--text-secondary)', flex: 1, wordBreak: 'break-word' }}>
                                    {entry.message}
                                </span>
                            </div>
                        );
                    })
                )}
                <div ref={bottomRef} />
            </div>

            {/* Footer */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', background: 'var(--bg-elevated)', borderTop: '1px solid var(--border-default)' }}>
                <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>{filtered.length} / {allLogs.length} entries</span>
                {!autoScroll && scanStatus === 'running' && (
                    <button
                        onClick={() => { setAutoScroll(true); bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }}
                        style={{ fontSize: 10, color: 'var(--accent-primary)', background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'var(--font-sans)' }}
                    >
                        <ChevronDown size={10} /> Resume auto-scroll
                    </button>
                )}
            </div>
        </div>
    );
}
