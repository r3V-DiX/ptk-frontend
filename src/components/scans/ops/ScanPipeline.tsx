'use client';
// src/components/scans/ops/ScanPipeline.tsx
// Pipeline stage visualizer — shows each tool as a stage with status.
// Derives stages from tool list + toolStatuses from useScanPolling.

import React from 'react';
import { StatusIcon } from '@/components/ui/status/StatusBadge';
import { resolveStatus } from '@/components/ui/status/status-map';
import type { ToolStatus } from '@/features/scans/hooks/use-scan-polling';
import { getToolDisplayName } from '@/lib/config/tools';

interface Stage {
    tool:   string;
    status: ToolStatus;
}

interface Props {
    tools:        string[];
    toolStatuses?: Record<string, ToolStatus>;
    currentTool?:  string | null;
    scanStatus:    string;
    compact?:      boolean;
}

function normalizeToolStatus(rawStatus: string | undefined): ToolStatus {
    if (!rawStatus) return 'pending';
    const s = rawStatus.toLowerCase();
    if (s === 'completed' || s === 'complete' || s === 'success' || s === 'done') return 'done';
    if (s === 'running') return 'running';
    if (s === 'failed' || s === 'error') return 'failed';
    if (s === 'timed_out' || s === 'timeout' || s === 'timedout') return 'timed_out';
    if (s === 'cancelled' || s === 'canceled') return 'cancelled';
    return 'pending';
}

function deriveStages(
    tools: string[],
    toolStatuses: Record<string, ToolStatus> | undefined,
    currentTool: string | null | undefined,
    scanStatus: string,
): Stage[] {
    const currentIdx = currentTool ? tools.indexOf(currentTool) : -1;
    return tools.map((tool, idx) => {
        let rawStatus: string | undefined = toolStatuses?.[tool];
        if (!rawStatus && !toolStatuses) {
            if (scanStatus === 'completed') {
                rawStatus = 'done';
            } else if (tool === currentTool) {
                rawStatus = 'running';
            } else if (currentIdx >= 0 && idx < currentIdx) {
                rawStatus = 'done';
            }
        }
        let status = normalizeToolStatus(rawStatus);
        // A terminal scan can never have a tool still running — settle stale 'running' entries.
        if (status === 'running') {
            if (scanStatus === 'failed') status = 'failed';
            else if (scanStatus === 'timeout') status = 'timed_out';
            else if (scanStatus === 'cancelled') status = 'cancelled';
            else if (scanStatus === 'completed') status = 'done';
        }
        return { tool, status };
    });
}

export function ScanPipeline({ tools, toolStatuses, currentTool, scanStatus, compact = false }: Props) {
    const stages = deriveStages(tools, toolStatuses, currentTool, scanStatus);
    if (stages.length === 0) return null;

    const doneCount    = stages.filter(s => s.status === 'done').length;
    const failedCount  = stages.filter(s => s.status === 'failed' || s.status === 'timed_out').length;
    const runningStage = stages.find(s => s.status === 'running');

    return (
        <div>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: compact ? 8 : 12 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                    Pipeline
                </span>
                <div style={{ width: 1, height: 12, background: 'var(--border-default)', flexShrink: 0 }} />
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    {doneCount}/{stages.length} stages
                    {failedCount > 0 && <span style={{ color: 'var(--sev-critical-text)', marginLeft: 6 }}>{failedCount} failed</span>}
                </span>
            </div>

            {/* Current tool callout */}
            {runningStage && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', marginBottom: 10, borderRadius: 'var(--radius-sm)', background: 'var(--bg-card)', borderTop: '1px solid var(--border-subtle)', borderRight: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)', borderLeft: '2px solid var(--accent-primary)' }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-primary)', display: 'inline-block', animation: 'ops-ping 1.2s ease-out infinite', flexShrink: 0 }} />
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}>{getToolDisplayName(runningStage.tool)}</span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>is scanning…</span>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', border: '1.5px solid var(--border-subtle)', borderTopColor: 'var(--accent-primary)', animation: 'ops-spin 0.75s linear infinite', display: 'inline-block', marginLeft: 'auto', flexShrink: 0 }} />
                </div>
            )}

            {/* Stage list */}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
                {stages.map((stage, idx) => {
                    const { kind, label } = resolveStatus(stage.status);
                    const isLast = idx === stages.length - 1;
                    return (
                        <div key={stage.tool} style={{ display: 'flex', gap: compact ? 8 : 10 }}>
                            {/* Connector column */}
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 20, flexShrink: 0 }}>
                                <StatusIcon kind={kind} />
                                {!isLast && (
                                    <div style={{
                                        width: 1, flex: 1, minHeight: 10,
                                        background: stage.status === 'running'
                                            ? 'var(--accent-border)'
                                            : 'var(--border-subtle)',
                                        margin: '2px 0',
                                    }} />
                                )}
                            </div>

                            {/* Stage content */}
                            <div style={{ paddingBottom: isLast ? 0 : 6, flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <span style={{
                                        fontSize: compact ? 11 : 12, fontWeight: stage.status === 'running' ? 700 : 500,
                                        color: stage.status === 'pending' ? 'var(--text-muted)' : 'var(--text-primary)',
                                        fontFamily: 'var(--font-mono)',
                                    }}>
                                        {getToolDisplayName(stage.tool)}
                                    </span>
                                    <span style={{ fontSize: 11, color: 'var(--text-muted)', opacity: stage.status === 'pending' ? 0.6 : 1 }}>
                                        {label}
                                    </span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <style>{`
                @keyframes ops-spin { to { transform: rotate(360deg); } }
                @keyframes ops-ping {
                    0%   { transform: scale(1);   opacity: 0.8; }
                    100% { transform: scale(2.5); opacity: 0; }
                }
            `}</style>
        </div>
    );
}
