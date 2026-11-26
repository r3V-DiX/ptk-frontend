'use client';
// src/components/scans/ops/ScanPipeline.tsx
// Pipeline stage visualizer — shows each tool as a stage with status.
// Derives stages from tool list + toolStatuses from useScanPolling.

import React from 'react';
import { CheckCircle2, XCircle, Clock, Loader, TimerOff } from 'lucide-react';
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

const STATUS_CFG: Record<ToolStatus, {
    icon:    React.ReactNode;
    color:   string;
    bg:      string;
    border:  string;
    label:   string;
    animate: boolean;
}> = {
    running: {
        icon:    <Loader size={11} />,
        color:   'var(--accent-primary)',
        bg:      'var(--accent-subtle)',
        border:  'var(--accent-border)',
        label:   'Running',
        animate: true,
    },
    done: {
        icon:    <CheckCircle2 size={11} />,
        color:   'var(--status-success)',
        bg:      'var(--status-success-bg)',
        border:  'color-mix(in srgb, var(--status-success) 25%, transparent)',
        label:   'Done',
        animate: false,
    },
    failed: {
        icon:    <XCircle size={11} />,
        color:   'var(--sev-critical-text)',
        bg:      'var(--sev-critical-bg)',
        border:  'var(--sev-critical-border)',
        label:   'Failed',
        animate: false,
    },
    timed_out: {
        icon:    <TimerOff size={11} />,
        color:   'var(--sev-medium-text)',
        bg:      'var(--sev-medium-bg)',
        border:  'var(--sev-medium-border)',
        label:   'Timed out',
        animate: false,
    },
    pending: {
        icon:    <Clock size={11} />,
        color:   'var(--text-muted)',
        bg:      'var(--bg-elevated)',
        border:  'var(--border-default)',
        label:   'Waiting',
        animate: false,
    },
    cancelled: {
        icon:    <Clock size={11} />,
        color:   'var(--text-muted)',
        bg:      'var(--bg-elevated)',
        border:  'var(--border-default)',
        label:   'Cancelled',
        animate: false,
    },
};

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
                    const cfg = STATUS_CFG[stage.status] ?? STATUS_CFG.pending;
                    const isLast = idx === stages.length - 1;
                    return (
                        <div key={stage.tool} style={{ display: 'flex', gap: compact ? 8 : 10 }}>
                            {/* Connector column */}
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 20, flexShrink: 0 }}>
                                <div style={{
                                    width: 20, height: 20, borderRadius: '50%',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    background: cfg.bg, border: `1.5px solid ${cfg.border}`,
                                    color: cfg.color, flexShrink: 0,
                                    animation: cfg.animate ? 'ops-spin 0.9s linear infinite' : 'none',
                                }}>
                                    {cfg.icon}
                                </div>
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
                                    <span style={{
                                        display: 'inline-flex', alignItems: 'center', gap: 4,
                                        opacity: stage.status === 'pending' ? 0.6 : 1,
                                    }}>
                                        <span style={{
                                            width: 6, height: 6, borderRadius: '50%',
                                            background: cfg.color, flexShrink: 0, display: 'inline-block',
                                        }} />
                                        <span style={{
                                            fontSize: 9, fontWeight: 600, textTransform: 'uppercase',
                                            letterSpacing: '0.05em', color: cfg.color,
                                        }}>
                                            {cfg.label}
                                        </span>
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
