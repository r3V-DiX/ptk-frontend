'use client';
// src/components/scans/ops/ScanActivityFeed.tsx
// Live activity feed for a scan — reuses ActivityTimeline from investigation.
// Builds timeline events from scan + findings data, updates live during polling.

import React, { useMemo } from 'react';
import { ActivityTimeline } from '@/components/investigation/ActivityTimeline';
import type { TimelineEvent } from '@/contexts/investigation-context';
import type { Finding } from '@/features/findings/services/findings.service';
import type { ScanDetail } from '@/features/scans/hooks/use-scan-detail';
import type { ToolStatus } from '@/features/scans/hooks/use-scan-polling';
import { deriveExecutionSummary } from '@/lib/utils/execution-coverage';
import { getToolDisplayName } from '@/lib/config/tools';

interface Props {
    scan:         ScanDetail;
    findings:     Finding[];
    toolStatuses?: Record<string, ToolStatus>;
    currentTool?:  string | null;
    scanStatus:    string;
    compact?:      boolean;
}

function buildScanTimeline(
    scan: ScanDetail,
    findings: Finding[],
    toolStatuses: Record<string, ToolStatus> | undefined,
    scanStatus: string,
): TimelineEvent[] {
    const events: TimelineEvent[] = [];

    // Scan queued
    if (scan.started_at) {
        events.push({
            id:        'scan-queued',
            type:      'scan_queued',
            label:     'Scan queued',
            timestamp: scan.started_at,
            color:     'var(--text-muted)',
        });
    }

    // Scan started
    if (scan.started_at) {
        events.push({
            id:        'scan-started',
            type:      'scan_started',
            label:     `Scan started on ${scan.target}`,
            timestamp: scan.started_at,
            color:     'var(--accent-primary)',
        });
    }

    // Per-tool events derived from toolStatuses
    if (toolStatuses) {
        const tools = scan.tools ?? scan.tools_used ?? [];
        for (const tool of tools) {
            const ts = toolStatuses[tool];
            if (ts === 'done') {
                const count = findings.filter(f => f.tool === tool).length;
                events.push({
                    id:        `tool-done-${tool}`,
                    type:      'tool_completed',
                    label:     `${getToolDisplayName(tool)} completed${count > 0 ? ` — ${count} finding${count !== 1 ? 's' : ''}` : ''}`,
                    timestamp: scan.started_at,
                    color:     count > 0 ? 'var(--sev-medium-text)' : 'var(--status-success)',
                    meta:      { tool, findings: String(count) },
                });
            } else if (ts === 'failed') {
                events.push({
                    id:        `tool-failed-${tool}`,
                    type:      'tool_failed',
                    label:     `${getToolDisplayName(tool)} failed`,
                    timestamp: scan.started_at,
                    color:     'var(--sev-critical-text)',
                    meta:      { tool },
                });
            } else if (ts === 'timed_out') {
                events.push({
                    id:        `tool-timeout-${tool}`,
                    type:      'tool_timeout',
                    label:     `${getToolDisplayName(tool)} timed out`,
                    timestamp: scan.started_at,
                    color:     'var(--sev-medium-text)',
                    meta:      { tool },
                });
            }
        }
    }

    // High-severity findings discovered
    const highPlus = findings.filter(f => f.severity === 'critical' || f.severity === 'high');
    if (highPlus.length > 0) {
        events.push({
            id:        'findings-high',
            type:      'finding_detected',
            label:     `${highPlus.length} critical/high finding${highPlus.length !== 1 ? 's' : ''} detected`,
            timestamp: scan.started_at,
            color:     'var(--sev-high-text)',
            meta:      { count: String(highPlus.length) },
        });
    }

    // Report generated — field not in ScanDetail interface; skip if absent
    const reportAt = (scan as ScanDetail & { report_generated_at?: string }).report_generated_at;
    if (reportAt) {
        events.push({
            id:        'report-generated',
            type:      'report_generated',
            label:     'Report generated',
            timestamp: reportAt,
            color:     'var(--accent-primary)',
        });
    }

    // Scan completed / failed / cancelled
    if (scan.completed_at) {
        if (scanStatus === 'completed') {
            const execSummary = deriveExecutionSummary(
                scanStatus,
                toolStatuses as Record<string, string> | undefined,
                scan.tools ?? scan.tools_used ?? [],
            );
            const completedColor = execSummary.coverage === 'no_success'
                ? 'var(--sev-high-text)'
                : execSummary.coverage === 'partial'
                ? 'var(--status-warning)'
                : 'var(--status-success)';
            const coverageNote = execSummary.coverage === 'no_success'
                ? ' — no modules succeeded'
                : execSummary.coverage === 'partial'
                ? ` — ${execSummary.successful}/${execSummary.total} modules completed`
                : '';
            events.push({
                id:        'scan-completed',
                type:      'scan_completed',
                label:     `Scan completed — ${findings.length} total finding${findings.length !== 1 ? 's' : ''}${coverageNote}`,
                timestamp: scan.completed_at,
                color:     completedColor,
            });
        } else if (scanStatus === 'failed') {
            events.push({
                id:        'scan-failed',
                type:      'scan_failed',
                label:     scan.error ? `Scan failed: ${scan.error}` : 'Scan failed',
                timestamp: scan.completed_at,
                color:     'var(--sev-critical-text)',
            });
        } else if (scanStatus === 'cancelled') {
            events.push({
                id:        'scan-cancelled',
                type:      'scan_cancelled',
                label:     'Scan cancelled',
                timestamp: scan.completed_at,
                color:     'var(--text-muted)',
            });
        }
    }

    // Sort chronologically
    return events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

export function ScanActivityFeed({ scan, findings, toolStatuses, scanStatus, compact = false }: Props) {
    const events = useMemo(
        () => buildScanTimeline(scan, findings, toolStatuses, scanStatus),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [scan.started_at, scan.completed_at, findings.length, toolStatuses, scanStatus],
    );

    return (
        <ActivityTimeline
            events={events}
            title="Activity"
            emptyText="Scan activity will appear here once started."
            compact={compact}
        />
    );
}
