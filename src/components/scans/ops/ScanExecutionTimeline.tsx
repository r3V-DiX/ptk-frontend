'use client';

import React, { useState } from 'react';
import { ScanPipeline }     from './ScanPipeline';
import { ScanActivityFeed } from './ScanActivityFeed';
import { ScanLogViewer }    from './ScanLogViewer';
import type { Finding }     from '@/features/findings/services/findings.service';
import type { ScanDetail }  from '@/features/scans/hooks/use-scan-detail';
import type { ToolStatus }  from '@/features/scans/hooks/use-scan-polling';

type Tab = 'pipeline' | 'activity' | 'logs';

interface Props {
    scan:          ScanDetail;
    findings:      Finding[];
    tools:         string[];
    toolStatuses?: Record<string, ToolStatus>;
    currentTool?:  string | null;
    scanStatus:    string;
}

export function ScanExecutionTimeline({
    scan, findings, tools, toolStatuses, currentTool, scanStatus,
}: Props) {
    const hasPipeline = tools.length > 0;
    const defaultTab: Tab = scanStatus === 'running' && hasPipeline ? 'pipeline' : 'activity';
    const [activeTab, setActiveTab] = useState<Tab>(defaultTab);

    const tabs = ([
        hasPipeline ? { key: 'pipeline' as Tab, label: 'Pipeline' } : null,
        { key: 'logs'    as Tab, label: 'CLI Terminal' },
        { key: 'activity' as Tab, label: 'Activity Feed' },
    ] as const).filter((t): t is { key: Tab; label: string } => t !== null);

    return (
        <div className="flex flex-col">
            {/* Tab strip */}
            <div className="flex items-center gap-1 p-2 bg-[var(--bg-elevated)] border-b border-[var(--border-default)]">
                {tabs.map(tab => (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => setActiveTab(tab.key)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            activeTab === tab.key
                                ? 'bg-[var(--bg-card)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] shadow-2xs'
                                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/50'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Pipeline */}
            {activeTab === 'pipeline' && hasPipeline && (
                <div style={{ padding: '12px 14px' }}>
                    <ScanPipeline
                        tools={tools} toolStatuses={toolStatuses}
                        currentTool={currentTool} scanStatus={scanStatus}
                        compact
                    />
                </div>
            )}

            {/* Logs */}
            {activeTab === 'logs' && (
                <ScanLogViewer
                    scan={scan} toolStatuses={toolStatuses}
                    scanStatus={scanStatus} maxHeight={340}
                />
            )}

            {/* Activity */}
            {activeTab === 'activity' && (
                <div style={{ padding: '12px 16px' }}>
                    <ScanActivityFeed
                        scan={scan} findings={findings}
                        toolStatuses={toolStatuses} currentTool={currentTool}
                        scanStatus={scanStatus} compact
                    />
                </div>
            )}
        </div>
    );
}
