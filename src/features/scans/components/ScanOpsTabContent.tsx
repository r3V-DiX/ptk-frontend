'use client';
// src/features/scans/components/ScanOpsTabContent.tsx

import React from 'react';
import Link from 'next/link';
import { CalendarClock } from 'lucide-react';
import { enterIn } from '@/lib/animations';
import { ScanExecutionTimeline } from '@/components/scans/ops';
import { ScanMetaGrid } from '@/features/scans/components/scan-detail-components';
import { ScanDelta } from '@/components/scans/ScanDelta';
import type { Finding } from '@/features/findings/services/findings.service';
import type { ToolStatus } from '@/features/scans/hooks/use-scan-polling';

interface Props {
    scanId: string;
    scan: any;
    findings: Finding[];
    findingsLoading: boolean;
    tools: string[];
    toolStatuses?: Record<string, ToolStatus> | Record<string, string> | null;
    currentTool: string | null;
    currentStatus: string;
    findingsByTool?: Record<string, number>;
    isCompleted: boolean;
}

export default function ScanOpsTabContent({
    scanId,
    scan,
    findings,
    findingsLoading,
    tools,
    toolStatuses,
    currentTool,
    currentStatus,
    findingsByTool,
    isCompleted,
}: Props) {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start" style={enterIn('slide-up', 250, 40)}>
            {/* Execution Timeline (Pipeline + Activity + Terminal Logs) */}
            <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
                <ScanExecutionTimeline
                    scan={scan}
                    findings={findings}
                    tools={tools}
                    toolStatuses={(toolStatuses as Record<string, ToolStatus>) ?? undefined}
                    currentTool={currentTool}
                    scanStatus={currentStatus}
                />
            </div>

            {/* Right column: Scan Specification, Delta & Quick Links */}
            <div className="flex flex-col gap-4">
                {/* Scan Specification / Metadata */}
                <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-5 shadow-xs">
                    <ScanMetaGrid
                        tools={tools}
                        toolStatuses={(toolStatuses as Record<string, ToolStatus>) ?? undefined}
                        startedAt={scan.started_at}
                        durationSeconds={scan.duration_seconds}
                        findingsCount={findings.length}
                        findingsLoading={findingsLoading}
                        findingsByTool={findingsByTool}
                        reportGeneratedAt={scan.report_generated_at ?? null}
                        currentStatus={currentStatus}
                    />
                </div>

                {/* Comparative Scan Delta / Diff vs prior scan */}
                {isCompleted && <ScanDelta scanId={scanId} />}

                {/* Quick Completion Action Links */}
                {isCompleted && (
                    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-4 shadow-xs flex flex-col gap-2.5">
                        {scan.target_id && (
                            <Link
                                href={`/dashboard/targets/${scan.target_id}`}
                                className="inline-flex items-center justify-between h-9 px-3 text-xs font-bold rounded-xl text-[var(--accent-primary-text)] bg-[var(--accent-subtle)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-white transition-all no-underline shadow-2xs"
                            >
                                <span>View Target Profile</span>
                                <span className="text-xs">→</span>
                            </Link>
                        )}
                        {findings.length > 0 && (
                            <Link
                                href={`/dashboard/findings?scan_id=${scanId}`}
                                className="inline-flex items-center justify-between h-9 px-3 text-xs font-bold rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all no-underline shadow-2xs"
                            >
                                <span>All Findings Repository</span>
                                <span className="text-xs">→</span>
                            </Link>
                        )}
                        <Link
                            href={`/dashboard/scheduled-scans/new?target=${encodeURIComponent(scan.target)}&tools=${encodeURIComponent(tools.join(','))}`}
                            className="inline-flex items-center gap-2 h-9 px-3 text-xs font-bold rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all no-underline shadow-2xs"
                        >
                            <CalendarClock size={13} />
                            <span>Schedule Recurring Scan</span>
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}
